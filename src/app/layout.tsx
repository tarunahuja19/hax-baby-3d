import type { Metadata, Viewport } from "next";
import "./globals.css";

// Keep this layout STATIC: no cookies(), no headers(), no async work.
// A dynamic root layout can start streaming and turn the 404 into a 200.
export const metadata: Metadata = {
  title: "Kettle & Kitten",
  description:
    "A cosy cat café where you can also adopt the cats. Lost a page? Postmaster Mochi will help you find your way back.",
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    title: "Kettle & Kitten",
    description: "A cosy cat café where pages don't break, they move out.",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "Mochi the postal cat asleep on a letter" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#fff1cb",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        {/* Self-hosted OFL fonts (licences in /fonts/licenses). Absolute paths so nested 404 URLs never break. */}
        <link rel="stylesheet" href="/fonts/fonts.css" />
        <link rel="preload" as="font" type="font/woff2" href="/fonts/nunito-latin-wght-normal.woff2" crossOrigin="anonymous" />
        <link rel="preload" as="font" type="font/woff2" href="/fonts/fraunces-latin-wght-normal.woff2" crossOrigin="anonymous" />
      </head>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
