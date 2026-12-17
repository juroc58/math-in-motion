"use client";

import { useEffect } from "react";

/**
 * Registers the Math in Motion service worker.
 *
 * Only registers in production builds so Next.js dev / HMR is never broken.
 * Safe to mount in the root layout: it returns null and has no UI.
 */
export default function SWRegistration() {
  useEffect(() => {
    if (
      process.env.NODE_ENV === "production" &&
      typeof window !== "undefined" &&
      "serviceWorker" in navigator
    ) {
      navigator.serviceWorker
        .register("/sw.js")
        .then((registration) => {
          console.log("[Math in Motion] Service Worker registered:", registration.scope);
        })
        .catch((error) => {
          console.error("[Math in Motion] Service Worker registration failed:", error);
        });
    }
  }, []);

  return null;
}
