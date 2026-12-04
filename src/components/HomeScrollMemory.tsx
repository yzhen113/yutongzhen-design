"use client";

import { useLayoutEffect } from "react";

const ORIGIN_KEY = "home-origin";
const RETURN_KEY = "home-return";

type Origin = { path: string; y: number };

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
    // Storage blocked: the grid just opens at the top.
  }
}

function readOrigin(): Origin | null {
  try {
    const origin = JSON.parse(read(ORIGIN_KEY) ?? "null");
    return origin && typeof origin.path === "string" ? origin : null;
  } catch {
    return null;
  }
}

/** The grid page the current project was opened from (All, Product or Experience). */
export function homeReturnPath(): string {
  return readOrigin()?.path ?? "/";
}

/**
 * Call when leaving a case study for the grid. Returns the grid page the
 * project was opened from (All, Product or Experience), so its card is there
 * for the hero to shrink back into.
 */
export function markHomeReturn(): string {
  write(RETURN_KEY, "1");
  // Lets the stylesheet run the morph in reverse (see globals.css).
  document.documentElement.dataset.morph = "back";
  return homeReturnPath();
}

/**
 * Remembers which grid page and how far down it was when a project opened,
 * and puts the scroll back on the way out. The card is then on screen where it
 * was, so the hero shrinks back into it instead of vanishing.
 */
export function useHomeScrollMemory(path: string) {
  useLayoutEffect(() => {
    // The reverse morph is over once the grid has been shown for a moment.
    const clearBack = window.setTimeout(() => delete document.documentElement.dataset.morph, 800);

    // Runs before the page transition captures the grid.
    if (read(RETURN_KEY)) {
      write(RETURN_KEY, null);
      const origin = readOrigin();
      if (origin?.path === path && origin.y > 0) window.scrollTo(0, origin.y);
    }

    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.('a[href^="/projects/"]');
      if (link) {
        // Opening a project always runs the morph forward.
        delete document.documentElement.dataset.morph;
        write(ORIGIN_KEY, JSON.stringify({ path, y: window.scrollY }));
      }
    };
    document.addEventListener("click", onClick, true);
    return () => {
      window.clearTimeout(clearBack);
      document.removeEventListener("click", onClick, true);
    };
  }, [path]);
}
