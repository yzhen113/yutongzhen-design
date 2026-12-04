"use client";

import { useLayoutEffect } from "react";

const SCROLL_KEY = "home-scroll";
const RETURN_KEY = "home-return";

function read(key: string) {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, value);
  } catch {
    // Storage blocked: the home page just opens at the top.
  }
}

/** Call from a case study link back to the home page, so it reopens where the reader left it. */
export function markHomeReturn() {
  write(RETURN_KEY, "1");
  // Lets the stylesheet run the morph in reverse (see globals.css).
  document.documentElement.dataset.morph = "back";
}

/**
 * Remembers how far down the home page was when a project opened, and puts it
 * back on the way out. The card is then on screen where it was, so the hero
 * shrinks back into it instead of vanishing.
 */
export function HomeScrollMemory() {
  useLayoutEffect(() => {
    // The reverse morph is over once the grid has been shown for a moment.
    const clearBack = window.setTimeout(() => delete document.documentElement.dataset.morph, 800);

    // Runs before the page transition captures the home page.
    if (read(RETURN_KEY)) {
      write(RETURN_KEY, null);
      const y = Number(read(SCROLL_KEY));
      if (y > 0) window.scrollTo(0, y);
    }

    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.('a[href^="/projects/"]');
      if (link) {
        // Opening a project always runs the morph forward.
        delete document.documentElement.dataset.morph;
        write(SCROLL_KEY, String(window.scrollY));
      }
    };
    document.addEventListener("click", onClick, true);
    return () => {
      window.clearTimeout(clearBack);
      document.removeEventListener("click", onClick, true);
    };
  }, []);

  return null;
}
