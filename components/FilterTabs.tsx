"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";

export type ReservationFilter = "all" | "upcoming" | "past" | "cancelled";

const LABELS: Record<ReservationFilter, string> = {
  upcoming: "กำลังมาถึง",
  past: "ผ่านไปแล้ว",
  all: "ทั้งหมด",
  cancelled: "ยกเลิกแล้ว",
};

// Exported so pages can derive slide direction (left/right) for their own content transitions.
export const FILTER_ORDER: ReservationFilter[] = ["upcoming", "past", "all", "cancelled"];

interface FilterTabsProps {
  value: ReservationFilter;
  onChange: (filter: ReservationFilter) => void;
  counts: Record<ReservationFilter, number>;
}

export default function FilterTabs({ value, onChange, counts }: FilterTabsProps) {
  // Which way there are more tabs out of sight, for the fade at that edge.
  const rowRef = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState({ left: false, right: false });
  const measure = useCallback(() => {
    const row = rowRef.current;
    if (!row) return;
    const left = row.scrollLeft > 16;
    const right = row.scrollWidth - row.clientWidth - row.scrollLeft > 16;
    setMore((m) => (m.left === left && m.right === right ? m : { left, right }));
  }, []);
  // After every render, since the counts change how wide the tabs are.
  useEffect(() => { measure(); });
  useEffect(() => {
    const watch = new ResizeObserver(measure);
    watch.observe(rowRef.current!);
    document.fonts.ready.then(measure);
    return () => watch.disconnect();
  }, [measure]);

  const edge = "pointer-events-none absolute inset-y-px flex w-12 items-center from-paper-2 from-30% to-transparent text-muted transition-opacity duration-short";

  return (
    <div className="relative flex min-w-0 max-w-full">
    {/* One line that swipes sideways on narrow screens. layoutScroll lets the
        riding card be measured correctly while the row is scrolled. */}
    <motion.div ref={rowRef} onScroll={measure} layoutScroll className="groove scrollbar-hide flex min-w-0 max-w-full gap-1 overflow-x-auto scroll-smooth sm:inline-grid sm:grid-cols-4">
      {FILTER_ORDER.map((f) => (
        <button
          key={f}
          type="button"
          aria-pressed={value === f}
          onClick={(e) => {
            // Bring a half-hidden tab to the middle of the row without moving the page.
            const tab = e.currentTarget, row = tab.parentElement!;
            const a = tab.getBoundingClientRect(), b = row.getBoundingClientRect();
            row.scrollBy({ left: a.left + a.width / 2 - (b.left + b.width / 2) });
            onChange(f);
          }}
          className={`relative flex min-h-[40px] flex-shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-btn px-3 font-medium transition-colors active:bg-paper-3 focus-visible:-outline-offset-2 ${
            value === f ? "text-ink" : "text-muted hover:text-ink"
          }`}
        >
          {/* Shared layoutId: the card rides along the groove to the chosen tab. */}
          {value === f && (
            <motion.span
              layoutId="active-filter-pill"
              className="riding absolute inset-0"
              transition={{ type: "spring", stiffness: 400, damping: 40 }}
            />
          )}
          <span className="relative">{LABELS[f]}</span>
          <span className="fig relative text-sm">{counts[f]}</span>
        </button>
      ))}
    </motion.div>
    <span aria-hidden="true" className={`${edge} left-px justify-start rounded-l-[11px] bg-gradient-to-r pl-1 ${more.left ? "opacity-100" : "opacity-0"}`}>
      <ChevronLeft className="h-4 w-4" />
    </span>
    <span aria-hidden="true" className={`${edge} right-px justify-end rounded-r-[11px] bg-gradient-to-l pr-1 ${more.right ? "opacity-100" : "opacity-0"}`}>
      <ChevronRight className="h-4 w-4" />
    </span>
    </div>
  );
}
