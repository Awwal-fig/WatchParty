"use client";

/** A unique-enough id for things that only live in this tab.
 *
 *  `crypto.randomUUID` needs Safari 15.4, and it throws rather than
 *  returning undefined on anything older — which would take out a
 *  reaction or a floating message. Nothing here is persisted or
 *  trusted, so a fallback is fine. */
export function localId(): string {
  const source = globalThis.crypto as Crypto | undefined;
  if (typeof source?.randomUUID === "function") {
    try {
      return source.randomUUID();
    } catch {
      // Fall through.
    }
  }

  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
