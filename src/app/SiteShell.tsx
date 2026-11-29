import Link from "next/link";
import routes from "../../content/routes.json";

// Shared frame for the four real pages (all return HTTP 200).
export default function SiteShell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <main id="main" className="wrap">
      <header className="site-head">
        <a href="/" className="site-logo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/brand/logo.svg" alt="Kettle & Kitten, home" width={200} height={46} />
        </a>
        <nav aria-label="Main">
          <ul className="nav">
            {routes
              .filter((r) => r.id !== "home")
              .map((r) => (
                <li key={r.id}>
                  <Link href={r.path} prefetch={false}>
                    {r.label}
                  </Link>
                </li>
              ))}
          </ul>
        </nav>
      </header>
      <div className="counter">
        <h1>{title}</h1>
        {children}
      </div>
    </main>
  );
}
