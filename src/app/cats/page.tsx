import SiteShell from "../SiteShell";

// Six residents (personalities from public/assets/pages/index.md). The portrait art
// has a blank name plate; the name is real text placed on it.
const CATS = [
  { n: 1, name: "Bowtie", alt: "A tuxedo cat in a red bow tie, wide awake", note: "Dapper and always on time." },
  { n: 2, name: "Dozy", alt: "A sleepy grey tabby with half-closed eyes", note: "Naps on the warmest shelf." },
  { n: 3, name: "Marmalade", alt: "A cheeky ginger tabby with her tongue out", note: "Steals the best cushion." },
  { n: 4, name: "Blossom", alt: "A sweet calico with a pink flower behind her ear", note: "Loves a chin scratch." },
  { n: 5, name: "Pip", alt: "A surprised colourpoint cat with big round eyes", note: "Startled by everything, happily." },
  { n: 6, name: "Grumble", alt: "A grumpy but lovable blue-grey cat in a moss scarf", note: "Pretends not to like you." },
];

export default function Cats() {
  return (
    <SiteShell title="Our Cats">
      <p>
        Meet our residents. When a cat gets adopted, they move to a forever
        home and send us a postcard, so every goodbye here is a happy one.
      </p>
      <ul className="cat-grid">
        {CATS.map((c) => (
          <li key={c.n} className="cat-card">
            <div className="portrait">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/assets/pages/cat-portrait-${c.n}.svg`} alt={c.alt} width={200} height={250} />
              <span className="portrait-name">{c.name}</span>
            </div>
            <span>{c.note}</span>
          </li>
        ))}
      </ul>
    </SiteShell>
  );
}
