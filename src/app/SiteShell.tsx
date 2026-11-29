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
      <nav aria-label="Main">
        <ul className="nav">
          {routes.map((r) => (
            <li key={r.id}>
              <Link href={r.path}>{r.id === "home" ? "Kettle & Kitten" : r.label}</Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="counter">
        <h1>{title}</h1>
        {children}
      </div>
    </main>
  );
}
