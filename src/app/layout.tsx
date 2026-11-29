import type { Metadata, Viewport } from "next";
import "./globals.css";

// Keep this layout STATIC: no cookies(), no headers(), no async work.
// A dynamic root layout can start streaming and turn the 404 into a 200.
export const metadata: Metadata = {
  title: "Kettle & Kitten",
  description:
    "A cosy cat café where you can also adopt the cats. Lost a page? Postmaster Mochi will help you find your way back.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#fff1cb",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
