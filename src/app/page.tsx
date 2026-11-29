import SiteShell from "./SiteShell";
import StampLink from "./StampLink";

export default function Home() {
  return (
    <SiteShell title="Kettle & Kitten">
      <div className="page-hero">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/pages/home-cafe-front.svg" alt="The Kettle & Kitten café front, with Mochi the cat awake on the step" width={800} height={600} />
      </div>
      <p>
        A cosy cat café where you can also adopt the cats. Pull up a cushion,
        order something warm, and say hello to our residents.
      </p>
      <nav className="stamps" aria-label="Explore">
        <StampLink href="/menu" id="menu" label="The Menu" />
        <StampLink href="/cats" id="cats" label="Our Cats" />
        <StampLink href="/visit" id="visit" label="Visit Us" />
      </nav>
    </SiteShell>
  );
}
