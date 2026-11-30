// The error page in three languages: English, हिन्दी, 日本語 ("Lost in three languages").
// The choice is saved on this device (kk.lang, the same key the 3D game uses); ?lang=hi|ja previews
// a language without saving it. Everything on the error page reads its words from here.

export const LANGS = [
  { id: 'en', label: 'EN', name: 'English' },
  { id: 'hi', label: 'हिन्दी', name: 'हिन्दी' },
  { id: 'ja', label: '日本語', name: '日本語' },
];

const KEY = 'kk.lang';
const ok = l => LANGS.some(x => x.id === l);
let lang = 'en';

export function initLang() {
  const q = new URLSearchParams(location.search).get('lang');
  if (ok(q)) lang = q; // a preview is never saved
  else { try { const s = localStorage.getItem(KEY); if (ok(s)) lang = s; } catch {} }
  document.documentElement.lang = lang;
  return lang;
}
export const getLang = () => lang;
export function setLang(l) {
  if (!ok(l)) return;
  lang = l; document.documentElement.lang = l;
  try { localStorage.setItem(KEY, l); } catch {}
}

const S = {
  en: {
    'skip': 'Skip to the explanation',
    'nav.aria': 'Main',
    'nav.home': 'Home', 'nav.menu': 'Menu', 'nav.cats': 'Our Cats', 'nav.visit': 'Visit',
    'lang.aria': 'Language',
    'sound.on': 'Sound on', 'sound.off': 'Sound off',
    'scene.aria': 'The café counter, where Postmaster Mochi sleeps on the mail',
    'loading': 'Mochi is warming up the oven…',
    'hot.mochi': 'Pet Mochi, the sleeping postal cat', 'hot.mochiAgain': 'Pet Mochi again',
    'hot.letter': 'Open the letter', 'hot.bell': 'Ring the counter bell',
    'back': '→ Back to the café', 'goBack': '← Go back', 'enter': "Play: Mochi's 3D island",
    'kicker': 'Addressee moved · Postage due: 404',
    'title': "{name}'s page has moved out.",
    'body': "{She} was adopted! The page you wanted, {path}, isn't here anymore, so our postal cat is sitting on the letter.",
    'night': 'The café is closed for the night, but the post still gets through.',
    'guess': 'Maybe you were looking for: ',
    'controls.aria': 'Things to do at the counter',
    'chip.pet': 'Pet Mochi', 'chip.open': 'Open the letter', 'chip.bell': 'Ring the bell',
    'pc.title': 'A postcard from {name}',
    'pc.caption': 'Greetings from my new home!',
    'pc.wish': 'Wish you were here!',
    'pc.love': 'love, {name}, {desc}',
    'pc.try1': "Looking for the {t}? It's right here →",
    'pc.try0': 'Looking for something? Try one of these →',
    'pc.alt': '{name}, {desc}, sitting on a cushion in a {home}.',
    'pc.flip': 'Turn it over', 'pc.front': 'See the front',
    'pc.nav': 'Real pages',
    'pc.home2': 'I have a {home} now and a human who says my name in a silly voice.',
    'search.label': 'Write a new address…', 'search.ph': 'sourdough, cats, delivery…',
    'search.one': '1 address found', 'search.many': '{n} addresses found',
    'search.none': 'No such address. Try "menu", "cats" or "hours".',
    'punch.title': 'Lost & Found card',
    'punch.aria': '{n} of 5 paws stamped',
    'punch.m1': 'First time lost? Mochi stamped your card.',
    'punch.m2': 'Back again! Two paws. Mochi opened one eye.',
    'punch.m3': "You again? You're a regular now. ★ Lost Regular",
    'punch.m5': 'Five paws! Honorary postal cat. Mochi saves you the sunny stool.',
    'punch.tiny': 'Kept only on this device. Psst: ring the bell four times, or type 404.',
    'route.home': 'the café front', 'route.menu': 'drinks & bakes', 'route.cats': 'meet & adopt', 'route.visit': 'hours & booking', 'route.guess': 'best guess',
    'say.woke': 'Mochi stretches, yawns, and steps off the letter. You can open it now.',
    'say.purr1': 'Mochi purrs.', 'say.purr2': 'Mochi leans into your hand.', 'say.purr3': 'Purr purr. Mochi approves.',
    'say.postcard': 'The letter is a postcard from {name}, who was adopted and loves {pos} new home.',
    'say.ding': 'Ding!', 'say.dingMany': 'Ding! Ding! Something is padding across the counter…',
    'bub.woke': 'Mrrow? Oh, hello!', 'bub.letter': 'A letter for you!',
    'island.badge': '3D game inside', 'island.title': 'There is a whole 3D island behind this page', 'island.body': 'Mochi built it out of your lost address, {path}. Walk its cobbled street, find the runaway letters and bring {name}’s mail home.',
    'island.f1': 'Find H·O·M·E', 'island.f2': 'Hide & seek', 'island.f3': 'Shy critters', 'island.f4': 'Parcel dash', 'island.s1': 'four runaway letters', 'island.s2': 'three sneaky kittens', 'island.s3': 'tiptoe, do not run', 'island.s4': 'beat the clock', 'island.last': 'Your best',
    'island.go': '🐾 Step into the 3D island', 'island.again': '🐾 Back to your island', 'island.best': 'Last time: {home} · 🐱 {k}/3 · 🦋 {c}/6', 'island.parcel': '📦 {s} s',
    'island.times': 'See the island by day, at sunset or at night', 'island.day': 'Day', 'island.sunset': 'Sunset', 'island.night': 'Night',
    'island.door': "A little door in the counter: step into Mochi's 3D island", 'island.sign': '3D island', 'island.frame': "Mochi's 3D island (a walking game)", 'island.nudge': 'Psst… that little door leads to a whole island!',
    'veil.title': 'Mochi is unfolding the island…', 'veil.cancel': 'Stay here', 'veil.tip1': 'W A S D or the arrows to walk. Drag to look around.', 'veil.tip2': 'Press M for the map. Press N and Mochi leads the way.', 'veil.tip3': 'Tiptoe with Shift: butterflies do not like a rush.', 'veil.tip4': 'Three kittens are hiding. The meter tells warm from cold.', 'veil.tip5': 'Found all four letters? Walk up to the little door.',
    'finder.label': 'Where were you headed?', 'stamper': 'Stamp the letter', 'say.stamp': 'Thunk! Stamped: 404.',
    'hint': 'Touch things on the counter and play: roll the yarn ball, tap the teacups, shake the pastry case… there are secrets.',
    'hot.cups': 'Tap the teacups (they play notes)', 'hot.yarn': 'Roll the yarn ball (drag it, or press Enter)',
    'bub.cups': 'Ting! The cups know a song.', 'bub.cupsMute': 'Ting! Turn Sound on to hear the song.', 'bub.yarn': 'Mochi is watching the yarn. Very closely.',
    'game.start': 'Treat time! Move the basket (mouse or ← →) or tap the treats. Esc to stop.', 'game.score': 'Treats {n}', 'game.best': 'Best {n}', 'game.combo': 'Combo x{n}',
    'game.end': 'You caught {n} treats! Mochi is very pleased.', 'game.endBest': 'New best: {n} treats! Mochi is doing a happy dance.',
    'board.title': "Mochi's corkboard", 'board.sub': 'Pin a kind note for the next lost traveler, then drag notes anywhere. Shared with recent visitors (and kept on this device).', 'board.aria': 'Notes on the corkboard', 'board.add': 'Pin a note',
    'board.remove': 'Remove this note', 'board.pinned': 'Note pinned to the corkboard.', 'board.limit': "Easy there — Mochi's corkboard needs a breather. Your note is saved on this device.", 'psst': 'Psst: ring the bell four times, or type 404.',
    'board.p1': 'You are doing great.', 'board.p2': 'Go and pet a cat today.', 'board.p3': 'Tea fixes most things.', 'board.p4': '404? More like 4-0-purr.', 'board.p5': 'I got lost and found a cat.', 'board.p6': 'Mochi for postmaster!',
    'board.s1': 'Wish you were here! (Biscuit)', 'board.s2': 'The croissants are for customers. (Mochi)',
    'finds': 'Counter finds: {n} of {total}', 'finds.done': 'You found everything! Mochi calls the parade.',
    'hot.kettle': 'Touch the kettle', 'hot.statue': 'Touch the cat statue', 'hot.cake': 'Look at the cake', 'hot.display': 'Look in the pastry case', 'hot.window': 'Look out of the window (switches day and night)',
    'bub.kettle': 'Tea is ready! Earl Grey, no cat hair.', 'bub.statue1': 'That is Grandma Whiskers. Very wise. Very concrete.', 'bub.statue2': 'She has not moved since 1987.',
    'bub.cake': 'Hands off! That one is for customers.', 'bub.cake2': 'Mochi is not looking at the cake. Not at all.', 'bub.display': 'Fresh croissants! Still warm.',
    'bub.win.night': 'Goodnight, moon!', 'bub.win.day': 'Good morning, sunshine!', 'pc.close': 'Close', 'pc.open': 'Open the letter',
    'say.parade1': '1 cat you have met on this device pads across the counter to say hi.',
    'say.paradeN': '{n} cats you have met on this device pad across the counter to say hi.',
    'say.wakeFallback': 'Mochi wakes up and steps off the letter.',
    'parade.note': "Secret parade! Cats you've met: {names}.",
    'footer.addr': 'Kettle & Kitten · 12 Teapot Lane, Bandra West, Mumbai',
    'footer.hours': 'Hours',
    'footer.credits': '3D models: Poly Haven (CC0); "Cat Walk" by LostBoyz2078 (CC BY-NC 4.0); "Animated Butterfly" by Artistic_side & "Fantasy Butterfly Animation" by lunequinox (CC BY 4.0), modified. Fonts: Fraunces, Nunito, Caveat (SIL OFL). Built with three.js (MIT).',
    'doc.title': '{name} moved out · Kettle & Kitten',
    'sub.he': 'He', 'sub.she': 'She', 'pos.he': 'his', 'pos.she': 'her',
  },
  hi: {
    'skip': 'सीधे समझाने वाले हिस्से पर जाएँ',
    'nav.aria': 'मुख्य',
    'nav.home': 'होम', 'nav.menu': 'मेन्यू', 'nav.cats': 'हमारी बिल्लियाँ', 'nav.visit': 'आइए',
    'lang.aria': 'भाषा',
    'sound.on': 'आवाज़ चालू', 'sound.off': 'आवाज़ बंद',
    'scene.aria': 'कैफ़े का काउंटर, जहाँ पोस्टमास्टर मोची चिट्ठियों पर सो रही है',
    'loading': 'मोची ओवन गरम कर रही है…',
    'hot.mochi': 'सोई हुई डाकिया बिल्ली मोची को सहलाओ', 'hot.mochiAgain': 'मोची को फिर से सहलाओ',
    'hot.letter': 'चिट्ठी खोलो', 'hot.bell': 'काउंटर की घंटी बजाओ',
    'back': '→ कैफ़े में वापस', 'goBack': '← पीछे जाओ', 'enter': 'खेलो: मोची का 3D द्वीप',
    'kicker': 'पाने वाला चला गया · डाक शुल्क: 404',
    'title': '{name} का पन्ना कहीं और रहने चला गया।',
    'body': 'उसे गोद ले लिया गया! तुम जिस पन्ने को ढूँढ रहे थे, {path}, अब यहाँ नहीं है, इसीलिए हमारी डाकिया बिल्ली चिट्ठी पर बैठी है।',
    'night': 'कैफ़े रात के लिए बंद है, पर डाक फिर भी पहुँच जाती है।',
    'guess': 'शायद तुम यह ढूँढ रहे थे: ',
    'controls.aria': 'काउंटर पर करने के काम',
    'chip.pet': 'मोची को सहलाओ', 'chip.open': 'चिट्ठी खोलो', 'chip.bell': 'घंटी बजाओ',
    'pc.title': '{name} की ओर से एक पोस्टकार्ड',
    'pc.caption': 'मेरे नए घर से नमस्ते!',
    'pc.wish': 'काश तुम यहाँ होते!',
    'pc.love': 'प्यार सहित, {name}, {desc}',
    'pc.try1': '{t} ढूँढ रहे हो? वह यहीं है →',
    'pc.try0': 'कुछ ढूँढ रहे हो? इनमें से कोई आज़माओ →',
    'pc.alt': '{name}, {desc}, {home} में एक कुशन पर बैठी है।',
    'pc.flip': 'पलटकर देखो', 'pc.front': 'आगे का हिस्सा देखो',
    'pc.nav': 'असली पन्ने',
    'pc.home2': 'अब मेरे पास {home} है, और एक इंसान है जो मेरा नाम मज़ेदार आवाज़ में बुलाता है।',
    'search.label': 'नया पता लिखो…', 'search.ph': 'मेन्यू, बिल्लियाँ, समय…',
    'search.one': '1 पता मिला', 'search.many': '{n} पते मिले',
    'search.none': 'ऐसा कोई पता नहीं। "मेन्यू", "बिल्लियाँ" या "समय" आज़माओ।',
    'punch.title': 'खोया-पाया कार्ड',
    'punch.aria': '5 में से {n} पंजे लगे',
    'punch.m1': 'पहली बार खो गए? मोची ने तुम्हारे कार्ड पर मुहर लगा दी।',
    'punch.m2': 'फिर आ गए! दो पंजे। मोची ने एक आँख खोली।',
    'punch.m3': 'फिर तुम? अब तो तुम पक्के मेहमान हो। ★ खोया-पाया नियमित',
    'punch.m5': 'पाँच पंजे! तुम मानद डाकिया बिल्ली हो। मोची तुम्हारे लिए धूप वाला स्टूल रखती है।',
    'punch.tiny': 'सिर्फ़ इसी डिवाइस पर रहता है। श्श्श: घंटी चार बार बजाओ, या 404 टाइप करो।',
    'route.home': 'कैफ़े का सामने का हिस्सा', 'route.menu': 'पेय और बेकरी', 'route.cats': 'मिलो और गोद लो', 'route.visit': 'समय और बुकिंग', 'route.guess': 'सबसे अच्छा अंदाज़ा',
    'say.woke': 'मोची अँगड़ाई लेती है, जम्हाई लेती है और चिट्ठी से उतर जाती है। अब तुम उसे खोल सकते हो।',
    'say.purr1': 'मोची गुर्राती है — खुशी से।', 'say.purr2': 'मोची तुम्हारे हाथ से सट जाती है।', 'say.purr3': 'घर्र घर्र। मोची को पसंद आया।',
    'say.postcard': 'यह चिट्ठी {name} का पोस्टकार्ड है, जिसे गोद लिया गया और जो अपने नए घर से बहुत खुश है।',
    'say.ding': 'टन!', 'say.dingMany': 'टन! टन! काउंटर पर कोई दबे पाँव चल रहा है…',
    'bub.woke': 'म्याऊँ? अरे, नमस्ते!', 'bub.letter': 'तुम्हारे लिए चिट्ठी!',
    'island.badge': 'अंदर 3D खेल', 'island.title': 'इस पन्ने के पीछे एक पूरा 3D द्वीप है', 'island.body': 'मोची ने इसे तुम्हारे खोए पते {path} से बनाया है। पत्थर की गली में घूमो, भागे हुए अक्षर ढूँढो और {name} की डाक घर पहुँचाओ।',
    'island.f1': 'H·O·M·E ढूँढो', 'island.f2': 'आँख-मिचौली', 'island.f3': 'शर्मीले जीव', 'island.f4': 'पार्सल दौड़', 'island.s1': 'चार भागे हुए अक्षर', 'island.s2': 'तीन नटखट बच्चे', 'island.s3': 'दबे पाँव चलो', 'island.s4': 'घड़ी को हराओ', 'island.last': 'अब तक',
    'island.go': '🐾 3D द्वीप में चलो', 'island.again': '🐾 अपने द्वीप पर लौटो', 'island.best': 'पिछली बार: {home} · 🐱 {k}/3 · 🦋 {c}/6', 'island.parcel': '📦 {s} से.',
    'island.times': 'द्वीप को दिन, शाम या रात में देखो', 'island.day': 'दिन', 'island.sunset': 'शाम', 'island.night': 'रात',
    'island.door': 'काउंटर में छोटा दरवाज़ा: मोची के 3D द्वीप में जाओ', 'island.sign': '3D द्वीप', 'island.frame': 'मोची का 3D द्वीप (घूमने वाला खेल)', 'island.nudge': 'श्श्श… वह छोटा दरवाज़ा एक पूरे द्वीप पर जाता है!',
    'veil.title': 'मोची द्वीप खोल रही है…', 'veil.cancel': 'यहीं रहो', 'veil.tip1': 'चलने के लिए W A S D या तीर। देखने के लिए खींचो।', 'veil.tip2': 'नक्शे के लिए M। N दबाओ तो मोची रास्ता दिखाएगी।', 'veil.tip3': 'Shift से दबे पाँव चलो: तितलियों को जल्दबाज़ी पसंद नहीं।', 'veil.tip4': 'तीन बिल्ली-बच्चे छिपे हैं। मीटर गरम-ठंडा बताता है।', 'veil.tip5': 'चारों अक्षर मिल गए? छोटे दरवाज़े तक जाओ।',
    'finder.label': 'तुम कहाँ जा रहे थे?', 'stamper': 'चिट्ठी पर मुहर लगाओ', 'say.stamp': 'ठप्प! मुहर लगी: 404।',
    'hint': 'काउंटर की चीज़ों को छुओ और खेलो: ऊन का गोला लुढ़काओ, चाय के कप बजाओ, पेस्ट्री वाला डिब्बा हिलाओ… यहाँ राज़ छिपे हैं।',
    'hot.cups': 'चाय के कपों को छुओ (वे सुर बजाते हैं)', 'hot.yarn': 'ऊन का गोला लुढ़काओ (खींचो, या Enter दबाओ)',
    'bub.cups': 'टिंग! इन कपों को एक गाना आता है।', 'bub.cupsMute': 'टिंग! गाना सुनने के लिए आवाज़ चालू करो।', 'bub.yarn': 'मोची ऊन को देख रही है। बहुत ध्यान से।',
    'game.start': 'ट्रीट का समय! टोकरी हिलाओ (माउस या ← →) या ट्रीट पर टैप करो। रुकने के लिए Esc।', 'game.score': 'ट्रीट {n}', 'game.best': 'सबसे अच्छा {n}', 'game.combo': 'कॉम्बो x{n}',
    'game.end': 'तुमने {n} ट्रीट पकड़े! मोची बहुत खुश है।', 'game.endBest': 'नया रिकॉर्ड: {n} ट्रीट! मोची खुशी से नाच रही है।',
    'board.title': 'मोची का कॉर्कबोर्ड', 'board.sub': 'अगले भटके मुसाफ़िर के लिए एक प्यारा नोट लगाओ, या नोटों को खींचकर सजाओ। हाल के मेहमानों के साथ साझा (और इस डिवाइस पर सुरक्षित)।', 'board.aria': 'कॉर्कबोर्ड पर नोट', 'board.add': 'एक नोट लगाओ',
    'board.remove': 'यह नोट हटाओ', 'board.pinned': 'नोट कॉर्कबोर्ड पर लग गया।', 'board.limit': 'थोड़ा धीरे — मोची के कॉर्कबोर्ड को साँस लेने दो। तुम्हारा नोट इस डिवाइस पर सहेज लिया गया है।', 'psst': 'श्श्श: घंटी चार बार बजाओ, या 404 टाइप करो।',
    'board.p1': 'तुम बहुत अच्छा कर रहे हो।', 'board.p2': 'आज किसी बिल्ली को सहलाओ।', 'board.p3': 'चाय से ज़्यादातर बातें ठीक हो जाती हैं।', 'board.p4': '404? नहीं, 4-0-म्याऊँ!', 'board.p5': 'मैं खो गया और मुझे बिल्ली मिल गई।', 'board.p6': 'डाकिया बनाओ मोची को!',
    'board.s1': 'काश तुम यहाँ होते! (बिस्किट)', 'board.s2': 'क्रोइसां ग्राहकों के लिए हैं। (मोची)',
    'finds': 'काउंटर की खोज: {total} में से {n}', 'finds.done': 'तुमने सब ढूँढ लिया! मोची परेड बुलाती है।',
    'hot.kettle': 'केतली को छुओ', 'hot.statue': 'बिल्ली की मूर्ति को छुओ', 'hot.cake': 'केक को देखो', 'hot.display': 'पेस्ट्री वाले डिब्बे में देखो', 'hot.window': 'खिड़की से बाहर देखो (दिन और रात बदलती है)',
    'bub.kettle': 'चाय तैयार है! इलायची वाली, बिल्ली के बाल नहीं।', 'bub.statue1': 'ये दादी मूँछ हैं। बहुत समझदार। बहुत ठोस।', 'bub.statue2': 'ये 1987 से हिली नहीं हैं।',
    'bub.cake': 'हाथ दूर! ये ग्राहकों के लिए है।', 'bub.cake2': 'मोची केक की तरफ़ नहीं देख रही। बिल्कुल नहीं।', 'bub.display': 'ताज़ा क्रोइसां! अभी गरम हैं।',
    'bub.win.night': 'शुभ रात्रि, चाँद!', 'bub.win.day': 'सुप्रभात, धूप!', 'pc.close': 'बंद करो', 'pc.open': 'चिट्ठी खोलो',
    'say.parade1': 'इस डिवाइस पर मिली 1 बिल्ली काउंटर पर चलकर नमस्ते कहने आती है।',
    'say.paradeN': 'इस डिवाइस पर मिली {n} बिल्लियाँ काउंटर पर चलकर नमस्ते कहने आती हैं।',
    'say.wakeFallback': 'मोची जाग जाती है और चिट्ठी से उतर जाती है।',
    'parade.note': 'गुप्त परेड! तुम्हारी मिली बिल्लियाँ: {names}।',
    'footer.addr': 'केटल एंड किटन · 12 टीपॉट लेन, बांद्रा वेस्ट, मुंबई',
    'footer.hours': 'समय',
    'footer.credits': '3D मॉडल: Poly Haven (CC0); "Cat Walk" — LostBoyz2078 (CC BY-NC 4.0); "Animated Butterfly" — Artistic_side व "Fantasy Butterfly Animation" — lunequinox (CC BY 4.0), संशोधित। फ़ॉन्ट: Fraunces, Nunito, Caveat (SIL OFL)। three.js (MIT) से बना।',
    'doc.title': '{name} कहीं और चला गया · Kettle & Kitten',
    'sub.he': 'उसे', 'sub.she': 'उसे', 'pos.he': 'अपने', 'pos.she': 'अपने',
  },
  ja: {
    'skip': 'せつめいへジャンプ',
    'nav.aria': 'メイン',
    'nav.home': 'ホーム', 'nav.menu': 'メニュー', 'nav.cats': 'ねこたち', 'nav.visit': 'あそびにきて',
    'lang.aria': 'ことば',
    'sound.on': '音あり', 'sound.off': '音なし',
    'scene.aria': 'カフェのカウンター。ポストマスターのモチが手紙の上でねむっています',
    'loading': 'モチがオーブンをあたためています…',
    'hot.mochi': 'ねむっているゆうびんねこ、モチをなでる', 'hot.mochiAgain': 'モチをもう一度なでる',
    'hot.letter': '手紙をひらく', 'hot.bell': 'カウンターのベルをならす',
    'back': '→ カフェにもどる', 'goBack': '← もどる', 'enter': 'あそぶ：モチの3Dのしま',
    'kicker': 'あて先、おひっこし · ゆうびん代：404',
    'title': '{name}のページはおひっこししました。',
    'body': 'もらわれていきました！さがしていたページ {path} は、もうここにはありません。だから、ゆうびんねこが手紙の上にすわっています。',
    'night': 'カフェは夜のあいだおやすみですが、おたよりはちゃんととどきます。',
    'guess': 'もしかして、これをさがしていた？ ',
    'controls.aria': 'カウンターでできること',
    'chip.pet': 'モチをなでる', 'chip.open': '手紙をひらく', 'chip.bell': 'ベルをならす',
    'pc.title': '{name}からのポストカード',
    'pc.caption': 'あたらしいおうちからこんにちは！',
    'pc.wish': 'いっしょにいられたらなあ！',
    'pc.love': 'だいすきをこめて、{name}、{desc}',
    'pc.try1': '{t}をさがしてる？ここにあるよ →',
    'pc.try0': 'なにかさがしてる？ これをためしてみて →',
    'pc.alt': '{name}、{desc}。{home}のクッションにすわっています。',
    'pc.flip': 'うらがえす', 'pc.front': 'おもてを見る',
    'pc.nav': 'ほんとうのページ',
    'pc.home2': 'いまは{home}があって、わたしの名前をへんな声でよんでくれる人がいるよ。',
    'search.label': 'あたらしいあて先をかく…', 'search.ph': 'メニュー、ねこ、じかん…',
    'search.one': '1けんみつかりました', 'search.many': '{n}けんみつかりました',
    'search.none': 'そんなあて先はありません。「メニュー」「ねこ」「じかん」をためしてね。',
    'punch.title': 'おとしもの・みつけもの カード',
    'punch.aria': '5つのうち{n}つ、にくきゅうスタンプ',
    'punch.m1': 'はじめてまいごになった？モチがカードにスタンプをおしたよ。',
    'punch.m2': 'また来たね！スタンプ2つ。モチが片目をあけたよ。',
    'punch.m3': 'またあなた？もう常連さんだね。★ まいごの常連',
    'punch.m5': 'スタンプ5つ！名誉ゆうびんねこ。モチがひなたのスツールをとっておいてくれるよ。',
    'punch.tiny': 'このたんまつにだけのこります。ひみつ：ベルを4回ならすか、404とうってみて。',
    'route.home': 'カフェのいりぐち', 'route.menu': 'のみものとパン', 'route.cats': 'あって、むかえよう', 'route.visit': 'じかんとよやく', 'route.guess': 'いちばんのよそう',
    'say.woke': 'モチはのびをして、あくびをして、手紙からおりました。もう手紙をひらけます。',
    'say.purr1': 'モチがゴロゴロいっています。', 'say.purr2': 'モチがあなたの手によりかかります。', 'say.purr3': 'ゴロゴロ。モチはごきげん。',
    'say.postcard': 'この手紙は、もらわれていって、あたらしいおうちが大すきな{name}からのポストカードです。',
    'say.ding': 'チーン！', 'say.dingMany': 'チーン！チーン！カウンターをだれかがそっと歩いています…',
    'bub.woke': 'ニャ？あら、こんにちは！', 'bub.letter': 'あなたへのお手紙！',
    'island.badge': '3Dゲームつき', 'island.title': 'このページのうらに、3Dのしまがあります', 'island.body': 'モチが、まいごのあて先 {path} からつくったしまです。石だたみを歩いて、にげた文字をみつけ、{name}のゆうびんをおうちへ。',
    'island.f1': 'H·O·M·Eさがし', 'island.f2': 'かくれんぼ', 'island.f3': 'はずかしがりや', 'island.f4': '荷物ダッシュ', 'island.s1': 'にげた4つの文字', 'island.s2': '子ねこ3びき', 'island.s3': 'そっと近づこう', 'island.s4': '時間とのしょうぶ', 'island.last': 'これまで',
    'island.go': '🐾 3Dのしまへ', 'island.again': '🐾 しまにもどる', 'island.best': '前回：{home} · 🐱 {k}/3 · 🦋 {c}/6', 'island.parcel': '📦 {s}びょう',
    'island.times': 'ひる・ゆうがた・よるのしまを見る', 'island.day': 'ひる', 'island.sunset': 'ゆうがた', 'island.night': 'よる',
    'island.door': 'カウンターの小さなドア：モチの3Dのしまへ', 'island.sign': '3Dのしま', 'island.frame': 'モチの3Dのしま（さんぽゲーム）', 'island.nudge': 'ないしょ…あの小さなドアは、しまにつづいているよ！',
    'veil.title': 'モチがしまをひろげています…', 'veil.cancel': 'ここにいる', 'veil.tip1': 'W A S D か矢印で歩く。ドラッグで見まわす。', 'veil.tip2': 'Mで地図。Nでモチが道あんない。', 'veil.tip3': 'Shiftでそっと歩こう。ちょうちょはいそぐのがにがて。', 'veil.tip4': '子ねこが3びきかくれています。メーターがヒント。', 'veil.tip5': '4つの文字がそろったら、小さなドアへ。',
    'finder.label': 'どこへ行くところでしたか？', 'stamper': '手紙にスタンプをおす', 'say.stamp': 'ポン！404のスタンプ。',
    'hint': 'カウンターのものにさわって遊ぼう：毛糸玉をころがす、ティーカップをならす、ケースをのぞく…ひみつがあるよ。',
    'hot.cups': 'ティーカップをたたく（音がなります）', 'hot.yarn': '毛糸玉をころがす（ドラッグ、またはEnter）',
    'bub.cups': 'チン！カップが歌をしっています。', 'bub.cupsMute': 'チン！音をオンにすると歌がきけます。', 'bub.yarn': 'モチは毛糸をじっとみています。',
    'game.start': 'おやつの時間！かごをうごかして（マウスか ← →）、おやつをタップ。Escでやめる。', 'game.score': 'おやつ {n}', 'game.best': 'ベスト {n}', 'game.combo': 'コンボ x{n}',
    'game.end': 'おやつを{n}こキャッチ！モチは大よろこび。', 'game.endBest': 'しんきろく：{n}こ！モチがうれしくておどっています。',
    'board.title': 'モチのコルクボード', 'board.sub': 'つぎにまいごになった人へやさしいメモをはって、すきな場所へドラッグしよう。最近の訪問者と共有（この端末にも保存）。', 'board.aria': 'コルクボードのメモ', 'board.add': 'メモをはる',
    'board.remove': 'このメモをはがす', 'board.pinned': 'メモをコルクボードにはりました。', 'board.limit': 'ちょっとひとやすみ — コルクボードがいっぱいです。メモはこの端末にほぞんされました。', 'psst': 'ないしょ：ベルを4回ならすか、404とうってみて。',
    'board.p1': 'きみはよくがんばってるよ。', 'board.p2': 'きょうはねこをなでよう。', 'board.p3': 'おちゃがたいていのことをなおすよ。', 'board.p4': '404？いいえ、4-0-ゴロゴロ。', 'board.p5': 'まいごになって、ねこにあえた。', 'board.p6': 'ゆうびんやさんはモチにきまり！',
    'board.s1': 'ここにいたらなぁ！（ビスケット）', 'board.s2': 'クロワッサンはおきゃくさまの分です。（モチ）',
    'finds': 'みつけたもの：{n} / {total}', 'finds.done': 'ぜんぶみつけました！モチがパレードをよびます。',
    'hot.kettle': 'やかんにさわる', 'hot.statue': 'ねこのおきものにさわる', 'hot.cake': 'ケーキをみる', 'hot.display': 'ショーケースをのぞく', 'hot.window': 'まどのそとをみる（ひるとよるがかわります）',
    'bub.kettle': 'おちゃができたよ！ねこの毛はいっていません。', 'bub.statue1': 'こちらはヒゲおばあちゃん。とてもかしこい。とてもコンクリート。', 'bub.statue2': '1987年からうごいていません。',
    'bub.cake': 'さわっちゃダメ！おきゃくさまの分です。', 'bub.cake2': 'モチはケーキなんてみていません。ぜんぜん。', 'bub.display': 'やきたてクロワッサン！まだあったかいよ。',
    'bub.win.night': 'おやすみ、おつきさま！', 'bub.win.day': 'おはよう、おひさま！', 'pc.close': 'とじる', 'pc.open': '手紙をひらく',
    'say.parade1': 'このたんまつで出会った1ぴきのねこが、あいさつにカウンターを歩いてきます。',
    'say.paradeN': 'このたんまつで出会った{n}ひきのねこが、あいさつにカウンターを歩いてきます。',
    'say.wakeFallback': 'モチは目をさまして、手紙からおりました。',
    'parade.note': 'ひみつのパレード！出会ったねこたち：{names}。',
    'footer.addr': 'ケトル＆キトン · ムンバイ、バンドラ・ウェスト、ティーポット通り12番地',
    'footer.hours': 'えいぎょうじかん',
    'footer.credits': '3Dモデル：Poly Haven（CC0）、"Cat Walk"（LostBoyz2078 / CC BY-NC 4.0）、"Animated Butterfly"（Artistic_side / CC BY 4.0）、"Fantasy Butterfly Animation"（lunequinox / CC BY 4.0）を加工。フォント：Fraunces、Nunito、Caveat（SIL OFL）。three.js（MIT）使用。',
    'doc.title': '{name}はおひっこし · Kettle & Kitten',
    'sub.he': '', 'sub.she': '', 'pos.he': '', 'pos.she': '',
  },
};

/** A translated string; {placeholders} are filled from vars. Falls back to English, then to the key. */
export function T(key, vars = {}) {
  const s = (S[lang] && S[lang][key]) ?? S.en[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ''));
}

// ---- the adopted cat, in words -------------------------------------------------------------------
const FUR = {
  en: { cream: 'cream', white: 'white', ginger: 'ginger', caramel: 'caramel', cocoa: 'cocoa', grey: 'grey', 'blue-grey': 'blue-grey', charcoal: 'charcoal' },
  hi: { cream: 'क्रीम रंग की', white: 'सफ़ेद', ginger: 'अदरक रंग की', caramel: 'कैरेमल रंग की', cocoa: 'कोको रंग की', grey: 'स्लेटी', 'blue-grey': 'नीली-स्लेटी', charcoal: 'कोयले-सी काली' },
  ja: { cream: 'クリーム色の', white: '白い', ginger: 'オレンジ色の', caramel: 'キャラメル色の', cocoa: 'ココア色の', grey: 'グレーの', 'blue-grey': '青みがかったグレーの', charcoal: 'チャコール色の' },
};
const PAT = {
  hi: { solid: '', tabby: 'धारीदार', tuxedo: 'टक्सीडो', calico: 'तिरंगी', spots: 'चितकबरी' },
  ja: { solid: '', tabby: 'とら模様の', tuxedo: 'はちわれの', calico: '三毛の', spots: 'ぶち模様の' },
};
const ACC = {
  hi: { none: '', bow: ', लाल रिबन के साथ', scarf: ', हरे स्कार्फ़ में', bell: ', घंटी वाले पट्टे के साथ', hat: ', छोटी टोपी में' },
  ja: { none: '', bow: '赤いリボンの', scarf: 'みどりのスカーフの', bell: 'すずの首輪の', hat: '小さな帽子の' },
};

/** "a ginger tabby cat with a red bow" in the chosen language. */
export function describe(t) {
  if (lang === 'hi') return `${t.pattern === 'calico' ? '' : FUR.hi[t.furName] + ' '}${PAT.hi[t.pattern]} बिल्ली${ACC.hi[t.acc]}`.replace(/\s+/g, ' ').trim();
  if (lang === 'ja') return `${ACC.ja[t.acc]}${t.pattern === 'calico' ? '' : FUR.ja[t.furName]}${PAT.ja[t.pattern]}ねこ`;
  const acc = { none: '', bow: ' with a red bow', scarf: ' in a little sage scarf', bell: ' with a bell collar', hat: ' in a tiny hat' }[t.acc];
  const pat = { solid: '', tabby: ' tabby', tuxedo: ' tuxedo', calico: ' calico', spots: ' spotty' }[t.pattern];
  return `a ${t.pattern === 'calico' ? '' : FUR.en[t.furName]}${pat} cat${acc}`.replace(/\s+/g, ' ');
}

const HOME_NAME = {
  hi: { 'sunny window': 'धूप वाली खिड़की', 'cushion fort': 'कुशन का किला', bookshelf: 'किताबों की अलमारी', 'balcony garden': 'बालकनी का बग़ीचा' },
  ja: { 'sunny window': 'ひなたの窓辺', 'cushion fort': 'クッションのとりで', bookshelf: '本だな', 'balcony garden': 'ベランダの庭' },
};
const HOME_LINE = {
  hi: {
    'sunny window': 'नए सोफ़े पर दो से चार बजे तक धूप आती है, और मैंने वह सारी धूप अपनी कर ली है।',
    'cushion fort': 'मेरे नए इंसान ने मेरे लिए कुशनों का किला बनाया है। वही अब मेरा घर है, और वहाँ मेरा ही राज है।',
    bookshelf: 'यहाँ एक अलमारी है जिसमें बिल्ली के नाप की ठीक एक जगह खाली है। जैसे मेरे लिए ही बनी हो।',
    'balcony garden': 'हमारी बालकनी में पुदीना और कबूतर हैं। कबूतर मुझे देखते हैं और मैं उन्हें।',
  },
  ja: {
    'sunny window': '新しいソファには2時から4時までお日さまが当たるの。その時間はぜんぶ、わたしのものにしたよ。',
    'cushion fort': '新しい人がクッションのとりでを作ってくれたの。そこがいまのわたしのおうち。そこでは、わたしがいちばんえらいんだよ。',
    bookshelf: 'ここの本だなには、ねこサイズのすきまがちょうど1つあるの。わたしのために空いていたみたい。',
    'balcony garden': 'ベランダにはミントとハトがいるよ。わたしはハトを見て、ハトもわたしを見かえすの。',
  },
};
export const homeName = h => (lang === 'en' ? h.id : HOME_NAME[lang][h.id] ?? h.id);
export const homeLine = h => (lang === 'en' ? h.line : HOME_LINE[lang][h.id] ?? h.line);

// ---- places the search can find, with their names in each language --------------------------------
const PLACE_NAME = {
  hi: {
    '/': 'होम', '/menu': 'मेन्यू', '/menu#matcha-latte': 'मैचा लाटे', '/menu#chai': 'मसाला चाय', '/menu#coffee': 'फ़्लैट व्हाइट', '/menu#hot-chocolate': 'हॉट चॉकलेट',
    '/menu#bakery': 'बेकरी काउंटर', '/menu#croissant': 'बटर क्रोसां', '/menu#cinnamon-swirl': 'दालचीनी स्विरल', '/menu#melon-pan': 'मेलन पैन', '/menu#cookies': 'बिल्ली-कान कुकीज़',
    '/menu#cake': 'स्ट्रॉबेरी शॉर्टकेक', '/menu#carrot-cake': 'गाजर केक', '/menu#sourdough': 'सावरडो ब्रेड', '/cats': 'हमारी बिल्लियाँ', '/cats#adopt': 'बिल्ली गोद लो',
    '/cats#pepper': 'पेपर (टक्सीडो)', '/cats#sage': 'सेज (स्लेटी धारीदार)', '/cats#marmalade': 'मार्मलेड (अदरक)', '/cats#clover': 'क्लोवर (कैलिको)', '/cats#bao': 'बाओ (कलरपॉइंट)', '/cats#earl-grey': 'अर्ल ग्रे (नीली-स्लेटी)',
    '/visit': 'आइए', '/visit#hours': 'खुलने का समय', '/visit#book': 'टेबल बुक करो',
  },
  ja: {
    '/': 'ホーム', '/menu': 'メニュー', '/menu#matcha-latte': '抹茶ラテ', '/menu#chai': 'マサラチャイ', '/menu#coffee': 'フラットホワイト', '/menu#hot-chocolate': 'ホットチョコレート',
    '/menu#bakery': 'ベーカリーカウンター', '/menu#croissant': 'バタークロワッサン', '/menu#cinnamon-swirl': 'シナモンロール', '/menu#melon-pan': 'メロンパン', '/menu#cookies': 'ねこ耳クッキー',
    '/menu#cake': 'いちごのショートケーキ', '/menu#carrot-cake': 'キャロットケーキ', '/menu#sourdough': 'サワードウ', '/cats': 'ねこたち', '/cats#adopt': 'ねこをむかえる',
    '/cats#pepper': 'ペッパー（はちわれ）', '/cats#sage': 'セージ（グレーのとら）', '/cats#marmalade': 'マーマレード（茶トラ）', '/cats#clover': 'クローバー（三毛）', '/cats#bao': 'バオ（シャム系）', '/cats#earl-grey': 'アールグレイ（青みグレー）',
    '/visit': 'あそびにきて', '/visit#hours': 'えいぎょうじかん', '/visit#book': 'テーブルをよやくする',
  },
};
export const placeTitle = p => (lang === 'en' ? p.t : PLACE_NAME[lang][p.u] ?? p[lang] ?? p.t);
