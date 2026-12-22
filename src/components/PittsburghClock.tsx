"use client";

import { useEffect, useRef, useState } from "react";
import { site } from "@/lib/site";

const formatters = new Map<string, Intl.DateTimeFormat>();
function formatTime(date: Date, timeZone: string) {
  let format = formatters.get(timeZone);
  if (!format) {
    format = new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", minute: "2-digit", hour12: true });
    formatters.set(timeZone, format);
  }
  return format.format(date);
}

/**
 * A time whose changed digits roll into place, like SwiftUI's
 * contentTransition(.numericText()). Characters line up from the right, so
 * a shared ending (":16 PM") stays put and only the digits that differ roll;
 * letters (AM/PM) just swap.
 */
function RollingText({ text, direction }: { text: string; direction: "up" | "down" }) {
  const [state, setState] = useState({ current: text, previous: text, version: 0 });
  if (text !== state.current) {
    setState({ current: text, previous: state.current, version: state.version + 1 });
  }
  const { current, previous, version } = state;
  const length = Math.max(current.length, previous.length);
  const cur = current.padStart(length, "\0");
  const prev = previous.padStart(length, "\0");

  return (
    <span className="rolling-text" data-direction={direction} aria-hidden>
      {Array.from({ length }, (_, i) => {
        const next = cur[i] === "\0" ? "" : cur[i];
        const last = prev[i] === "\0" ? "" : prev[i];
        if (version === 0 || next === last || !/\d/.test(next + last)) return <span key={i}>{next}</span>;
        // Rightmost characters move first, a few ms apart.
        const delay = `${(length - 1 - i) * 10}ms`;
        return (
          <span key={`${version}-${i}`} className="rolling-slot">
            <span className="rolling-in" style={{ animationDelay: delay }}>{next}</span>
            {last ? <span className="rolling-out" style={{ animationDelay: delay }}>{last}</span> : null}
          </span>
        );
      })}
    </span>
  );
}

/**
 * A label that hands off when it changes: the old text fades out in place,
 * then the new one fades in (timing in globals.css), so they never overlap.
 */
function FadingText({ text }: { text: string }) {
  const [state, setState] = useState({ current: text, previous: text, version: 0 });
  if (text !== state.current) {
    setState({ current: text, previous: state.current, version: state.version + 1 });
  }
  const { current, previous, version } = state;
  if (version === 0) return <span>{current}</span>;
  return (
    <span key={version} className="fading-slot">
      <span className="fading-in">{current}</span>
      <span className="fading-out" aria-hidden>{previous}</span>
    </span>
  );
}

// How long a switch takes to play out (the digit roll, see globals.css). A
// switch is never reversed sooner, so a quick in-and-out can't cut it off
// halfway and leave a mismatched city and time.
const SWITCH_MS = 820;
// How long the pointer must rest on the clock before it switches, so brushing
// past its edge doesn't set it off.
const HOVER_INTENT_MS = 90;

/**
 * The city and local time from site.location in src/lib/site.ts (the name
 * predates the setting). Hovering, focusing or tapping it switches to the
 * first of site.otherLocations, in grey: the city fades over, the time's
 * digits roll. It switches back when let go.
 */
export function PittsburghClock({ showLocation = true }: { showLocation?: boolean }) {
  const [now, setNow] = useState<Date | null>(null);
  // What the pointer (or a tap or focus) asks for, and what is shown: the
  // shown state follows the wanted one, paced by SWITCH_MS and HOVER_INTENT_MS.
  const [wantOther, setWantOther] = useState(false);
  const [showOther, setShowOther] = useState(false);
  const lastPointer = useRef("mouse");
  const lastSwitch = useRef(0);

  useEffect(() => {
    if (wantOther === showOther) return;
    const sinceSwitch = performance.now() - lastSwitch.current;
    const wait = Math.max(wantOther ? HOVER_INTENT_MS : 0, SWITCH_MS - sinceSwitch);
    const id = window.setTimeout(() => {
      lastSwitch.current = performance.now();
      setShowOther(wantOther);
    }, wait);
    return () => window.clearTimeout(id);
  }, [wantOther, showOther]);

  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  const other = site.otherLocations[0];
  const place = showOther && other ? other : site.location;
  // The other city reads "& Pittsburgh": also home, not a time-zone offset.
  const cityLabel = (p: { city: string }) => (p === site.location ? p.city : `& ${p.city}`);
  const labelFor = (p: { city: string; timeZone: string }) => {
    const t = now ? formatTime(now, p.timeZone) : "";
    return showLocation ? `${cityLabel(p)}, ${t}` : t;
  };
  const label = labelFor(place);
  const time = now ? formatTime(now, place.timeZone) : "";

  return (
    <div
      className="location-clock flex items-center justify-end text-[14px] leading-[18.2px] tracking-[0.14px] tabular-nums"
      data-other={showOther && !!other}
      tabIndex={other ? 0 : undefined}
      aria-label={label}
      onPointerDown={(event) => (lastPointer.current = event.pointerType)}
      onPointerEnter={(event) => event.pointerType === "mouse" && setWantOther(true)}
      onPointerLeave={(event) => event.pointerType === "mouse" && setWantOther(false)}
      // Touch has no hover: a tap flips it, another tap or a tap elsewhere flips it back.
      onClick={() => lastPointer.current !== "mouse" && setWantOther((v) => !v)}
      onFocus={() => lastPointer.current === "mouse" && setWantOther(true)}
      onBlur={() => setWantOther(false)}
    >
      {/* Both labels sit invisibly in the same cell, so the box keeps the
          wider one's width and the hover area never shifts under the pointer. */}
      <span className="grid justify-items-end">
        {[site.location, ...(other ? [other] : [])].map((p) => (
          <span key={p.city} className="invisible col-start-1 row-start-1 h-0" aria-hidden>
            {labelFor(p)}
          </span>
        ))}
        <span className="col-start-1 row-start-1">
          {now ? (
            <>
              {/* The city fades over; only the time's digits roll. */}
              {showLocation ? <FadingText text={`${cityLabel(place)}, `} /> : null}
              <RollingText text={time} direction={showOther ? "up" : "down"} />
            </>
          ) : (
            "\u00a0"
          )}
        </span>
      </span>
    </div>
  );
}
