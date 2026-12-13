"use client";

import { useEffect, useRef, useState } from "react";
import {
  format, startOfMonth, addDays,
  isSameDay, isSameMonth, isToday, isBefore, startOfDay,
} from "date-fns";
import { th } from "date-fns/locale";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { usePageTransition } from "@/components/PageTransition";
import { useDropdownMotion } from "@/lib/dropdownMotion";

const WEEKDAYS = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];
const INTENSITY_STEPS = [0, 0.25, 0.5, 0.75, 1];
const MONTH_NAMES = Array.from({ length: 12 }, (_, i) => format(new Date(2000, i, 1), "MMMM", { locale: th }));
const todayYear = new Date().getFullYear();
const YEAR_OPTIONS = Array.from({ length: 6 }, (_, i) => todayYear - 1 + i);

/** Slide direction for the day grid when the month changes: 1 = forward, -1 = backward.
    Same technique as the reserve page's step transitions — no opacity fade,
    the grid slides fully off/in and bounces into place on arrival. */
const monthSlideVariants = {
  enter: (dir: number) => ({ x: dir > 0 ? "100%" : "-100%" }),
  center: { x: 0, transition: { type: "spring" as const, stiffness: 500, damping: 36 } },
  exit: (dir: number) => ({ x: dir > 0 ? "-100%" : "100%", transition: { duration: 0.12, ease: "easeIn" as const } }),
};

/** Same tint formula used for every density cell and the legend swatches, kept in one place. */
const inkShare = (intensity: number) =>
  intensity <= 0 ? 0 : intensity <= 0.5 ? 12 + intensity * 40 : 58 + intensity * 32;
const intensityBg = (intensity: number) =>
  intensity <= 0
    ? "var(--color-paper-2)"
    : `color-mix(in oklab, var(--color-ink) ${inkShare(intensity)}%, var(--color-cotton))`;

/**
 * Shared layoutId for a density-mode day cell. The statistics page's day
 * summary popup uses the same id so framer-motion treats them as one
 * element — the popup morphs out of the clicked cell, and shrinks back
 * into it on close, instead of appearing/disappearing as separate things.
 */
export const dayLayoutId = (date: Date) => `density-day-${format(date, "yyyy-MM-dd")}`;

/**
 * Id for a plain-mode day cell, used only when `enableDateTransition` is on
 * (home page). Marks the double-clicked day's number so PageTransition's
 * centered label flies in from it, same as from a TransitionLink.
 */
export const dateTransitionLayoutId = (date: Date) => `date-transition-${format(date, "yyyy-MM-dd")}`;

/**
 * Month/year picker used in the calendar header. A custom animated dropdown
 * instead of a native <select> — native selects can't have a styled
 * slide-in/out open/close animation — with a `.card` panel matching the
 * calendar's own border/radius/shadow treatment for a consistent look.
 */
function MonthYearDropdown({
  options, value, onChange,
}: {
  options: { value: number; label: string }[];
  value: number;
  onChange: (value: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const dropdown = useDropdownMotion();

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const current = options.find((o) => o.value === value);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        data-enter-native
        onClick={() => setOpen((v) => !v)}
        className="btn btn-quiet gap-1 px-1 font-semibold sm:px-2 sm:text-xl"
      >
        {current?.label}
        <ChevronDown aria-hidden="true" className={`w-4 h-4 text-muted transition-transform duration-short ${open ? "rotate-180" : ""}`} />
      </button>
      {/* Expand/collapse: the outer motion.div animates its height from 0 to its
          natural content height (framer-motion measures this for "auto"), with
          overflow-hidden so the list is clipped during the grow/shrink rather
          than just sliding. The inner div owns the scrollable max-height cap
          separately, so a long list (months) still scrolls once fully expanded
          instead of fighting the height animation. */}
      <AnimatePresence>
        {open && (
          <motion.div
            {...dropdown}
            className="stock absolute left-0 top-full z-50 mt-2 min-w-[9rem] overflow-hidden"
          >
            <div className="max-h-60 sm:max-h-72 overflow-y-auto py-2">
              {options.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  data-enter-native
                  onClick={() => { onChange(o.value); setOpen(false); }}
                  className={`w-full whitespace-nowrap px-4 py-2 text-left font-medium transition-colors active:bg-paper-3 focus-visible:-outline-offset-2 ${o.value === value ? "bg-paper-2 text-ink" : "text-muted hover:bg-paper-2 hover:text-ink"
                    }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export interface DayDots {
  has601: boolean;
  has605: boolean;
}

interface MonthCalendarProps {
  currentMonth: Date;
  onMonthChange: (date: Date) => void;
  selectedDate?: Date;
  onSelectDate?: (date: Date) => void;
  onDoubleClickDate?: (date: Date) => void;
  getDayDots?: (date: Date) => DayDots;
  /** Disable and dim days before today (used by the reservation flow). */
  disablePast?: boolean;
  /**
   * Switches the calendar into heatmap mode: each day is tinted by this
   * 0–1 value instead of showing room dots / date selection. Used by the
   * statistics page's daily density view.
   */
  getDayIntensity?: (date: Date) => number;
  /** Tooltip text per day, shown in density mode (e.g. "5 ก.ค. 2569: 3 การจอง"). */
  getDayTitle?: (date: Date) => string;
  /** Hide the built-in month title/prev-next-today row, for pages that already have their own month selector driving the same `currentMonth`. */
  showHeader?: boolean;
  /** When set, the double-clicked day cell itself morphs into PageTransition's centered overlay (home page only — see dateTransitionLayoutId). */
  enableDateTransition?: boolean;
  /** Taller day cells from the lg breakpoint, for the home page where the calendar leads. */
  roomy?: boolean;
}

export default function MonthCalendar({
  currentMonth,
  onMonthChange,
  selectedDate,
  onSelectDate,
  onDoubleClickDate,
  getDayDots,
  disablePast = false,
  getDayIntensity,
  getDayTitle,
  showHeader = true,
  enableDateTransition = false,
  roomy = false,
}: MonthCalendarProps) {
  const isDensityMode = !!getDayIntensity;
  const { pendingId } = usePageTransition();
  const start = startOfMonth(currentMonth);
  // Always six weeks, so the calendar is the same height in every month. The
  // spare cells show the days either side of it, in grey.
  const days = Array.from({ length: 42 }, (_, i) => addDays(start, i - start.getDay()));

  // Density mode: the one cell the day popup grows from and shrinks back into.
  // Only it is an animated element; a whole month of them makes the page slow to
  // switch, because each one is re-measured as it leaves.
  const [morphKey, setMorphKey] = useState("");

  // Touch screens don't fire a native dblclick from two taps, so onDoubleClickDate
  // (e.g. the home page's double-tap-to-reserve) would otherwise be unreachable on
  // mobile. This tracks tap timing per day and fires the same callback manually.
  const lastTapRef = useRef<{ key: string; time: number } | null>(null);
  const handleTouchEnd = (day: Date) => {
    if (!onDoubleClickDate) return;
    const key = day.toString();
    const now = Date.now();
    if (lastTapRef.current?.key === key && now - lastTapRef.current.time < 350) {
      lastTapRef.current = null;
      onDoubleClickDate(day);
    } else {
      lastTapRef.current = { key, time: now };
    }
  };

  // Tracks which way the day grid should slide: 1 = forward, -1 = backward.
  const directionRef = useRef(1);
  const changeMonth = (next: Date) => {
    directionRef.current = next.getTime() >= currentMonth.getTime() ? 1 : -1;
    onMonthChange(next);
  };

  const goToMonth = (delta: number) => {
    // From the 1st: adding a month to the 31st would skip over a shorter one.
    changeMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + delta, 1));
  };

  const goToToday = () => {
    const today = new Date();
    changeMonth(today);
    onSelectDate?.(today);
  };

  return (
    <>
      {/* Header */}
      {showHeader && (
        <div className="flex items-center justify-between mb-3 sm:mb-5 gap-2 flex-wrap">
          <div className="grid">
            <div className="col-start-1 row-start-1 flex items-center gap-0.5 sm:gap-1">
              <MonthYearDropdown
                options={MONTH_NAMES.map((name, i) => ({ value: i, label: name }))}
                value={currentMonth.getMonth()}
                onChange={(m) => changeMonth(new Date(currentMonth.getFullYear(), m, 1))}
              />
              <MonthYearDropdown
                options={YEAR_OPTIONS.map((y) => ({ value: y, label: String(y) }))}
                value={currentMonth.getFullYear()}
                onChange={(y) => changeMonth(new Date(y, currentMonth.getMonth(), 1))}
              />
            </div>
            {/* Unseen, and as wide as the longest month name, so the arrows wrap
                (or not) the same way in every month. */}
            <div aria-hidden="true" className="invisible col-start-1 row-start-1 flex h-0 gap-0.5 overflow-hidden sm:gap-1">
              <span className="btn gap-1 px-1 font-semibold sm:px-2 sm:text-xl">
                <span className="grid">
                  {MONTH_NAMES.map((name) => <span key={name} className="col-start-1 row-start-1">{name}</span>)}
                </span>
                <ChevronDown className="h-4 w-4" />
              </span>
              <span className="btn gap-1 px-1 font-semibold sm:px-2 sm:text-xl">
                {currentMonth.getFullYear()}
                <ChevronDown className="h-4 w-4" />
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1 sm:gap-2">
            <button type="button" aria-label="เดือนก่อน" onClick={() => goToMonth(-1)} className="btn btn-quiet btn-icon">
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button type="button" onClick={goToToday} className="btn px-3">
              วันนี้
            </button>
            <button type="button" aria-label="เดือนถัดไป" onClick={() => goToMonth(1)} className="btn btn-quiet btn-icon">
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Day headers */}
      <div className="mb-1 grid grid-cols-7 border-b border-rule">
        {WEEKDAYS.map((d) => (
          <div key={d} className="py-1 text-center text-sm font-medium text-muted">{d}</div>
        ))}
      </div>

      {/* Days grid — slides left/right when the month changes. overflow-hidden is
          safe here (unlike the reserve page's cross-section morph) since the
          slide never needs to cross outside this single, self-contained box.
          The -m-2/p-2 pair adds clipping slack on every side without shifting
          layout — without it, a selected day's scale-105 + glow shadow on an
          edge row/column got clipped flush against this box's edge. */}
      <div className="overflow-hidden -m-2 p-2">
      <AnimatePresence mode="wait" custom={directionRef.current}>
      <motion.div
        key={format(currentMonth, "yyyy-MM")}
        custom={directionRef.current}
        variants={monthSlideVariants}
        initial="enter"
        animate="center"
        exit="exit"
        className="grid grid-cols-7 gap-1 [@media(pointer:coarse)]:will-change-transform sm:gap-1.5"
      >
        {days.map((day) => {
          const outside = !isSameMonth(day, currentMonth);
          // Bookings are only loaded for the month on screen, so grey days carry no marks.
          const { has601, has605 } = (!outside && getDayDots?.(day)) || { has601: false, has605: false };
          const isSelected = !outside && !!selectedDate && isSameDay(day, selectedDate);
          const isCurrentDay = !outside && isToday(day);
          const isPast = disablePast && isBefore(day, startOfDay(new Date()));
          const intensity = outside ? 0 : getDayIntensity?.(day) ?? 0;

          if (isDensityMode) {
            // The heatmap covers one month: the days around it are only labels.
            if (outside) {
              return (
                <div key={day.toString()} className="fig flex h-11 items-center justify-center text-sm text-muted opacity-60 sm:h-[52px] sm:text-base">
                  {format(day, "d")}
                </div>
              );
            }
            const key = format(day, "yyyy-MM-dd");
            const face = {
              className: `flex h-full w-full flex-col items-center justify-center rounded-input ${isSelected ? "ring-2 ring-inset ring-board-type outline outline-2 outline-ink" : isCurrentDay ? "outline outline-[1.5px] outline-ink" : ""}`,
              style: {
                background: intensityBg(intensity),
                color: intensity > 0.5 ? "var(--color-board-type)" : "var(--color-ink)",
              },
              children: format(day, "d"),
            };
            return (
              <button
                key={day.toString()}
                type="button"
                title={getDayTitle?.(day)}
                onClick={() => {
                  // The animated face needs a frame on screen before the popup opens,
                  // or the first popup flies in from the wrong place.
                  setMorphKey(key);
                  requestAnimationFrame(() => onSelectDate?.(day));
                }}
                className="fig relative h-11 rounded-input text-sm transition-transform duration-micro active:scale-[0.96] sm:h-[52px] sm:text-base [@media(hover:hover)]:hover:scale-[1.06]"
              >
                {isSelected || morphKey === key ? (
                  <motion.span layoutId={dayLayoutId(day)} layoutDependency={isSelected} {...face} />
                ) : (
                  <span {...face} />
                )}
              </button>
            );
          }

          return (
            <button
              key={day.toString()}
              type="button"
              disabled={isPast}
              onClick={() => {
                // A grey day also turns the calendar to its month.
                if (outside) changeMonth(startOfMonth(day));
                onSelectDate?.(day);
              }}
              onDoubleClick={() => onDoubleClickDate?.(day)}
              onTouchEnd={() => handleTouchEnd(day)}
              className={`
                fig relative flex h-11 flex-col items-center justify-center rounded-input text-base transition-colors sm:h-[52px] sm:text-lg ${roomy ? "lg:h-[68px]" : ""}
                disabled:cursor-not-allowed disabled:opacity-35
                ${isSelected ? "board"
                  : isCurrentDay ? "border-[1.5px] border-ink text-ink hover:bg-paper-2 active:bg-paper-3"
                    : outside ? "text-muted opacity-60 hover:bg-paper-2 active:bg-paper-3"
                    : "text-ink hover:bg-paper-2 active:bg-paper-3"}
              `}
            >
              {enableDateTransition ? (
                <span
                  // Marks where PageTransition's label flies in from.
                  data-date-transition={dateTransitionLayoutId(day)}
                  className={pendingId === dateTransitionLayoutId(day) ? "opacity-0" : "transition-opacity duration-300"}
                >
                  {format(day, "d")}
                </span>
              ) : (
                <span>{format(day, "d")}</span>
              )}
              {(has601 || has605) && (
                <span className="mt-1 flex gap-1" aria-hidden="true">
                  {has601 && <span className="room-mark room-mark--open" />}
                  {has605 && <span className="room-mark" />}
                </span>
              )}
            </button>
          );
        })}
      </motion.div>
      </AnimatePresence>
      </div>

      {/* Legend */}
      {isDensityMode ? (
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-rule pt-3 text-sm text-muted">
          <span>น้อย</span>
          {INTENSITY_STEPS.map((v) => (
            <span key={v} className="inline-block h-4 w-4 rounded-sm" style={{ background: intensityBg(v) }} />
          ))}
          <span>มาก</span>
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-rule pt-3 text-sm text-muted">
          <span className="flex items-center gap-2"><span className="room-mark room-mark--open" />SMC 601</span>
          <span className="flex items-center gap-2"><span className="room-mark" />SMC 605</span>
          <span className="flex items-center gap-2"><span className="inline-block h-4 w-4 rounded-sm border-[1.5px] border-ink" />วันนี้</span>
        </div>
      )}
    </>
  );
}
