import type { Metadata } from "next";
import { AppErrorBoundary } from "./app-error-boundary";
import "./globals.css";
import "./zip-theme.css";

export const metadata: Metadata = {
  icons: { icon: "/brand/chainsa-icon.png", apple: "/brand/chainsa-icon.png" },
  title: "ChainSa — Understand Myanmar. Discover Change.",
  description: "Explore Myanmar with locally bundled state and region boundaries, NASA observations, interactive charts, and evidence-grounded AI assistance.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" translate="no" className="notranslate" suppressHydrationWarning>
      <head>
        <meta name="google" content="notranslate" />
        <link rel="stylesheet" href="/earthlens-palette.css" />
        <link rel="stylesheet" href="/brand-buttons.css" />
        <link rel="stylesheet" href="/history.css" />
        <link rel="stylesheet" href="/sound-settings.css" />
        <script src="/theme.js" />
        <script src="/earthlens-language.js" />
        {/* Same fonts as the EarthLens demo */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Padauk:wght@400;700&family=Space+Grotesk:wght@500;600;700&display=swap"
        />
      </head>
      <body translate="no" className="notranslate">
        <AppErrorBoundary>{children}</AppErrorBoundary>
      </body>
    </html>
  );
}
