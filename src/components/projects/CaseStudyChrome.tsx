"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { useScrollShrinkCover } from "@/components/projects/ScrollShrinkCover";
import { homeReturnPath, markHomeReturn } from "@/components/HomeScrollMemory";

/**
 * A quiet bar with the project's name, led by a back chevron on the
 * left that returns to the grid it was opened from. Escape does too.
 */
export function CaseStudyHeader({ title }: { title: string }) {
  const router = useRouter();
  // Where Back leads: the grid page this project was opened from.
  const [backHref, setBackHref] = useState("/");
  useEffect(() => setBackHref(homeReturnPath()), []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (document.fullscreenElement) return;
      router.push(markHomeReturn(), { scroll: false });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  return (
    <header
      className="sticky top-0 z-50 w-full bg-[rgba(250,250,250,0.95)]"
      // Its own layer in the page transition, so the hero morph slides in under it (see globals.css).
      style={{ viewTransitionName: "case-header" }}
    >
      <div className="flex items-center px-3 py-2 min-[1200px]:px-5">
        {/* The arrow and the title are one link, stretched to the bar's full
            height (-my-2 py-2), so the touch target is the whole left side. */}
        <Link
          href={backHref}
          scroll={false}
          // Back to the grid the project was opened from, at the same spot (see HomeScrollMemory).
          onClick={markHomeReturn}
          aria-label={`Back, ${title}`}
          className="close-project-link -my-2 -ml-1 flex min-w-0 items-center gap-1.5 py-2 pr-2"
        >
          <span className="flex h-[18px] w-[18px] shrink-0 items-center justify-center">
            <svg width="8" height="13" viewBox="0 0 8 13" fill="none" aria-hidden>
              <path d="M6.5 1.5L1.5 6.5l5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <span className="min-w-0 truncate text-[14px] leading-[18.2px] tracking-[0.14px] text-foreground">
            {title}
          </span>
        </Link>
      </div>
    </header>
  );
}

export const bumbleSections = [
  { id: "overview", label: "Overview" },
  { id: "challenge", label: "Challenge" },
  { id: "solution", label: "Solution" },
  { id: "research", label: "Research" },
  { id: "explorations", label: "Explorations" },
  { id: "next-steps", label: "Next Steps" },
] as const;

export const tomSections = [
  { id: "overview", label: "Overview" },
  { id: "solution", label: "Solution" },
  { id: "research", label: "Research" },
  { id: "explorations", label: "Explorations" },
  { id: "next-steps", label: "Next Steps" },
] as const;

export const jamesJeanSections = [
  { id: "overview", label: "Overview" },
  { id: "journey", label: "Journey" },
  { id: "plan", label: "Spatial Plan" },
  { id: "process", label: "Process" },
  { id: "reflection", label: "Reflection" },
] as const;

export const dasherSections = [
  { id: "overview", label: "Overview" },
  { id: "challenge", label: "Challenge" },
  { id: "solution", label: "Solution" },
  { id: "system", label: "System" },
  { id: "motion", label: "Motion" },
  { id: "future", label: "Future" },
  { id: "outcome", label: "Outcome" },
] as const;

export const cmuOutLoudSections = [
  { id: "overview", label: "Overview" },
  { id: "context", label: "Context" },
  { id: "research", label: "Research" },
  { id: "explorations", label: "Explorations" },
  { id: "design", label: "Design" },
  { id: "branding", label: "Branding" },
  { id: "build", label: "Build" },
  { id: "finals", label: "Finals" },
] as const;

export const turningTowardSections = [
  { id: "overview", label: "Overview" },
  { id: "context", label: "Context" },
  { id: "research", label: "Research" },
  { id: "solution", label: "Concept" },
  { id: "process", label: "Process" },
] as const;

export function CaseStudySidebar({
  sections = bumbleSections,
  fadeUnderMedia = false,
}: {
  sections?: readonly { id: string; label: string }[];
  fadeUnderMedia?: boolean;
}) {
  const navRef = useRef<HTMLElement>(null);
  const [active, setActive] = useState(sections[0]?.id ?? "");
  const mediaCover = useScrollShrinkCover();
  const hidden = fadeUnderMedia && mediaCover > 0;

  useLayoutEffect(() => {
    const nav = navRef.current;
    const pin = nav?.parentElement;
    const aside = pin?.closest("aside");
    if (!nav || !pin || !aside) return;

    // Change positioning only at the article boundaries. While reading, the
    // sidebar is viewport-fixed: no sticky offsets or scroll-driven transforms.
    const update = () => {
      const bounds = aside.getBoundingClientRect();
      const mode = bounds.top > 52
        ? "before"
        : bounds.bottom - 40 <= 52 + pin.offsetHeight
          ? "after"
          : "pinned";
      if (pin.dataset.position !== mode) pin.dataset.position = mode;
      const left = `${bounds.left}px`;
      if (pin.style.getPropertyValue("--sidebar-left") !== left) {
        pin.style.setProperty("--sidebar-left", left);
      }
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(aside);
    observer.observe(nav);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      delete pin.dataset.position;
      pin.style.removeProperty("--sidebar-left");
    };
  }, []);

  useEffect(() => {
    const elements = sections
      .map((s) => document.getElementById(s.id))
      .filter((el): el is HTMLElement => !!el);

    if (!elements.length) return;

    // Scroll-position spy: last section whose top has crossed a line just
    // below the sticky header. IntersectionObserver fails on very tall
    // sections (e.g. Explorations) because ratio stays tiny and exit-only
    // callbacks can leave the previous item stuck active.
    const update = () => {
      const header = document.querySelector("header");
      const headerH = header?.getBoundingClientRect().height ?? 34;
      const marker = headerH + 48;
      let current = elements[0].id;

      for (const el of elements) {
        if (el.getBoundingClientRect().top <= marker) {
          current = el.id;
        }
      }

      setActive(current);
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [sections]);

  const onJump = (id: string) => (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (!el) return;
    setActive(id);
    const header = document.querySelector("header");
    const headerH = header?.getBoundingClientRect().height ?? 34;
    // Tuck the section divider just under the sticky nav so it isn’t visible
    const overlap = 2;
    const top = window.scrollY + el.getBoundingClientRect().top - headerH + overlap;
    window.scrollTo({ top, behavior: "smooth" });
    history.replaceState(null, "", `#${id}`);
  };

  return (
    <nav
      ref={navRef}
      aria-label="Case study sections"
      data-case-study-sidebar={fadeUnderMedia ? "" : undefined}
      aria-hidden={hidden || undefined}
      className={[
        "flex w-[105px] flex-col gap-[3px] transition-opacity duration-500 ease-out",
        hidden ? "pointer-events-none opacity-0" : "opacity-100",
      ].join(" ")}
    >
      {sections.map((section) => {
        const isActive = active === section.id;
        return (
          <a
            key={section.id}
            href={`#${section.id}`}
            onClick={onJump(section.id)}
            className={[
              "case-study-toc-link block py-0.5 text-[14px] leading-[18.2px] tracking-[0.14px] transition-colors",
              isActive ? "is-active" : "",
            ].join(" ")}
          >
            {section.label}
          </a>
        );
      })}
    </nav>
  );
}
