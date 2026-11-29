// TRUE-404 RULES (Gate 1). Keep this file a plain, SYNCHRONOUS Server Component:
//  - no "use client" imports that pull the 3D scene into every route,
//  - no async work, no cookies()/headers(), no <Suspense>,
//  - and never add app/loading.tsx or a catch-all route (they turn 404 into 200).
// The visitor's path, language, visit and the 3D world are added later by tiny
// client islands. What the server (and a visitor without JavaScript) sees is
// English text with working links.
import CafeSceneLive from "./CafeSceneLive";
import PathNote from "./PathNote";
import CafeLoader from "./CafeLoader";
import LangSwitcher from "./LangSwitcher";
import StampNav from "./StampNav";
import T from "./T";

export default function NotFound() {
  return (
    <main id="main" className="wrap">
      <div className="counter">
        <LangSwitcher />
        <CafeSceneLive />
        <p className="sr-only">
          <T k="card.error404" />
        </p>
        <h1>
          <T k="card.title" />
        </h1>
        <div className="pencil-note">
          <PathNote />
          <p>
            <T k="card.note" />
          </p>
        </div>
        <div className="actions">
          <a className="btn" href="/">
            <T k="card.back" />
          </a>
        </div>
        <StampNav
          items={[
            { href: "/menu", id: "menu", label: "route.menu" },
            { href: "/cats", id: "cats", label: "route.cats" },
            { href: "/visit", id: "visit", label: "route.visit" },
          ]}
        />
        <CafeLoader />
      </div>
    </main>
  );
}
