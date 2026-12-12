import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "sonner";
import { PageTransitionProvider } from "@/components/PageTransition";
import IntroSplash from "@/components/IntroSplash";

export const metadata: Metadata = {
  title: "SMC Room Booking | ระบบจองห้องประชุม",
  description: "ระบบจองห้องประชุม SMC 601 และ SMC 605",
  icons: { icon: "/favicon.ico" },
};

// Runs before the first paint: plays the intro once per browser tab, unless less motion is asked for.
const INTRO_GATE = `try{if(!sessionStorage.getItem("intro-seen")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){sessionStorage.setItem("intro-seen","1");document.documentElement.setAttribute("data-intro-play","")}}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // The script below may add an attribute to <html> before React takes over.
    <html lang="th" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: INTRO_GATE }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://api.fontshare.com/v2/css?f[]=general-sans@400,500,600&display=swap" rel="stylesheet" />
        <link
          href="https://fonts.googleapis.com/css2?family=Geist+Mono:wght@400&family=IBM+Plex+Sans+Thai:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <IntroSplash />
        {/* Presses the settled stamp into the paper: a shade wall inside the letters and uneven ink. */}
        <svg width="0" height="0" aria-hidden="true" focusable="false" className="absolute">
          <filter id="press" x="-5%" y="-5%" width="110%" height="110%">
            <feOffset in="SourceAlpha" dx="1" dy="1" result="shift" />
            <feComposite in="SourceAlpha" in2="shift" operator="out" result="wall" />
            <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" result="noise" />
            <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.6 1.75" result="mask" />
            <feComposite in="SourceGraphic" in2="mask" operator="in" result="ink" />
            <feMerge>
              <feMergeNode in="ink" />
              <feMergeNode in="wall" />
            </feMerge>
          </filter>
        </svg>
        <PageTransitionProvider>{children}</PageTransitionProvider>
        <Toaster
          theme="light"
          position="top-right"
          toastOptions={{
            style: {
              background: "var(--color-cotton)",
              border: "1px solid var(--color-rule-2)",
              borderRadius: "var(--radius-card)",
              color: "var(--color-ink)",
              fontFamily: "var(--font-body)",
            },
          }}
        />
      </body>
    </html>
  );
}
