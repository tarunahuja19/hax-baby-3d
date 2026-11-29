"use client";

import Link from "next/link";
import { tr, useLang } from "../lib/i18n";

// The route stamps on the 404 card and in Story mode, with labels in the
// visitor's language. (The artwork is decorative; the label is real text.)
export type StampItem = { href: string; id: "menu" | "cats" | "visit" | "home"; label: "route.menu" | "route.cats" | "route.visit" | "route.cafe" };

export default function StampNav({ items }: { items: StampItem[] }) {
  const lang = useLang();
  return (
    <nav className="stamps" aria-label={tr("card.stamps", {}, lang)}>
      {items.map((s) => (
        // prefetch off: prefetching a page also preloads its images, which would load
        // ~20 unused pictures on the 404 page and hurt its speed
        <Link key={s.id} className="stamp-link" href={s.href} prefetch={false}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/assets/mail/stamp-${s.id}.svg`} alt="" width={60} height={75} draggable={false} />
          <span>{tr(s.label, {}, lang)}</span>
        </Link>
      ))}
    </nav>
  );
}
