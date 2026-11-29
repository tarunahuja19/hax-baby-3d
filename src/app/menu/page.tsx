import SiteShell from "../SiteShell";

const ITEMS = [
  { img: "menu-matcha-latte", alt: "A cup of matcha latte with heart art", name: "Matcha Latte", note: "Whisked, frothy and a little sweet." },
  { img: "menu-chai", alt: "A clay cup of masala chai with cinnamon sticks", name: "Masala Chai", note: "Spiced and steaming, in a clay kulhad." },
  { img: "menu-coffee", alt: "A blue mug of coffee", name: "Coffee", note: "A strong, friendly mug." },
  { img: "menu-hot-chocolate", alt: "A red mug of hot chocolate with marshmallows", name: "Hot Chocolate", note: "Whipped cream and pink marshmallows." },
  { img: "menu-cookies", alt: "A stack of chocolate-chip cookies with a cat-face cookie on top", name: "Chocolate-Chip Cookies", note: "One of them has a cat face." },
  { img: "menu-cake", alt: "A slice of strawberry shortcake with a fork", name: "Strawberry Shortcake", note: "A slice, with a fork." },
];

export default function Menu() {
  return (
    <SiteShell title="The Menu">
      <ul className="menu-grid">
        {ITEMS.map((it) => (
          <li key={it.name} className="menu-item">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/assets/pages/${it.img}.svg`} alt={it.alt} width={120} height={120} />
            <strong>{it.name}</strong>
            <span>{it.note}</span>
          </li>
        ))}
      </ul>
    </SiteShell>
  );
}
