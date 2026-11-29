// TRUE-404 RULES (Gate 1). Keep this file a plain, SYNCHRONOUS Server Component:
//  - no "use client" imports that pull the 3D scene into every route,
//  - no async work, no cookies()/headers(), no <Suspense>,
//  - and never add app/loading.tsx or a catch-all route (they turn 404 into 200).
// The visitor's path and the 3D world are added later by a tiny client island.
import CafeSceneLive from "./CafeSceneLive";
import PathNote from "./PathNote";
import CafeLoader from "./CafeLoader";
import StampLink from "./StampLink";

export default function NotFound() {
  return (
    <main id="main" className="wrap">
      <div className="counter">
        <CafeSceneLive />
        <p className="sr-only">Error 404: page not found.</p>
        <h1>This page has moved out.</h1>
        <div className="pencil-note">
          <PathNote />
          <p>
            Like a cat who found a forever home, pages sometimes move out.
            Nothing is broken on your side, and Postmaster Mochi is a little
            sleepy, but she can point you back to the café.
          </p>
        </div>
        <div className="actions">
          <a className="btn" href="/">
            Back to the café
          </a>
        </div>
        <nav className="stamps" aria-label="Pages on this site">
          <StampLink href="/menu" id="menu" label="The Menu" />
          <StampLink href="/cats" id="cats" label="Our Cats" />
          <StampLink href="/visit" id="visit" label="Visit Us" />
        </nav>
        <CafeLoader />
      </div>
    </main>
  );
}
