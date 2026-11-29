// Only reached by code that calls notFound(); every missing address is answered by the error page
// (see next.config.ts and src/app/lost-page). Kept deliberately tiny.
export default function NotFound() {
  return (
    <main id="main" style={{ padding: "2rem", fontFamily: "system-ui, sans-serif" }}>
      <h1>This page moved out.</h1>
      <p>
        <a href="/">Back to the café</a>
      </p>
    </main>
  );
}
