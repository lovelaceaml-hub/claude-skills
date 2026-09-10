// Live-app-release pop-up for a Next.js App Router app. No external dependencies.
//
// Usage:
// 1. Save as e.g. app/components/ReleaseBanner.tsx in the CURRENT (production) build only.
// 2. Render it once from app/layout.tsx: <ReleaseBanner />
// 3. Set the next URL as an environment variable, for example in .env.production:
//      NEXT_PUBLIC_RELEASE_NEXT_URL=https://project-next.vercel.app/
//    and optionally:
//      NEXT_PUBLIC_RELEASE_VERSION_LABEL=next version
// 4. In the NEW build, render <BackToCurrentVersionLink currentUrl="https://project.vercel.app/" />
//    somewhere visible, or paste the one-line snippet at the bottom of this file directly.

"use client";

import { useEffect, useRef, useState } from "react";

const STORAGE_KEY = "liveAppRelease.choice";
const STAY_DAYS = 7;

type StoredChoice = { choice: "next" | "stay"; at: number };

function readChoice(): StoredChoice | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as StoredChoice) : null;
  } catch {
    return null;
  }
}

function writeChoice(choice: "next" | "stay") {
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ choice, at: Date.now() })
    );
  } catch {
    // localStorage unavailable, fail open: banner shows every load.
  }
}

export default function ReleaseBanner() {
  const nextUrl = process.env.NEXT_PUBLIC_RELEASE_NEXT_URL ?? "";
  const versionLabel = process.env.NEXT_PUBLIC_RELEASE_VERSION_LABEL ?? "next version";

  const [visible, setVisible] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const tryBtnRef = useRef<HTMLButtonElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!nextUrl) return; // not configured for this deployment, stay silent

    const stored = readChoice();

    if (stored && stored.choice === "next") {
      setRedirecting(true);
      window.location.replace(nextUrl);
      return;
    }

    if (stored && stored.choice === "stay") {
      const stayMs = STAY_DAYS * 24 * 60 * 60 * 1000;
      if (Date.now() - stored.at < stayMs) {
        return; // still inside the 7 day quiet period
      }
    }

    previouslyFocused.current = document.activeElement as HTMLElement | null;
    setVisible(true);
  }, [nextUrl]);

  useEffect(() => {
    if (visible) {
      tryBtnRef.current?.focus();
    }
  }, [visible]);

  function close(restoreFocus: boolean) {
    setVisible(false);
    if (restoreFocus) {
      previouslyFocused.current?.focus?.();
    }
  }

  function handleTry() {
    writeChoice("next");
    window.location.href = nextUrl;
  }

  function handleStay() {
    writeChoice("stay");
    close(true);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      writeChoice("stay");
      close(true);
    }
  }

  if (!visible || redirecting) return null;

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="live-app-release-text"
      onKeyDown={handleKeyDown}
      style={{
        position: "fixed",
        left: "50%",
        bottom: 16,
        transform: "translateX(-50%)",
        zIndex: 2147483000,
        maxWidth: "min(92vw, 480px)",
        width: "100%",
        background: "#1b1f24",
        color: "#f4f6f8",
        border: "1px solid #3a4048",
        borderRadius: 10,
        boxShadow: "0 6px 24px rgba(0, 0, 0, 0.35)",
        padding: "14px 16px",
        font: "14px/1.4 -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif",
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: "10px 14px",
      }}
    >
      <p id="live-app-release-text" style={{ margin: 0, flex: "1 1 220px", color: "inherit" }}>
        A new version is ready ({versionLabel}).
      </p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button
          ref={tryBtnRef}
          type="button"
          onClick={handleTry}
          style={{
            font: "inherit",
            borderRadius: 6,
            padding: "8px 12px",
            cursor: "pointer",
            background: "#4f8cff",
            color: "#05101f",
            fontWeight: 600,
            border: "1px solid #4f8cff",
          }}
        >
          Try the new version
        </button>
        <button
          type="button"
          onClick={handleStay}
          style={{
            font: "inherit",
            borderRadius: 6,
            padding: "8px 12px",
            cursor: "pointer",
            background: "transparent",
            color: "inherit",
            border: "1px solid #6b7280",
          }}
        >
          Stay on this version
        </button>
      </div>
    </div>
  );
}

// Matching "Back to the current version" link, render this from the NEW build.
// It clears the stored choice so the next visit to production shows the pop-up again
// instead of redirecting.
export function BackToCurrentVersionLink({ currentUrl }: { currentUrl: string }) {
  return (
    <a
      href={currentUrl}
      onClick={() => {
        try {
          window.localStorage.removeItem(STORAGE_KEY);
        } catch {
          // ignore, the link still navigates back
        }
      }}
    >
      Back to the current version
    </a>
  );
}
