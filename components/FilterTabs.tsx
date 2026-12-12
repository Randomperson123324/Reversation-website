"use client";

import { motion } from "framer-motion";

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
  return (
    <div className="groove grid grid-cols-2 gap-1 sm:inline-grid sm:grid-cols-4">
      {FILTER_ORDER.map((f) => (
        <button
          key={f}
          type="button"
          aria-pressed={value === f}
          onClick={() => onChange(f)}
          className={`relative flex min-h-[40px] items-center justify-center gap-2 whitespace-nowrap rounded-btn px-3 font-medium transition-colors active:bg-paper-3 ${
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
    </div>
  );
}
