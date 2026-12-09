"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BioLink } from "@/components/BioLink";
import { PittsburghClock } from "@/components/PittsburghClock";
import { Signature } from "@/components/Signature";
import { site } from "@/lib/site";

/**
 * The sidebar version's links, shown in this header below the desktop
 * breakpoint (where the sidebar is hidden). Product and Experience are the
 * Projects filters, so the phone menu nests them under Projects.
 */
const navItems = [
  { label: "Projects", href: "/" },
  { label: "Product", href: "/product", nested: true },
  { label: "Experience", href: "/experience", nested: true },
  { label: "Photography", href: "/photography" },
  { label: "Playground", href: "/playground" },
] as const;

function activeFromPath(pathname: string) {
  return navItems.find((item) => (item.href === "/" ? pathname === "/" : pathname.startsWith(item.href)))?.label ?? "";
}

function NavDoodle() {
  return (
    <span className="nav-doodle" aria-hidden>
      <svg viewBox="0 0 29 23" fill="none">
        <path
          d="M 8.351 4.465 C 1.722 8.67 -3.233 19.057 2.558 20.436 C 16.65 23.792 29.544 11.382 26.569 3.933 C 24.189 -2.027 9.363 0.087 2.248 1.889 L 1.819 1.889"
          transform="translate(1 1)"
          pathLength={1}
        />
      </svg>
    </span>
  );
}

function DesktopNav({ active }: { active: string }) {
  return (
    <div
      className="grid w-full items-center gap-x-5 px-5 py-[9px]"
      style={{ gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)" }}
    >
      <div />
      {/* The filters (Product, Experience) stay out of the tablet nav; the phone menu nests them. */}
      <nav className="flex items-center gap-3">
        {navItems.filter((item) => !("nested" in item)).map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="nav-link"
            data-active={item.label === active}
          >
            {item.label}
            <NavDoodle />
          </Link>
        ))}
      </nav>
    </div>
  );
}

function MobileBar({
  active,
  menuOpen,
  setMenuOpen,
}: {
  active: string;
  menuOpen: boolean;
  setMenuOpen: (value: boolean | ((v: boolean) => boolean)) => void;
}) {
  useEffect(() => {
    if (!menuOpen) return;
    const mobile = window.matchMedia("(max-width: 669px)");
    let unlock: (() => void) | undefined;
    const syncLock = () => {
      if (!mobile.matches) {
        unlock?.();
        unlock = undefined;
        return;
      }
      if (unlock) return;
      const body = document.body;
      const root = document.documentElement;
      const scrollY = window.scrollY;
      const previous = {
        position: body.style.position,
        top: body.style.top,
        width: body.style.width,
        overflow: body.style.overflow,
      };
      const rootOverflow = root.style.overflow;
      // A fixed body also locks touch scrolling in mobile Safari.
      Object.assign(body.style, { position: "fixed", top: `-${scrollY}px`, width: "100%", overflow: "hidden" });
      root.style.overflow = "hidden";
      unlock = () => {
        Object.assign(body.style, previous);
        root.style.overflow = rootOverflow;
        window.scrollTo({ top: scrollY, behavior: "instant" });
      };
    };
    syncLock();
    mobile.addEventListener("change", syncLock);
    return () => {
      mobile.removeEventListener("change", syncLock);
      unlock?.();
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen, setMenuOpen]);

  // 670px: narrower than that, the tablet bio would run past 5 + 3 lines, so
  // phones get the Menu instead.
  return (
    <div className="sticky top-0 z-50 min-h-[46px] min-[670px]:hidden">
      <div
        className={[
          "z-20 flex items-center justify-between px-3 py-3",
          menuOpen ? "fixed inset-x-0 top-0 bg-white" : "relative bg-white/70 backdrop-blur-[3px]",
        ].join(" ")}
      >
        <Link
          href="/"
          className="relative inline-block overflow-visible text-[14px] leading-[18.2px] tracking-[0.14px]"
          onClick={() => setMenuOpen(false)}
        >
          {site.name}
          <span className="pointer-events-none absolute left-[30px] top-[-32px] z-10 block h-[101px] w-[101px] overflow-visible">
            <Signature />
          </span>
        </Link>
        <button
          type="button"
          className="nav-link rounded-full px-1.5 py-0.5 active:bg-black/5"
          onClick={() => setMenuOpen((v) => !v)}
          aria-expanded={menuOpen}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
        >
          {menuOpen ? (
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
              <path d="m4 4 10 10M14 4 4 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          ) : "Menu"}
        </button>
      </div>

      <div
        className={[
          "mobile-menu-panel fixed inset-0 z-10 flex flex-col overflow-y-auto overscroll-contain bg-white px-3 pt-14 pb-[60px]",
          menuOpen
            ? "pointer-events-auto translate-y-0 opacity-100"
            : "pointer-events-none -translate-y-3 opacity-0",
        ].join(" ")}
        aria-hidden={!menuOpen}
      >
        <div className="mt-auto flex flex-col gap-6">
          <nav className="flex flex-col gap-3">
            {navItems.map((item, index) => {
              if ("nested" in item) return null;
              const link = (entry: (typeof navItems)[number]) => (
                <Link
                  key={entry.href}
                  href={entry.href}
                  className="nav-link w-fit"
                  data-active={entry.label === active}
                  onClick={() => setMenuOpen(false)}
                  tabIndex={menuOpen ? 0 : -1}
                >
                  {entry.label}
                </Link>
              );
              // The filters nested under this item, behind one continuous line.
              const nested: (typeof navItems)[number][] = [];
              for (const next of navItems.slice(index + 1)) {
                if (!("nested" in next)) break;
                nested.push(next);
              }
              if (nested.length === 0) return link(item);
              return (
                <div key={item.href} className="flex flex-col gap-3">
                  {link(item)}
                  <div className="flex flex-col gap-3 border-l border-black/10 pl-3">
                    {nested.map(link)}
                  </div>
                </div>
              );
            })}
          </nav>

          <div className="flex w-full max-w-[350px] flex-col gap-6">
            <div className="h-px bg-black/10" />
            <div className="flex flex-col gap-3 text-[14px] leading-[18.2px] tracking-[0.14px] text-foreground">
              <p className="text-[#7e7e7e]">About</p>
              <p>
                I design meaningful human experiences that integrate digital and
                physical systems. At the moment, I&rsquo;m dilly-dallying through different ways of making, eating my way around the world, and figuring things out as I go.
              </p>
              <p>
                Currently, I&apos;m studying{" "}
                <a
                  className="plain-link"
                  href={site.links.design}
                  target="_blank"
                  rel="noreferrer"
                  tabIndex={menuOpen ? 0 : -1}
                >
                  Design
                </a>
                ,{" "}
                <a
                  className="plain-link"
                  href={site.links.hci}
                  target="_blank"
                  rel="noreferrer"
                  tabIndex={menuOpen ? 0 : -1}
                >
                  HCI
                </a>
                ,{" "}
                <a
                  className="plain-link"
                  href={site.links.physicalComputing}
                  target="_blank"
                  rel="noreferrer"
                  tabIndex={menuOpen ? 0 : -1}
                >
                  Physical Computing
                </a>{" "}
                @{" "}
                <a
                  className="plain-link"
                  href={site.links.cmu}
                  target="_blank"
                  rel="noreferrer"
                  tabIndex={menuOpen ? 0 : -1}
                >
                  Carnegie Mellon
                </a>
                . Previously, designing @{" "}
                <a
                  className="plain-link"
                  href={site.links.doordash}
                  target="_blank"
                  rel="noreferrer"
                  tabIndex={menuOpen ? 0 : -1}
                >
                  DoorDash
                </a>
                .
              </p>
            </div>
            <div className="h-px bg-black/10" />
            <div className="flex flex-col gap-1 text-[14px] leading-[18.2px] tracking-[0.14px]">
              <p className="text-[#7e7e7e]">Contact</p>
              <a
                className="footer-link"
                href={`mailto:${site.email}`}
                tabIndex={menuOpen ? 0 : -1}
              >
                {site.email}
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * The bio beside the name. (The live site collapses it on its About page with
 * a measured height animation; the sidebar version has no About page, and
 * that measurement read 0 when the header first rendered hidden at desktop
 * width, so this is plain.)
 */
export function HeaderBio() {
  return (
    <div className="min-w-0">
      <div className="flex w-full max-w-[453px] flex-col gap-3 text-[14px] leading-[18.2px] tracking-[0.14px] text-foreground">
        <p>
          I design meaningful human experiences that integrate digital and
          physical systems. At the moment, I&rsquo;m dilly-dallying through different ways of making, eating my way around the world, and figuring things out as I go.
        </p>
        <p>
          {/* Same links as the sidebar bio, each kept on one line with the
              punctuation after it. */}
          Currently, I&apos;m studying{" "}
          <span className="whitespace-nowrap">
            <BioLink href={site.links.design} scribble="circle">Design</BioLink>,
          </span>{" "}
          <span className="whitespace-nowrap">
            <BioLink href={site.links.hci} scribble="circle">HCI</BioLink>,
          </span>{" "}
          <BioLink href={site.links.physicalComputing} scribble="circle">Physical Computing</BioLink>{" "}
          @{" "}
          <span className="whitespace-nowrap">
            <BioLink href={site.links.cmu}>Carnegie Mellon</BioLink>.
          </span>{" "}
          Previously, designing @{" "}
          <span className="whitespace-nowrap">
            <BioLink href={site.links.doordash} scribble="short">DoorDash</BioLink>.
          </span>
        </p>
      </div>
    </div>
  );
}

/**
 * The live site's header (name and bio, then the nav; on phones a Menu that
 * opens a full-screen panel), used by the sidebar version below 1000px, where
 * the sidebar is hidden.
 */
export function SiteHeader() {
  const pathname = usePathname();
  const active = activeFromPath(pathname);
  const [menuOpen, setMenuOpen] = useState(false);

  const [pinned, setPinned] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLDivElement>(null);
  const [navHeight, setNavHeight] = useState(42);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        // Measured here, not once at load: the header is hidden at desktop
        // widths, where it would measure 0.
        const height = navRef.current?.getBoundingClientRect().height;
        if (height) setNavHeight(height);
        setPinned(!entry.isIntersecting);
      },
      { threshold: 0, rootMargin: "0px" },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div className="hidden min-[670px]:block min-[1000px]:hidden">
        <div
          className="grid items-start gap-x-5 gap-y-2.5 px-5 pt-3"
          style={{ gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)" }}
        >
          <div className="relative overflow-visible pt-[3px]">
            <Link
              href="/"
              className="relative inline-block overflow-visible text-[14px] leading-[18.2px] tracking-[0.14px] text-foreground"
            >
              {site.name}
              <span className="pointer-events-none absolute left-[30px] top-[-32px] z-10 block h-[101px] w-[101px] overflow-visible">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/media/signature.png"
                  alt=""
                  width={101}
                  height={101}
                  className="block h-[101px] w-[101px] max-w-none object-cover"
                  draggable={false}
                />
              </span>
            </Link>
          </div>

          <div
            className="grid items-start gap-x-5 pt-[3px]"
            style={{ gridTemplateColumns: "minmax(0,1fr) auto" }}
          >
            <HeaderBio />
            <div className="hidden justify-self-end min-[1200px]:block">
              <PittsburghClock />
            </div>
          </div>

          <div className="col-span-2 h-px bg-foreground/10" aria-hidden />
        </div>
      </div>

      <div ref={sentinelRef} className="hidden h-0 min-[670px]:block min-[1000px]:hidden" aria-hidden />

      {pinned ? (
        <div
          className="hidden min-[670px]:block min-[1000px]:hidden"
          style={{ height: navHeight }}
          aria-hidden
        />
      ) : null}

      <div
        ref={navRef}
        className={[
          "z-50 hidden min-[670px]:block min-[1000px]:hidden",
          pinned
            ? "fixed inset-x-0 top-0 bg-white/70 backdrop-blur-[3px]"
            : "relative bg-transparent",
        ].join(" ")}
      >
        <DesktopNav active={active} />
      </div>

      <MobileBar
        active={active}
        menuOpen={menuOpen}
        setMenuOpen={setMenuOpen}
      />
    </>
  );
}
