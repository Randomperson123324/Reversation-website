"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { format } from "date-fns";
import { th } from "date-fns/locale";
import { EQUIPMENT_OPTIONS, Equipment, getRoomLabel, getRoomTheme } from "@/types";
import { getRoomStyle } from "@/lib/roomStyles";

/** What was just booked, kept as it was sent so the slip doesn't change if the form resets. */
export type BookedSlip = {
  date: Date;
  title: string;
  department: string;
  equipment: Equipment[];
  rooms: { id: string; name: string; start: string; end: string }[];
};

/** Seconds on this screen before it moves on to My Reservations. */
const WAIT_SECONDS = 10;

// The stamp comes down onto the slip once it has slid in (the step slide takes about 400ms).
const DROP_AT = 560;
const DROP_MS = 260;
const HIT = DROP_AT + DROP_MS;
const SETTLE_MS = 520;
/** The countdown starts once the words are in. */
const COUNT_AT = HIT + 200;

const EASE_OUT = "cubic-bezier(0.16, 1, 0.3, 1)";
/** A hand pressing down: slow to start, fastest at the paper. */
const PRESS = "cubic-bezier(0.55, 0, 1, 0.45)";

/** Small ink marks the stamp leaves around its edge, placed against the stamp's own box. */
const FLECKS = [
  { left: "-7%", top: "80%", size: 3 },
  { left: "-12%", top: "30%", size: 2 },
  { left: "101%", top: "-10%", size: 2.5 },
  { left: "105%", top: "62%", size: 2 },
  { left: "50%", top: "108%", size: 1.5 },
];

export default function BookingStamped({
  booking, onOpenMine, onBookAgain,
}: {
  booking: BookedSlip;
  onOpenMine: () => void;
  onBookAgain: () => void;
}) {
  const calm = useReducedMotion();
  const [left, setLeft] = useState(WAIT_SECONDS);
  const root = useRef<HTMLDivElement>(null);
  const slip = useRef<HTMLElement>(null);
  const drop = useRef<HTMLSpanElement>(null);
  const ink = useRef<HTMLSpanElement>(null);
  const shadow = useRef<HTMLSpanElement>(null);
  const ring = useRef<HTMLSpanElement>(null);
  const flecks = useRef<(HTMLElement | null)[]>([]);
  const after = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  // The latest handler, so the countdown started on mount never calls a stale one.
  const openMine = useRef(onOpenMine);
  openMine.current = onOpenMine;

  // The press. Set before the first paint, so nothing shows in its end state first.
  // The end state is the plain markup: with scripts off or less motion asked for, the slip is simply stamped.
  useLayoutEffect(() => {
    // The confirm button that had focus is gone; the news takes its place.
    heading.current?.focus({ preventScroll: true });
    root.current?.scrollIntoView({ block: "nearest" });
    if (calm) return;
    const play = (el: Element | null | undefined, frames: Keyframe[], o: KeyframeAnimationOptions) =>
      el?.animate(frames, { fill: "both", ...o });
    const all = [
      // The stamp comes down from above the sheet, its shadow closing in under it.
      play(drop.current, [{ transform: "scale(2.1) rotate(-10deg)" }, { transform: "none" }], { delay: DROP_AT, duration: DROP_MS, easing: PRESS }),
      play(ink.current, [
        { opacity: 0 },
        { opacity: 0.6, offset: (0.4 * DROP_MS) / (DROP_MS + SETTLE_MS) },
        { opacity: 0.6, offset: DROP_MS / (DROP_MS + SETTLE_MS), easing: EASE_OUT },
        { opacity: 1 },
      ], { delay: DROP_AT, duration: DROP_MS + SETTLE_MS }),
      play(shadow.current, [
        { transform: "translate(12px, 16px) rotate(-4deg) scale(1.5)", opacity: 0 },
        { opacity: 0.4, offset: 0.45 },
        { transform: "rotate(-4deg)", opacity: 0 },
      ], { delay: DROP_AT, duration: DROP_MS, easing: PRESS }),
      // Impact: the sheet gives a little, a ring of pressure spreads, the ink soaks in (above).
      play(slip.current, [{ transform: "none" }, { transform: "translateY(2px) scale(0.994)", offset: 0.22 }, { transform: "none" }], { delay: HIT, duration: 340, easing: "ease-out" }),
      // Not held before the hit: the ring only exists at the moment of impact.
      play(ring.current, [{ transform: "rotate(-4deg) scale(0.9)", opacity: 0.55 }, { transform: "rotate(-4deg) scale(1.5)", opacity: 0 }], { delay: HIT, duration: 560, easing: EASE_OUT, fill: "forwards" }),
      ...flecks.current.map((f, i) =>
        play(f, [{ transform: "scale(0)", opacity: 0 }, { transform: "none", opacity: 0.75 }], { delay: HIT + i * 18, duration: 180, easing: EASE_OUT })),
      // Then the words, and the countdown line filling over the wait.
      play(after.current, [{ transform: "translateY(8px)", opacity: 0 }, { transform: "none", opacity: 1 }], { delay: HIT + 140, duration: 340, easing: EASE_OUT }),
      play(bar.current, [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { delay: COUNT_AT, duration: WAIT_SECONDS * 1000, easing: "linear" }),
    ];
    return () => all.forEach((a) => a?.cancel());
  }, [calm]);

  // The wait, counted in whole seconds. Leaving the page early clears it.
  useEffect(() => {
    let tick: ReturnType<typeof setInterval> | undefined;
    const start = setTimeout(() => {
      let n = WAIT_SECONDS;
      tick = setInterval(() => {
        n -= 1;
        setLeft(n);
        if (n <= 0) { clearInterval(tick); openMine.current(); }
      }, 1000);
    }, calm ? 0 : COUNT_AT);
    return () => { clearTimeout(start); clearInterval(tick); };
  }, [calm]);

  const multi = booking.rooms.length > 1;

  return (
    <div ref={root}>
      <article ref={slip} className="stock">
        <div className="grid grid-cols-1 gap-x-6 gap-y-3 p-4 sm:grid-cols-[8.5rem_minmax(0,1fr)] sm:p-6">
          {/* The date, as the slip's index tab, the same as on My Reservations */}
          <p className="flex items-baseline gap-2 sm:block sm:border-r sm:border-rule sm:pr-4">
            <span className="block text-sm text-muted">{format(booking.date, "EEEE", { locale: th })}</span>
            <span className="fig block text-3xl">{format(booking.date, "d")}</span>
            <span className="block text-sm text-muted">{format(booking.date, "MMMM yyyy", { locale: th })}</span>
          </p>

          <div className="min-w-0">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-ink">{booking.title}</h3>
                {booking.department && <p className="text-sm text-muted">สาขา: {booking.department}</p>}
              </div>
              <span className="stamp-spot">
                <span ref={shadow} aria-hidden="true" className="stamp stamp-shadow">ยืนยันแล้ว</span>
                <span ref={ring} aria-hidden="true" className="stamp-ring" />
                <span ref={drop} className="stamp-drop">
                  <span ref={ink} className="stamp-ink"><span className="stamp">ยืนยันแล้ว</span></span>
                </span>
                {FLECKS.map((f, i) => (
                  <i key={i} ref={(el) => { flecks.current[i] = el; }} aria-hidden="true" className="stamp-fleck"
                    style={{ left: f.left, top: f.top, width: f.size, height: f.size }} />
                ))}
              </span>
            </div>

            <ul className="mt-3">
              {booking.rooms.map((room) => {
                const style = getRoomStyle(getRoomTheme(room.id));
                return (
                  <li key={room.id} className={`flex flex-wrap items-center gap-x-3 gap-y-1 py-2 ${style.chipBg}`}>
                    <span className={style.badgeBg}>{getRoomLabel(room.id)}</span>
                    <span className="font-medium text-ink">{room.name}</span>
                    <span className="fig ml-auto text-sm">{room.start}-{room.end} น.</span>
                  </li>
                );
              })}
            </ul>

            {(multi || booking.equipment.length > 0) && (
              <div className="flex flex-wrap gap-2 border-t border-rule pt-3">
                {multi && <span className="tag">จอง {booking.rooms.length} ห้อง</span>}
                {booking.equipment.map((eq) => {
                  const opt = EQUIPMENT_OPTIONS.find((e) => e.id === eq);
                  return opt ? <span key={eq} className="tag">{opt.label}</span> : null;
                })}
              </div>
            )}
          </div>
        </div>
      </article>

      <div ref={after} className="mt-5 flex flex-col gap-4 px-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 ref={heading} tabIndex={-1} className="outline-none">จองห้องสำเร็จ</h2>
          <p className="text-sm text-muted">
            ไปที่การจองของฉันใน <span className="fig">{Math.max(left, 0)}</span> วินาที
          </p>
          {!calm && <span aria-hidden="true" className="countdown mt-2"><span ref={bar} /></span>}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={onBookAgain} data-enter-native className="btn btn-quiet btn-lg">
            จองอีกครั้ง
          </button>
          <button type="button" onClick={onOpenMine} data-enter-native className="btn btn-ink btn-lg">
            ดูการจองของฉัน
          </button>
        </div>
      </div>
    </div>
  );
}
