"use client";

import { useLayoutEffect, useRef } from "react";
import styles from "./ScrollShrinkMedia.module.css";
import { useScrollShrinkCoverSetter } from "@/components/projects/ScrollShrinkCover";

/** Below this viewport width the effect is skipped and the media stays in column. */
const MIN_VIEWPORT = 1200;
/** Gap below the sticky header while the media is pinned. */
const TOP_GAP = 16;
/** Gap above the viewport bottom so corner controls stay on screen. */
const BOTTOM_GAP = 20;
/** Keep the entire rounded player inside both viewport and clipping ancestors. */
const SIDE_GAP = 20;

function clamp01(value: number) {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

/**
 * Keep the full-height player in flow. Scaling from the bottom removes one
 * pixel of visible height per pixel scrolled, so the top stays pinned and
 * the bottom travels with the next block without resizing either one.
 */
export function ScrollShrinkMedia({
  aspect,
  children,
}: {
  aspect: number;
  children: React.ReactNode;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const setCover = useScrollShrinkCoverSetter();

  useLayoutEffect(() => {
    const host = hostRef.current;
    const inner = innerRef.current;
    if (!host || !inner) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const nativeTimeline =
      CSS.supports("animation-timeline: view()") &&
      CSS.supports("view-timeline-inset: 1px 0px") &&
      CSS.supports("animation-range: exit 0% exit 1px");

    let metrics: {
      offsetTop: number;
      travel: number;
      endScale: number;
    } | null = null;
    let covered = false;

    const publishCover = (next: boolean) => {
      if (next === covered) return;
      covered = next;
      setCover(next ? 1 : 0);
    };

    const reset = () => {
      metrics = null;
      delete host.dataset.timeline;
      host.style.removeProperty("--pin-top");
      host.style.removeProperty("--travel");
      host.style.removeProperty("--end-scale");
      inner.style.width = "";
      inner.style.marginLeft = "";
      inner.style.transform = "";
      inner.style.removeProperty("--smooth-radius-scale");
      inner.style.removeProperty("--control-scale");
      publishCover(false);
    };

    const onScroll = () => {
      if (!metrics) return;
      const { offsetTop, travel, endScale } = metrics;
      const rect = host.getBoundingClientRect();
      const sr = document.querySelector("[data-case-study-sidebar]")?.getBoundingClientRect();
      const progress = clamp01((offsetTop - rect.top) / travel);
      const scale = 1 - (1 - endScale) * progress;

      if (!nativeTimeline) inner.style.transform = `scale(${scale})`;
      // Keep the player's corner buttons at least 24px on the large player.
      inner.style.setProperty("--control-scale", String(Math.max(1, 0.75 / scale)));

      const wide = (1 - progress) * travel * aspect > 8;
      publishCover(!!sr && wide && rect.bottom > sr.top && rect.top < sr.bottom + 160);
    };

    const measure = () => {
      const hostRect = host.getBoundingClientRect();
      const columnWidth = hostRect.width;
      const header = document.querySelector("header");
      const headerH = header?.getBoundingClientRect().height ?? 34;
      const offsetTop = headerH + TOP_GAP;
      const viewport = window.visualViewport;
      const viewportHeight = Math.min(window.innerHeight, viewport?.height ?? Infinity);
      const viewportLeft = viewport?.offsetLeft ?? 0;
      const viewportWidth = Math.min(
        document.documentElement.clientWidth,
        viewport?.width ?? Infinity,
      );
      let left = viewportLeft;
      let right = viewportLeft + viewportWidth;

      // A full-window width can overflow the case study's capped container.
      // Respect every ancestor that clips horizontal overflow, including Safari.
      for (let ancestor = host.parentElement; ancestor; ancestor = ancestor.parentElement) {
        if (/^(hidden|clip|auto|scroll)$/.test(getComputedStyle(ancestor).overflowX)) {
          const rect = ancestor.getBoundingClientRect();
          const contentLeft = rect.left + ancestor.clientLeft;
          left = Math.max(left, contentLeft);
          right = Math.min(right, contentLeft + ancestor.clientWidth);
        }
      }
      const center = hostRect.left + columnWidth / 2;
      const maxWidth = 2 * Math.min(center - left - SIDE_GAP, right - center - SIDE_GAP);
      const maxHeight = viewportHeight - offsetTop - BOTTOM_GAP;
      const bleedWidth = Math.min(maxWidth, maxHeight * aspect);

      if (
        reduceMotion.matches ||
        window.innerWidth < MIN_VIEWPORT ||
        bleedWidth <= columnWidth
      ) {
        reset();
        return;
      }

      const travel = (bleedWidth - columnWidth) / aspect;
      const endScale = columnWidth / bleedWidth;
      metrics = { offsetTop, travel, endScale };
      inner.style.width = `${bleedWidth}px`;
      inner.style.marginLeft = `${(columnWidth - bleedWidth) / 2}px`;
      // Build the curve once at full size so it lands at the normal column
      // radius when the player finishes scaling down.
      inner.style.setProperty("--smooth-radius-scale", String(1 / endScale));
      if (nativeTimeline) {
        host.style.setProperty("--pin-top", `${offsetTop}px`);
        host.style.setProperty("--travel", `${travel}px`);
        host.style.setProperty("--end-scale", String(endScale));
        host.dataset.timeline = "native";
      }
      onScroll();
    };

    measure();
    reduceMotion.addEventListener("change", measure);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure);
    window.visualViewport?.addEventListener("resize", measure);

    return () => {
      reduceMotion.removeEventListener("change", measure);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
      window.visualViewport?.removeEventListener("resize", measure);
      reset();
    };
  }, [aspect, setCover]);

  return (
    <div ref={hostRef} className={styles.track}>
      <div ref={innerRef} className={styles.media}>{children}</div>
    </div>
  );
}
