"use client";

import { useLayoutEffect, useRef } from "react";
import { watchTextSelection } from "@/lib/textSelection";

/**
 * Hand-drawn underline that strokes on when its link is hovered, drawn at one
 * fixed scale (never stretched). Each scribble's last stroke runs on to the
 * right, and only as much of it is drawn as reaches just past the link's end,
 * so the line finishes on its own round tip instead of being cut off. The link
 * needs the `scribble-link` class (see globals.css).
 */
const SCRIBBLES = {
  // Same scribble as the old Product / Experience tab switch, its final stroke
  // carried on far enough for a long link.
  long: {
    d: "M0.230469 17.5C16.8971 8.83333 97.4269 -2.23046 100.23 2.12065C103.034 6.47176 48.7305 22.6999 46.7305 17.5C45.8262 15.1489 99.2305 0.5 119.73 0.5C128.23 0.5 138.23 0.623512 139.73 3.14917C140.896 5.11096 129.445 8.14917 129.23 6.64917C128.945 4.64917 176.23 0.5 197.23 0.5C214.03 0.5 246.897 3.8334 261.23 5.5001C285 7.3 335 6.6 380 6.6C450 6.6 540 6.2 640 5.8",
    width: 641,
  },
  // The long scribble with its loops flattened, for a link in a wrapping
  // paragraph: it stays clear of the line below.
  flat: {
    d: "M0.5 11.5C18 7.2 70 2.6 94 3.4C103 3.7 99 8 90 9.8C84 11 82 9.8 85 8.4C95 4 150 2.6 205 3.4C265 4.3 335 5.2 400 5.2C480 5.2 560 4.9 640 4.6",
    width: 641,
  },
  // Traced from Yutong's drawing, for Carnegie Mellon University: a rise to a
  // peak, a loop hanging below the line, a hairpin, then a long arc out to the
  // right. Drawn at three-quarters height so the loop stays near the word.
  loop: {
    d: "M0.7 3.1C18.3 -1.3 49.8 -4 81.2 -4.2C104.8 -4.3 124.5 -3.2 132.3 -1.1C134.9 -0.1 124.5 -0.4 115.3 0.7C104.8 2.3 96.3 5.2 95.1 8C94.3 10.6 103.5 10.9 110 9.5C119.2 7.4 129.7 3.3 132.3 0.3C134.3 -1.7 138.9 -2.2 152 -2.6C165.1 -3.1 179.5 -3.2 190 -2.2C197.8 -1.5 197.8 -0.1 191.3 0.9C186 1.9 180.8 2.9 180.1 3.5C179.5 4 184.7 2.3 196.5 0.6C216.2 -1.1 248.9 -3.4 283 -3.5C320.9 -3.4 353.7 -0.7 381.2 2.5C419.2 4.8 497.8 5.4 640.6 5.4",
    width: 641,
  },
  // A shorter cousin for a short word: one swoop up, a single hairpin back,
  // then a long easy stroke out to the right.
  short: {
    d: "M0.5 15.5C12 9 46 2.2 66 2.6C76 2.8 70.5 7.6 58 11.4C50.5 13.7 47 12.6 49.5 10.6C56 5.6 98 2 124 2.4C146 2.8 170 5.2 196 7.4",
    width: 197,
  },
} as const;
// The scribbles' scale: 262 units are drawn 100px wide.
const PX_PER_UNIT = 100 / 262;
// How far the line runs past the end of the link, enough to cover a period.
const OVERSHOOT_PX = 3;

export function LinkScribble({ variant = "long" }: { variant?: keyof typeof SCRIBBLES }) {
  const pathRef = useRef<SVGPathElement>(null);
  const probeRef = useRef<SVGPathElement>(null);
  const { d, width } = SCRIBBLES[variant];

  useLayoutEffect(() => {
    watchTextSelection();
    const path = pathRef.current;
    // Measured on a twin without `pathLength`: Safari reports lengths in
    // pathLength units, which would make the whole scribble draw.
    const probe = probeRef.current;
    const link = path?.closest("a");
    if (!path || !probe || !link) return;

    const total = probe.getTotalLength();
    const update = () => {
      const linkWidth = link.getBoundingClientRect().width;
      // Hidden (the sidebar is display: none below the desktop breakpoint):
      // nothing to measure, and a 0 here would make the next resize draw.
      if (linkWidth === 0) return;
      const target = (linkWidth + OVERSHOOT_PX) / PX_PER_UNIT;
      // Walk back from the end to the last point still short of the target:
      // the loops at the start double back, so only the final run counts.
      // Big strides first, then single units, to keep path lookups few.
      let length = total;
      while (length > 0 && probe.getPointAtLength(length).x >= target) length -= 24;
      length = Math.max(length, 0);
      while (length < total && probe.getPointAtLength(length + 1).x < target) length += 1;
      const draw = Math.min(1, (length + 1) / total);
      const value = draw.toFixed(4);
      if (path.style.getPropertyValue("--draw") === value) return;
      // A resize changes how much of the line there is, not whether it shows:
      // apply it without the hover transition, so it never visibly draws.
      path.style.transition = "none";
      path.style.setProperty("--draw", value);
      path.getBoundingClientRect();
      path.style.transition = "";
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(link);
    return () => observer.disconnect();
  }, [d]);

  return (
    <span
      className="link-scribble"
      style={{ width: `${(width * PX_PER_UNIT).toFixed(2)}px` }}
      aria-hidden
    >
      <svg viewBox={`0 0 ${width} 20`} fill="none">
        <path ref={pathRef} d={d} pathLength={1} />
        <path ref={probeRef} d={d} className="link-scribble__probe" />
      </svg>
    </span>
  );
}
