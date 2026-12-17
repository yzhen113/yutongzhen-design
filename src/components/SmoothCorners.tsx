"use client";

import { getSvgPath } from "figma-squircle";
import { useLayoutEffect, useRef, type ComponentPropsWithRef } from "react";

export const CORNER_SMOOTHING = 0.6;

export function smoothCornerPath(width: number, height: number, radius: number) {
  return getSvgPath({ width, height, cornerRadius: radius, cornerSmoothing: CORNER_SMOOTHING });
}

/**
 * Responsive Figma-style corners, including a border that follows the same curve.
 *
 * `cover` paints the area outside the curve in that color, above the content.
 * Use it for video on a solid background: Safari snaps a video's own layer to
 * whole pixels but not the clip around it, so on a fractional position the
 * video pokes past the curve at the top and bottom edges. The cover hides it.
 */
export function SmoothCorners({
  radius = 8,
  cover,
  ref,
  children,
  style,
  ...props
}: ComponentPropsWithRef<"div"> & { radius?: number; cover?: string }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const coverRef = useRef<SVGSVGElement>(null);
  useLayoutEffect(() => {
    const host = hostRef.current;
    if (!host || radius <= 0) return;
    const computed = getComputedStyle(host);
    const borderWidth = parseFloat(computed.borderTopWidth) || 0;

    const update = (width: number, height: number) => {
      if (!width || !height) return;
      const scale = parseFloat(computed.getPropertyValue("--smooth-radius-scale")) || 1;
      const cornerRadius = radius * scale;
      const d = smoothCornerPath(width, height, cornerRadius);
      host.style.setProperty("--smooth-clip", `path('${d}')`);
      host.dataset.cornersReady = "true";
      const coverSvg = coverRef.current;
      if (coverSvg) {
        // Reach 1px past the box on every side to cover anything Safari's
        // pixel-snapped video paints outside it.
        coverSvg.setAttribute("viewBox", `-1 -1 ${width + 2} ${height + 2}`);
        coverSvg.firstElementChild?.setAttribute("d", `M-1 -1H${width + 1}V${height + 1}H-1Z${d}`);
      }
      if (!borderWidth) return;

      // Clip the media itself at the padding edge. Only the solid frame
      // reaches the antialiased outer curve, even during the reveal zoom.
      const inner = smoothCornerPath(
        Math.max(0, width - 2 * borderWidth),
        Math.max(0, height - 2 * borderWidth),
        Math.max(0, cornerRadius - borderWidth),
      );
      host.style.setProperty("--smooth-inner-clip", `path('${inner}')`);
      host.style.setProperty("--smooth-border", computed.borderTopColor);
      host.dataset.smoothFrame = "true";
    };
    update(parseFloat(computed.width), parseFloat(computed.height));
    const observer = new ResizeObserver(([entry]) => {
      const box = entry.borderBoxSize[0];
      if (box) update(box.inlineSize, box.blockSize);
    });
    observer.observe(host);
    return () => {
      observer.disconnect();
      delete host.dataset.cornersReady;
      delete host.dataset.smoothFrame;
      host.style.removeProperty("--smooth-clip");
      host.style.removeProperty("--smooth-inner-clip");
      host.style.removeProperty("--smooth-border");
    };
  }, [radius]);

  return (
    <div
      {...props}
      ref={(node) => {
        hostRef.current = node;
        if (typeof ref === "function") return ref(node);
        if (ref) ref.current = node;
      }}
      data-smooth-corners={radius > 0 ? "0.6" : undefined}
      data-smooth-cover={cover && radius > 0 ? "" : undefined}
      style={{ ...style }}
    >
      <div className="smooth-corner-content">{children}</div>
      {cover && radius > 0 ? (
        <svg ref={coverRef} className="smooth-corner-cover" preserveAspectRatio="none" aria-hidden>
          <path fill={cover} fillRule="evenodd" />
        </svg>
      ) : null}
    </div>
  );
}
