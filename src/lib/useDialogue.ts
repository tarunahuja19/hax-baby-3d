"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import routes from "../../content/routes.json";
import rulesJson from "../../content/rules.json";
import type { Emotion, GameEvent, Line, Rule, RouteInfo } from "../contracts/types";
import { createEngine, maxPriorityFor } from "./engine";
import type { Chattiness, Facts } from "./engine";
import { detectIntent } from "./intents";
import { suggestRoute } from "./matcher";
import { getSound, playClip, playPurr, playUrl, speakBlips } from "./audio";
import { playSample } from "./samples";
import { clipUrl } from "./voiceClips";
import { askChat, fetchSpeech, getVoiceStatus } from "./voiceApi";
import type { VoiceStatus } from "./voiceApi";
import { onQuestEvent, setMochiEmotion } from "./quest";
import { currentVisit, forgetMemory, readMemory, rememberFlags, todFor, todOverride } from "./visits";
import { catName, normalizePath } from "./seed";
import { t } from "./strings";
import { getLang, tr, useLang } from "./i18n";
import type { Lang } from "./i18n";

// The conversation between the visitor and Mochi.
//  - Mochi's lines come from the rules engine (content/rules.json + strings)
//  - the visitor's lines are reply buttons or typed text (mic comes later)
//  - priorities: 0 player > 1 critical > 2 events > 3 hints > 4 idle chatter.
//    A higher priority interrupts a lower one; the player ALWAYS wins.
//  - captions are shown with or without sound; blips only when Sound is On
//  - Mochi never navigates for the visitor: she only offers a "Go to…" button

export type Entry = {
  id: number;
  speaker: "mochi" | "player";
  text: string;
  emotion?: Emotion;
  priority: number;
  /** Event type that produced this line, and how specific its rule was. */
  concept?: GameEvent["type"];
  specificity?: number;
  action?: Line["action"];
  offerChoices?: boolean;
  /** Synthesised voice for an AI reply (plays instead of blips while Sound is On). */
  clip?: { audio: string; mime: string };
  /** Same, still being fetched: the caption shows now, the voice follows. */
  clipPromise?: Promise<{ audio: string; mime: string } | null>;
  /** A scripted line: its pre-recorded clip (if there is one) is played instead of blips. */
  voice?: { key: string; lang: Lang };
};

// Free talk stays small: a visitor gets a handful of AI turns per visit.
const MAX_AI_TURNS = 10;

// Repeatable reactions collapse: spamming "pet" must not build a backlog.
const COALESCE = new Set<GameEvent["type"]>(["pet", "idle"]);
export type ChoiceId = "warm" | "tease" | "curious" | "silent";
export type Choice = { id: ChoiceId }; // the label is looked up in the visitor's language when shown
export type Suggestion = { path: string; id: string }; // route id; the button label is translated when shown

const IDLE_AFTER_MS = 35_000;
const CHOICES: Choice[] = [{ id: "warm" }, { id: "tease" }, { id: "curious" }, { id: "silent" }];

/** Which pre-recorded clip belongs to a line: lines that name a page ("{label}") have one clip per page. */
function clipKey(lineId: string, routeId?: string): string {
  const usesLabel = routeId !== undefined && t(lineId, { label: "@@label@@" }).includes("@@label@@");
  return usesLabel ? `${lineId}.${routeId}` : lineId;
}

export function useDialogue(path = "/") {
  const [line, setLine] = useState<Entry | null>(null);
  const [log, setLog] = useState<Entry[]>([]);
  const [choices, setChoices] = useState<Choice[] | null>(null);
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [chattiness, setChattinessState] = useState<Chattiness>("chatty");
  const [voice, setVoice] = useState<VoiceStatus>({ stt: false, tts: false, chat: false });
  const [freeTalk, setFreeTalk] = useState(false); // opt-in, off every visit
  const [thinking, setThinking] = useState(false);
  const [notice, setNoticeState] = useState("");
  const logRef = useRef<Entry[]>([]);
  logRef.current = log;
  const freeTalkRef = useRef(false);
  const hintShown = useRef(false);
  freeTalkRef.current = freeTalk;
  const voiceRef = useRef<VoiceStatus>(voice);
  voiceRef.current = voice;
  const aiTurns = useRef(0);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const engine = useRef<ReturnType<typeof createEngine> | null>(null);
  if (!engine.current) engine.current = createEngine(rulesJson as Rule[]);

  const facts = useRef<Facts>({
    visit: 1,
    timeOfDay: "day",
    lettersFound: 0,
    lang: "en",
    chattiness: "chatty",
    pets: 0,
    catName: catName(normalizePath(path)),
  });
  const current = useRef<{ entry: Entry; cancel: () => void } | null>(null);
  const queue = useRef<Entry[]>([]);
  const nextId = useRef(0);
  const lastActivity = useRef(Date.now());
  const started = useRef(false);
  const alive = useRef(true);
  const playNextRef = useRef<() => void>(() => {});

  const speak = useCallback((entry: Entry) => {
    const cur = { entry, cancel: () => {} };
    current.current = cur;
    setLine(entry);
    setLog((l) => [...l.slice(-29), entry]);
    setSpeaking(true);
    if (entry.offerChoices) setChoices(CHOICES);
    if (entry.action?.type === "suggestRoute") {
      const r = (routes as RouteInfo[]).find((x) => x.id === (entry.action as { routeId: string }).routeId);
      setSuggestion(r ? { path: r.path, id: r.id } : null);
    }
    if (entry.speaker === "mochi") setMochiEmotion(entry.emotion ?? "calm"); // her drawing in the world follows her mood
    const finish = () => {
      if (current.current !== cur) return; // interrupted or replaced
      setMochiEmotion("calm");
      current.current = null;
      setSpeaking(false);
      window.setTimeout(() => playNextRef.current(), 450);
    };
    const voice = (clip?: { audio: string; mime: string } | null) => {
      const h = clip && getSound() ? playClip(clip.audio, clip.mime) : speakBlips(entry.text, entry.speaker);
      cur.cancel = h.cancel;
      h.done.then(finish);
    };
    // a scripted line with a pre-recorded clip: the caption is up, the voice follows; no clip means blips
    const scripted = !entry.clipPromise && !entry.clip && entry.voice && entry.voice.lang !== "ja" && getSound() ? entry.voice : null;
    if (scripted) {
      let stopped = false;
      cur.cancel = () => {
        stopped = true;
      };
      clipUrl(scripted.lang, scripted.key).then((url) => {
        if (stopped || current.current !== cur) return;
        if (url && getSound()) {
          const h = playUrl(url, () => {
            if (current.current !== cur) return;
            const b = speakBlips(entry.text, entry.speaker); // the file would not play: blips instead
            cur.cancel = b.cancel;
            b.done.then(finish);
          });
          cur.cancel = h.cancel;
          h.done.then(finish);
        } else voice(null);
      });
    } else if (entry.clipPromise) {
      // The caption is already on screen; the spoken version joins when it
      // arrives. If it fails (or was interrupted), blips take over.
      let stopped = false;
      cur.cancel = () => {
        stopped = true;
      };
      entry.clipPromise.then((clip) => {
        if (stopped || current.current !== cur) return;
        voice(clip);
      });
    } else {
      voice(entry.clip);
    }
  }, []);

  playNextRef.current = () => {
    if (!alive.current || current.current) return;
    const e = queue.current.shift();
    if (e) speak(e);
  };

  const enqueue = useCallback(
    (entry: Entry) => {
      const cur = current.current;
      const waiting = queue.current;
      if (!cur && waiting.length === 0) return speak(entry);
      const outranks = cur
        ? entry.priority < cur.entry.priority
        : entry.priority < Math.min(...waiting.map((q) => q.priority));
      if (outranks) {
        // higher priority (lower number) interrupts; the player always wins
        cur?.cancel();
        current.current = null;
        queue.current = queue.current.filter((q) => q.priority <= entry.priority);
        return speak(entry);
      }
      // (if nothing is speaking but lines are waiting, we are in the short gap
      // between two lines: join the back of the line so the order is kept)
      // otherwise wait politely, but never pile up chatter
      if (entry.concept && COALESCE.has(entry.concept)) {
        const spec = entry.specificity ?? 0;
        // already saying a reaction of this kind that is at least as specific: skip
        if (cur?.entry.concept === entry.concept && (cur.entry.specificity ?? 0) >= spec) return;
        // keep at most one queued reaction of this kind, preferring the more specific
        const i = queue.current.findIndex((q) => q.concept === entry.concept);
        if (i >= 0) {
          if ((queue.current[i].specificity ?? 0) > spec) return;
          queue.current.splice(i, 1);
        }
      }
      if (entry.priority <= 2) {
        // when the queue is full, drop the least important (then oldest) line so
        // the newest story beat, like the finale, is never the one that is lost
        if (queue.current.length >= 5) {
          let worst = 0;
          queue.current.forEach((q, i) => {
            if (q.priority > queue.current[worst].priority) worst = i;
          });
          if (queue.current[worst].priority < entry.priority) return;
          queue.current.splice(worst, 1);
        }
        queue.current.push(entry);
        if (!cur) window.setTimeout(() => playNextRef.current(), 0);
      }
    },
    [speak],
  );

  const emit = useCallback(
    (event: GameEvent) => {
      lastActivity.current = Date.now();
      const f = facts.current;
      if (event.type === "pet") f.pets = Number(f.pets) + 1;
      // the story moved on: old reply options would be stale
      if (event.type === "letterFound" || event.type === "allLetters" || event.type === "finale") setChoices(null);
      const pick = engine.current!.pick(event, f, {
        now: Date.now(),
        maxPriority: maxPriorityFor(f.chattiness as Chattiness),
      });
      if (!pick) return;
      if (pick.remember) {
        Object.assign(f, pick.remember);
        rememberFlags(pick.remember); // saved on this device only (never for ?visit= previews)
      }

      if (event.type === "letterFound") f.lettersFound = event.lettersFound;
      let action = pick.action;
      const vars: Record<string, string> = { name: String(f.catName ?? "") };
      if (event.type === "playerAsk" && event.routeId) {
        const r = (routes as RouteInfo[]).find((x) => x.id === event.routeId);
        if (r) {
          vars.label = tr(`route.${r.id}`); // the page name in the visitor's language
          action = { type: "suggestRoute", routeId: r.id };
        }
      }
      enqueue({
        id: ++nextId.current,
        speaker: "mochi",
        text: t(pick.lineId, vars),
        emotion: pick.emotion,
        priority: pick.priority,
        concept: event.type,
        specificity: pick.specificity,
        action,
        offerChoices: event.type === "askLooking",
        voice: { key: clipKey(pick.lineId, event.type === "playerAsk" ? event.routeId : undefined), lang: getLang() },
      });
      // a lesson is a short sequence: the follow-up lines wait their turn
      for (const lineId of pick.follow ?? []) {
        enqueue({
          id: ++nextId.current,
          speaker: "mochi",
          text: t(lineId, vars),
          emotion: pick.emotion,
          priority: pick.priority,
          voice: { key: lineId, lang: getLang() },
        });
      }
    },
    [enqueue],
  );

  const sayAsPlayer = useCallback(
    (text: string, voiceKey?: string, speakAloud = false) => {
      lastActivity.current = Date.now();
      // typed words are voiced (a male voice, different from Mochi's) only when the visitor opted in to
      // sharing their words with the voice services; a spoken question is not played back to them
      const lang = getLang();
      const clipPromise = speakAloud && getSound() && voiceRef.current.tts && freeTalkRef.current && lang !== "ja" ? fetchSpeech(text, lang, "player") : undefined;
      enqueue({ id: ++nextId.current, speaker: "player", text, priority: 0, voice: voiceKey ? { key: voiceKey, lang } : undefined, clipPromise });
    },
    [enqueue],
  );

  const setNotice = useCallback((msg: string) => {
    setNoticeState(msg);
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    if (msg) noticeTimer.current = setTimeout(() => setNoticeState(""), 8000);
  }, []);

  const ask = useCallback(
    async (raw: string, opts: { fromMic?: boolean } = {}) => {
      const text = raw.trim().slice(0, 120);
      if (!text) return;
      setChoices(null);
      // history for the AI: the last few lines of this visit
      const history = logRef.current
        .slice(-6)
        .map((e) => ({ role: e.speaker === "player" ? ("you" as const) : ("mochi" as const), text: e.text }));
      sayAsPlayer(text, undefined, !opts.fromMic);
      const hit = detectIntent(text, (s) => suggestRoute(s, routes as RouteInfo[], { skipHome: true })?.route ?? null);

      // Strong scripted answers ("what is a 404?", "take me home") always win.
      // For everything else (no match, or just a loose page-name match), and only
      // if the visitor opted in, Mochi's AI brain answers and can suggest a page
      // itself. Any failure falls back to the scripted reply for this intent.
      if ((hit.intent === "unknown" || hit.intent === "route") && freeTalkRef.current && voiceRef.current.chat && aiTurns.current < MAX_AI_TURNS) {
        aiTurns.current++;
        setThinking(true);
        const lang = getLang();
        const reply = await askChat(text, history, lang);
        if (!alive.current) return;
        if (reply) {
          // show the caption right away; the voice follows when Sarvam answers
          // (Sarvam has no Japanese voice: Japanese replies use Mochi's blips and captions)
          const clipPromise = getSound() && voiceRef.current.tts && lang !== "ja" ? fetchSpeech(reply.text, lang) : undefined;
          setThinking(false);
          lastActivity.current = Date.now();
          enqueue({
            id: ++nextId.current,
            speaker: "mochi",
            text: reply.text,
            emotion: reply.emotion as Emotion,
            priority: 1,
            concept: "playerAsk",
            action: reply.routeId ? { type: "suggestRoute", routeId: reply.routeId } : undefined,
            clipPromise,
          });
          return;
        }
        setThinking(false);
        setNotice(tr("dlg.aiFail")); // say why this answer is scripted and in blips
      }
      // A scripted answer spoken in blips: once per visit, point at the opt-in that gives a real voice.
      if (hit.intent === "unknown" && !freeTalkRef.current && voiceRef.current.chat && !hintShown.current) {
        hintShown.current = true;
        setNotice(tr("dlg.freeHint"));
      }
      emit({ type: "playerAsk", intent: hit.intent, routeId: hit.intent === "route" ? hit.routeId : undefined });
    },
    [emit, enqueue, sayAsPlayer, setNotice],
  );

  const choose = useCallback(
    (id: ChoiceId) => {
      setChoices(null);
      if (id === "silent") return emit({ type: "playerSilent" }); // silence is a valid reply
      sayAsPlayer(t(`c_${id}`), `c_${id}`);
      emit({ type: "playerAsk", intent: id === "warm" ? "lead" : id });
    },
    [emit, sayAsPlayer],
  );

  /** "Forget me": erase the stored memory AND what Mochi has already learned this session. */
  const forget = useCallback(() => {
    Object.keys(readMemory().flags).forEach((k) => delete facts.current[k]);
    forgetMemory();
  }, []);

  // A new language: drop everything said in the old one (playing and queued), clear the old
  // reply buttons, and greet in the new language so it is clear which one Mochi speaks now.
  const lang = useLang();
  const seenLang = useRef(lang);
  useEffect(() => {
    if (seenLang.current === lang) return;
    seenLang.current = lang;
    queue.current = [];
    current.current?.cancel();
    current.current = null;
    setSpeaking(false);
    setChoices(null);
    setSuggestion(null);
    const before = nextId.current;
    emit({ type: "playerAsk", intent: "hello" });
    if (nextId.current === before) setLine(null); // she stayed quiet: do not leave a line in the old language
  }, [lang, emit]);

  const pet = useCallback(() => {
    playPurr(1.3); // a soft purr (silent while Sound is Off)
    playSample(Math.random() < 0.5 ? "meow" : "purr", { volume: 0.55 }); // and a real one
    emit({ type: "pet" });
  }, [emit]);

  const skip = useCallback(() => {
    const cur = current.current;
    if (cur) {
      cur.cancel();
      current.current = null;
      setSpeaking(false);
    }
    playNextRef.current();
  }, []);

  const setChattiness = useCallback((c: Chattiness) => {
    facts.current.chattiness = c;
    setChattinessState(c);
    try {
      localStorage.setItem("kk.chattiness", c);
    } catch {
      /* private mode: fine */
    }
  }, []);

  const start = useCallback(() => {
    if (started.current) return;
    started.current = true;
    emit({ type: "arrive" });
    emit({ type: "askLooking" });
  }, [emit]);

  // what happens in the 3D world (letters, finale, door) becomes dialogue
  useEffect(() => onQuestEvent(emit), [emit]);

  // which voice features are switched on server-side (keys present)
  useEffect(() => {
    let live = true;
    getVoiceStatus().then((s) => live && setVoice(s));
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    alive.current = true;
    // what Mochi remembers about this visitor: which visit this is, and story flags
    const visit = currentVisit();
    const picked = todOverride(window.location.search); // the time of day chosen on the error page
    const told = picked === "night" ? 3 : picked === "day" ? 1 : picked ? Math.min(visit, 2) : visit; // "it's dark" is only said when it is
    Object.assign(facts.current, readMemory().flags, { visit: told, timeOfDay: picked ?? todFor(visit) });
    try {
      const saved = localStorage.getItem("kk.chattiness");
      if (saved === "chatty" || saved === "quiet" || saved === "hush") {
        facts.current.chattiness = saved;
        setChattinessState(saved);
      }
    } catch {
      /* ignore */
    }
    // idle chatter: only when nothing is happening
    const timer = window.setInterval(() => {
      if (
        alive.current &&
        !current.current &&
        queue.current.length === 0 &&
        Date.now() - lastActivity.current > IDLE_AFTER_MS
      ) {
        emit({ type: "idle", seconds: Math.round((Date.now() - lastActivity.current) / 1000) });
      }
    }, 5000);
    return () => {
      alive.current = false;
      started.current = false;
      window.clearInterval(timer);
      current.current?.cancel();
      current.current = null;
      queue.current = [];
    };
  }, [emit]);

  return {
    line, log, choices, suggestion, speaking, chattiness,
    emotion: line?.speaker === "mochi" ? line.emotion : undefined,
    voice, freeTalk, setFreeTalk, thinking, notice, setNotice,
    start, emit, ask, choose, pet, skip, setChattiness, forget,
  };
}
