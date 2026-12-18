"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { BioLink as ExternalLink } from "@/components/BioLink";
import { Signature } from "@/components/Signature";
import { PittsburghClock } from "@/components/PittsburghClock";
import { SiteFooter } from "@/components/SiteFooter";
import { HeaderBio, SiteHeader } from "@/components/SiteHeader";
import { projects, site, type ProjectCategory } from "@/lib/site";

const DEFAULT_SIDEBAR_WIDTH = 340;

export type ProjectFilter = "all" | ProjectCategory;
type Section = "projects" | "photography" | "playground";

/** Each filter is its own route, so /product and /experience keep working as links. "Projects" itself shows all of them. */
const filters: { id: ProjectFilter; label: string; href: string }[] = [
  { id: "product", label: "Product", href: "/product" },
  { id: "experience", label: "Experience", href: "/experience" },
];

const socialLinks = [
  { label: "Resume", href: site.resume },
  { label: "LinkedIn", href: site.linkedin },
  { label: "Medium", href: site.medium },
  { label: "X", href: site.x },
] as const;

export function filterFromPath(pathname: string): ProjectFilter | null {
  if (pathname === "/") return "all";
  if (pathname === "/product") return "product";
  if (pathname === "/experience") return "experience";
  return null;
}

/**
 * Tells the stylesheet how to animate a change of the grid's filter (see
 * globals.css): "filter" slides cards into their new order; "filter-swap"
 * crossfades, for Product and Experience, which share no projects.
 */
function markFilterSwitch(from: string, to: string) {
  const a = filterFromPath(from);
  const b = filterFromPath(to);
  const swap = a !== null && b !== null && a !== "all" && b !== "all" && a !== b;
  document.documentElement.dataset.morph = swap ? "filter-swap" : "filter";
}

/**
 * Safari snapshots a playing <video> poorly (it can drop out instead of
 * fading or sliding with its card). Lay a still of each visible video's
 * current frame over it for the outgoing snapshot; returns a function that
 * takes the stills away again, before the new grid is captured live.
 */
function freezeVideos(): () => void {
  const stills: HTMLCanvasElement[] = [];
  for (const video of document.querySelectorAll<HTMLVideoElement>(".filter-card video")) {
    const box = video.getBoundingClientRect();
    const parent = video.parentElement;
    if (!parent || box.height === 0 || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) continue;
    const still = document.createElement("canvas");
    still.width = video.videoWidth;
    still.height = video.videoHeight;
    try {
      still.getContext("2d")?.drawImage(video, 0, 0);
    } catch {
      continue;
    }
    const top = box.top - parent.getBoundingClientRect().top;
    still.setAttribute("aria-hidden", "true");
    still.style.cssText = `position:absolute;left:0;top:${top}px;width:${box.width}px;height:${box.height}px;pointer-events:none`;
    if (getComputedStyle(parent).position === "static") parent.style.position = "relative";
    parent.appendChild(still);
    stills.push(still);
  }
  return () => stills.forEach((still) => still.remove());
}

/**
 * Switching between All, Product and Experience keeps the same grid mounted
 * (see HomeGridSlot), so nothing on the React side starts a view transition.
 * Start one here around the navigation, and let it capture the new grid once
 * the new path has rendered.
 */
function useFilterSwitch(pathname: string) {
  const router = useRouter();
  const rendered = useRef<(() => void) | null>(null);

  useLayoutEffect(() => {
    const done = rendered.current;
    rendered.current = null;
    if (!done) return;
    // Cards that just joined are new <img>s. Safari captures the new grid
    // before they decode and would fade in empty boxes, so wait for them
    // (briefly; the old frame stays on screen meanwhile).
    const images = [...document.querySelectorAll<HTMLImageElement>(".filter-card img")];
    const decoded = Promise.all(images.map((img) => img.decode().catch(() => {})));
    const cap = new Promise((resolve) => window.setTimeout(resolve, 400));
    void Promise.race([decoded, cap]).then(done);
  }, [pathname]);

  return (href: string, scroll: boolean) => (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    // Animate only between project filters. Section navigation must not
    // capture outgoing cards and run the filter's slide-out animation.
    if (!filterFromPath(pathname) || !filterFromPath(href)) {
      if (document.documentElement.dataset.morph?.startsWith("filter")) {
        delete document.documentElement.dataset.morph;
      }
      return;
    }
    if (href === pathname || !document.startViewTransition) return;
    markFilterSwitch(pathname, href);
    event.preventDefault();
    const thaw = freezeVideos();
    document.startViewTransition(
      () =>
        new Promise<void>((resolve) => {
          thaw();
          const done = () => {
            window.clearTimeout(fallback);
            resolve();
          };
          const fallback = window.setTimeout(done, 1500);
          rendered.current = done;
          router.push(href, { scroll });
        }),
    );
  };
}

function sectionFromPath(pathname: string): Section {
  if (pathname.startsWith("/photography")) return "photography";
  if (pathname.startsWith("/playground")) return "playground";
  return "projects";
}

const countFor = (filter: ProjectFilter) =>
  filter === "all"
    ? projects.length
    : projects.filter((project) => project.category === filter).length;

/**
 * Small blue icon that sits after a nav item while it's the current page
 * (see .nav-trail in globals.css). Original drawings in a 24 x 20 box.
 */
function NavIcon({ name }: { name: "clip" | "camera" | "spiral" }) {
  // The paper clip is the favicon itself, used as a mask and filled with the
  // link's color, so it matches the favicon exactly (see .nav-trail-clip).
  if (name === "clip") return <span className="nav-trail nav-trail-clip" aria-hidden />;
  return (
    <svg
      className={name === "spiral" ? "nav-trail nav-trail-spiral" : "nav-trail"}
      viewBox={name === "spiral" ? "0 0 13.9 11.5" : "0 0 24 20"}
      fill="currentColor"
      aria-hidden
    >
      {name === "spiral" ? (
        // One curl: two half circles, then the tail sweeps over the top and
        // round to 3 o'clock, nearly a circle. Drawn in pixels, a touch taller than
        // the word's capitals.
        <path
          d="M4.75 6.75a2 2 0 0 1 4 0a4 4 0 0 1-8 0a6 6 0 0 1 6-6a6.4 6 0 0 1 6.4 6"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          fill="none"
        />
      ) : (
        <path
          fillRule="evenodd"
          d="M3 5h3.2l1.6-2.2A1.5 1.5 0 0 1 9 2h6a1.5 1.5 0 0 1 1.2.8L17.8 5H21a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM12 6.6a4.9 4.9 0 1 0 0 9.8a4.9 4.9 0 1 0 0-9.8ZM12 8.3a3.2 3.2 0 1 0 0 6.4a3.2 3.2 0 1 0 0-6.4Z"
        />
      )}
    </svg>
  );
}

/**
 * Snapshot of Yutong in a polaroid frame. It slides up into the sidebar's
 * empty space while Photography is open and drops away on other pages (see
 * .polaroid in globals.css). Wide screens only.
 */
function Polaroid({ show }: { show: boolean }) {
  return (
    <figure className="polaroid" data-show={show} aria-hidden={!show}>
      <div className="polaroid-photo">
        {/* A ready-sized 600px copy, served as is: small enough not to need
            the image optimizer, and always there the moment it slides in. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/media/about/polaroid-mirror.jpg"
          alt="Yutong Zhen taking a mirror selfie with a camera"
          width={600}
          height={400}
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover"
        />
      </div>
    </figure>
  );
}

/** Name with the handwritten signature, as in the original header. */
function NameMark() {
  return (
    <Link
      href="/"
      className="relative inline-block overflow-visible text-[14px] leading-[18.2px] tracking-[0.14px] text-foreground"
    >
      {site.name}
      <span className="pointer-events-none absolute left-[30px] top-[-32px] z-10 block h-[101px] w-[101px] overflow-visible">
        <Signature />
      </span>
    </Link>
  );
}

/**
 * Persistent left sidebar (intro, navigation with the project filter, contact)
 * shared by the home, Product, Experience, Photography and Playground pages. The
 * page's own content goes in the column on the right.
 */
export function SidebarShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const section = sectionFromPath(pathname);
  const filter = filterFromPath(pathname);
  const switchFilter = useFilterSwitch(pathname);
  // 340: wide enough that the studying line breaks into three whole phrases
  // ("…HCI," / "Physical Computing @ Carnegie Mellon University." / "Previously…").
  const [sidebarWidth, setSidebarWidth] = useState(DEFAULT_SIDEBAR_WIDTH);
  const [collapsed, setCollapsed] = useState(false);
  const divider = useRef<HTMLDivElement>(null);
  const expandButton = useRef<HTMLButtonElement>(null);
  const moveFocus = useRef(false);
  const toggleSidebar = () => {
    moveFocus.current = true;
    setCollapsed((value) => !value);
  };
  useLayoutEffect(() => {
    if (!moveFocus.current) return;
    (collapsed ? expandButton : divider).current?.focus({ preventScroll: true });
    moveFocus.current = false;
  }, [collapsed]);
  const [resizing, setResizing] = useState(false);
  const drag = useRef<{ x: number; width: number; moved: boolean } | null>(null);
  const resizeSidebar = (width: number) => setSidebarWidth(Math.min(440, Math.max(180, Math.round(width))));

  return (
    <>
      {/* Below 1000px the sidebar is hidden and the live site's header and footer take its place. */}
      <SiteHeader />
      <div
        className="sidebar-layout px-3 min-[1000px]:grid min-[1000px]:px-5"
        style={{ "--sidebar-width": `${sidebarWidth}px` } as CSSProperties}
        data-compact={collapsed || sidebarWidth < 300}
        data-narrow={sidebarWidth < 260}
        data-collapsed={collapsed}
        data-resizing={resizing}
      >
        <div className="collapsed-intro">
          <div><NameMark /></div>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-5">
            <HeaderBio />
            <div className="hidden whitespace-nowrap min-[1200px]:block">
              <PittsburghClock />
            </div>
          </div>
        </div>
        <header className="collapsed-topbar">
          <div aria-hidden="true" />
          <nav aria-label="Primary" className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <div className="flex items-center gap-2 whitespace-nowrap">
              <Link href="/" className={filter === "product" || filter === "experience" ? "nav-link !text-[#7e7e7e]" : "nav-link"} data-active={pathname === "/"} aria-current={pathname === "/" ? "page" : undefined} onClick={switchFilter("/", true)}>Projects</Link>
              <div className="topbar-project-filters flex items-center gap-1.5 text-[14px] text-[#7e7e7e]" role="group" aria-label="Project categories">
                <span aria-hidden="true">[</span>
                {filters.map((item, index) => (
                  <span key={item.id} className="flex items-center gap-1.5">
                    {index > 0 ? <span aria-hidden="true" className="text-black/20">|</span> : null}
                    <Link href={item.href} aria-current={filter === item.id ? "page" : undefined} onClick={switchFilter(item.href, false)}>{item.label}</Link>
                  </span>
                ))}
                <span aria-hidden="true">]</span>
              </div>
            </div>
            {[{ label: "Photos", href: "/photography" }, { label: "Playground", href: "/playground" }].map((item) => (
              <Link key={item.href} href={item.href} className="nav-link" data-active={pathname === item.href} aria-current={pathname === item.href ? "page" : undefined} onClick={switchFilter(item.href, true)}>{item.label}</Link>
            ))}
          </nav>
          <button
            ref={expandButton}
            type="button"
            className="topbar-separator"
            onClick={toggleSidebar}
            aria-label="Expand sidebar"
            aria-expanded={false}
            aria-controls="site-sidebar"
            title="Click to restore sidebar"
          />
        </header>
        <aside id="site-sidebar" className="sidebar-aside hidden flex-col gap-10 pt-3 pb-12 min-[1000px]:flex min-[1000px]:sticky min-[1000px]:top-0 min-[1000px]:h-screen min-[1000px]:justify-between min-[1000px]:overflow-y-auto min-[1000px]:pb-5 min-[1000px]:-mx-3 min-[1000px]:px-3">
          <div className="flex flex-col gap-10">
            {/* Name on the left, the current city and time on the right of the same row. */}
            <div className="flex items-start justify-between gap-3 whitespace-nowrap pt-[3px]">
              <NameMark />
              {sidebarWidth >= 220 ? (
                <div className="whitespace-nowrap">
                  <PittsburghClock showLocation={sidebarWidth >= 300} />
                </div>
              ) : null}
            </div>

            <div className="flex flex-col gap-3 pt-[60px] min-[1000px]:pt-10">
              <p>
                I design meaningful human experiences that integrate digital and
                physical systems. At the moment, I&rsquo;m dilly-dallying through different ways of making and eating my way around the world.
              </p>
              <p>
                {/* Each link stays on one line with the punctuation after it, so a
                    comma or period never starts a line. */}
                Currently, I&rsquo;m studying{" "}
                <span className="whitespace-nowrap">
                  <ExternalLink href={site.links.design} scribble="circle">Design</ExternalLink>,
                </span>{" "}
                <span className="whitespace-nowrap">
                  <ExternalLink href={site.links.hci} scribble="circle">HCI</ExternalLink>,
                </span>{" "}
                and{" "}
                <ExternalLink href={site.links.physicalComputing} scribble="circle">Physical Computing</ExternalLink>{" "}
                @{" "}
                <span className="whitespace-nowrap">
                  <ExternalLink href={site.links.cmu} scribble="loop">Carnegie Mellon University</ExternalLink>.
                </span>{" "}
                Previously, I was designing for Dashers @{" "}
                <span className="whitespace-nowrap">
                  <ExternalLink href={site.links.doordash} scribble="short">DoorDash</ExternalLink>.
                </span>
              </p>
            </div>

            <nav aria-label="Primary" className="flex flex-col gap-1">
              <Link
                href="/"
                onClick={switchFilter("/", true)}
                className="nav-link w-fit"
                // Blue only while showing every project; a selected filter takes the highlight.
                data-active={section === "projects" && (filter === "all" || filter === null)}
                // On Product or Experience the paper clip stays, in black (see globals.css).
                data-within={section === "projects"}
              >
                Projects
                <NavIcon name="clip" />
              </Link>
              <div className="flex flex-col gap-1 border-l border-black/10 pl-3">
                {filters.map((item) => {
                  const selected = filter === item.id;
                  return (
                    <Link
                      key={item.id}
                      href={item.href}
                      scroll={false}
                      onClick={switchFilter(item.href, false)}
                      aria-current={selected ? "page" : undefined}
                      className={[
                        "flex w-fit items-start gap-1 transition-colors hover:text-[var(--nav-active)]",
                        selected ? "!text-[var(--nav-active)]" : "!text-foreground hover:!text-[var(--nav-active)]",
                      ].join(" ")}
                    >
                      {item.label}
                      <sup className="pt-[2px] text-[10px] leading-[10px] tabular-nums">
                        {countFor(item.id)}
                      </sup>
                    </Link>
                  );
                })}
              </div>
              <Link
                href="/photography"
                className="nav-link w-fit"
                data-active={section === "photography"}
                aria-current={section === "photography" ? "page" : undefined}
              >
                Photos
                <NavIcon name="camera" />
              </Link>
              <Link
                href="/playground"
                className="nav-link w-fit"
                data-active={section === "playground"}
                aria-current={section === "playground" ? "page" : undefined}
              >
                Playground
                <NavIcon name="spiral" />
              </Link>
            </nav>
          </div>

          <div className="relative flex flex-col gap-3">
            <Polaroid show={section === "photography"} />
            <div className="h-px bg-black/10" />
            <a className="footer-link w-fit" href={`mailto:${site.email}`}>
              {site.email}
            </a>
            <div className="flex flex-wrap gap-x-3 gap-y-1">
              {socialLinks.map((link) => (
                <a
                  key={link.label}
                  className="footer-link"
                  href={link.href}
                  target="_blank"
                  rel="noreferrer"
                >
                  {link.label}
                </a>
              ))}
            </div>
          </div>
        </aside>

        <div
          ref={divider}
          className="sidebar-resizer"
          role="separator"
          tabIndex={0}
          aria-label="Resize sidebar"
          aria-controls="site-sidebar"
          aria-orientation="vertical"
          aria-valuemin={180}
          aria-valuemax={440}
          aria-valuenow={sidebarWidth}
          aria-valuetext={`${sidebarWidth} pixels`}
          title="Drag to resize · Click to collapse"
          onPointerDown={(event) => {
            if (event.button !== 0) return;
            event.preventDefault();
            event.currentTarget.focus();
            event.currentTarget.setPointerCapture(event.pointerId);
            drag.current = { x: event.clientX, width: sidebarWidth, moved: false };
            setResizing(true);
          }}
          onPointerMove={(event) => {
            if (!drag.current) return;
            if (Math.abs(event.clientX - drag.current.x) > 4) drag.current.moved = true;
            if (drag.current.moved) resizeSidebar(drag.current.width + event.clientX - drag.current.x);
          }}
          onPointerUp={(event) => {
            const shouldCollapse = drag.current !== null && !drag.current.moved;
            event.currentTarget.releasePointerCapture(event.pointerId);
            drag.current = null;
            setResizing(false);
            if (shouldCollapse) toggleSidebar();
          }}
          onPointerCancel={() => { drag.current = null; setResizing(false); }}
          onLostPointerCapture={() => { drag.current = null; setResizing(false); }}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              toggleSidebar();
              return;
            }
            const step = event.shiftKey ? 40 : 10;
            const next = event.key === "ArrowLeft" ? sidebarWidth - step
              : event.key === "ArrowRight" ? sidebarWidth + step
              : event.key === "Home" ? 180
              : event.key === "End" ? 440
              : event.key === "Escape" ? DEFAULT_SIDEBAR_WIDTH : null;
            if (next === null) return;
            event.preventDefault();
            resizeSidebar(next);
          }}
        />

        {/* Top padding matches the 20px side margins. */}
        <main className="sidebar-content min-w-0 min-[670px]:pt-[140px] min-[1000px]:pt-5 min-[1000px]:pb-24 min-[1000px]:pl-5">
          {children}
        </main>
      </div>
      <div className={collapsed ? "" : "min-[1000px]:hidden"}>
        <SiteFooter />
      </div>
    </>
  );
}
