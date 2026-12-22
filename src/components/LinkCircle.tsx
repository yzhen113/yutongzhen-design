"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { watchTextSelection } from "@/lib/textSelection";

/**
 * The nav's hand-drawn loop, stretched around a whole word and drawn on when
 * its link is hovered. The path is rebuilt at the link's real size, so the
 * stroke stays 1px instead of thickening when the loop is stretched. The link
 * needs the `scribble-link` class (see globals.css).
 */

// The nav doodle (see SiteHeader), in its own 29 x 23 box.
const DOODLE: [number, number][] = [
  [8.351, 4.465],
  [1.722, 8.67], [-3.233, 19.057], [2.558, 20.436],
  [16.65, 23.792], [29.544, 11.382], [26.569, 3.933],
  [24.189, -2.027], [9.363, 0.087], [2.248, 1.889],
];
const BOX_W = 29;
const BOX_H = 23;
// How far the loop reaches past the word on each side.
const PAD_X = 5;
const PAD_Y = 4;

function loopPath(width: number, height: number) {
  const w = width + PAD_X * 2;
  const h = height + PAD_Y * 2;
  const pts = DOODLE.map(([x, y]) => `${((x / BOX_W) * w).toFixed(2)} ${((y / BOX_H) * h).toFixed(2)}`);
  return `M${pts[0]}C${pts.slice(1, 4).join(" ")}C${pts.slice(4, 7).join(" ")}C${pts.slice(7, 10).join(" ")}`;
}

export function LinkCircle() {
  const ref = useRef<HTMLSpanElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);

  useLayoutEffect(() => {
    watchTextSelection();
    const link = ref.current?.closest("a");
    if (!link) return;
    const update = () => {
      const r = link.getBoundingClientRect();
      setSize({ w: r.width, h: r.height });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(link);
    return () => observer.disconnect();
  }, []);

  return (
    <span ref={ref} className="link-circle" aria-hidden>
      {size ? (
        <svg
          width={size.w + PAD_X * 2}
          height={size.h + PAD_Y * 2}
          viewBox={`0 0 ${size.w + PAD_X * 2} ${size.h + PAD_Y * 2}`}
          style={{ left: -PAD_X, top: -PAD_Y }}
          fill="none"
        >
          <path d={loopPath(size.w, size.h)} pathLength={1} />
        </svg>
      ) : null}
    </span>
  );
}
