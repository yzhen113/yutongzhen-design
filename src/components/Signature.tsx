import { useEffect } from "react";

// Allow the 250ms delay and 1.8s animation to finish before locking the final frame.
const DRAW_MS = 2200;

// Centerline of the handwritten mark, traced in the reference PNG's coordinates.
// Keep one open path so only the pen tip adds ink, even at crossings.
const STROKE = [
  "M293.5 120",
  "C291 128 286 149 290 147", // Opening downstroke
  "C300 140 327 113 349 90",
  "C377 61 422 20 420.5 7", // Tall loop
  "C420 0 385 48 349 90",
  "C328 118 304 154 280 181.5",
  "C251 216 217 236 197 236.5", // Lower loop
  "C184 237 190 219 203 206",
  "C243 166 350 115 439 91", // Right-hand flourish
  "C434 99 387 116 368 127",
  "C388 123 448 119 443 126",
  "C432 140 371 148 300 154.5",
  "C188 165 80 177 76.5 155", // Underline and exit
  "C72 127 173 111 327 113.5",
  "C430 114.5 553 125 655 137.5",
].join(" ");

export function Signature() {
  // Draw once per page load. A copy that is unhidden later (the window crosses
  // a breakpoint) would otherwise replay the animation, so once the first draw
  // is done every copy shows the finished mark.
  useEffect(() => {
    const root = document.documentElement;
    if (root.dataset.signatureDrawn) return;
    const timer = window.setTimeout(() => {
      root.dataset.signatureDrawn = "true";
    }, DRAW_MS);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <svg
      viewBox="0 -198 663 663"
      width={101}
      height={101}
      className="signature block h-[101px] w-[101px] max-w-none overflow-visible"
      aria-hidden
    >
      <path className="signature-stroke" d={STROKE} pathLength={1} />
    </svg>
  );
}
