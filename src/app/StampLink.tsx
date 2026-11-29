import Link from "next/link";

// A perforated postage stamp that links to a real page. The stamp art
// (public/assets/mail/stamp-*.svg) is decorative; the label is real text.
export type StampId = "menu" | "cats" | "visit" | "home";

export default function StampLink({ href, id, label }: { href: string; id: StampId; label: string }) {
  return (
    // prefetch off: prefetching a page also preloads its images, which would load
    // ~20 unused pictures on the 404 page and hurt its speed
    <Link className="stamp-link" href={href} prefetch={false}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/assets/mail/stamp-${id}.svg`} alt="" width={60} height={75} draggable={false} />
      <span>{label}</span>
    </Link>
  );
}
