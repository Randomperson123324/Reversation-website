import type { CSSProperties } from "react";

/**
 * Shape-matched loading placeholders: each mirrors the layout of the content
 * it stands in for, so nothing jumps when data arrives. Pair every
 * `.skeleton` with its own rounded-* utility.
 */

function Line({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return <div className={`skeleton rounded-input ${className}`} style={style} />;
}

export function ReservationCardSkeleton() {
  return (
    <div className="stock grid grid-cols-1 gap-x-6 gap-y-3 p-4 sm:grid-cols-[8.5rem_minmax(0,1fr)] sm:p-6">
      <div className="space-y-2">
        <Line className="h-4 w-16" />
        <Line className="h-9 w-12" />
        <Line className="h-4 w-24" />
      </div>
      <div className="space-y-3">
        <Line className="h-5 w-56 max-w-full" />
        <Line className="h-4 w-40" />
        <Line className="h-9 w-full" />
        <Line className="h-4 w-36" />
      </div>
    </div>
  );
}

/** One figure in the statistics summary sheet. */
export function StatCardSkeleton() {
  return (
    <div className="space-y-2 p-4 sm:p-6">
      <Line className="h-4 w-24" />
      <Line className="h-9 w-16" />
      <Line className="h-4 w-12" />
    </div>
  );
}

export function RoomCardSkeleton() {
  return (
    <div className="space-y-3 p-4 sm:p-6">
      <Line className="h-6 w-24" />
      <Line className="h-4 w-full" />
      <Line className="h-4 w-full" />
      <Line className="h-2 w-full" />
    </div>
  );
}

/** One row of a horizontal bar list (equipment usage, etc). */
export function BarRowSkeleton() {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Line className="h-4 w-28" />
        <Line className="h-4 w-12" />
      </div>
      <Line className="h-2 w-full" />
    </div>
  );
}

/** A column chart's bars, at randomized-looking but stable heights. */
export function BarChartSkeleton({ bars = 10 }: { bars?: number }) {
  const heights = Array.from({ length: bars }, (_, i) => 30 + ((i * 37) % 70));
  return (
    <div className="flex h-40 items-end gap-2">
      {heights.map((h, i) => (
        <div key={i} className="flex flex-1 flex-col items-center gap-2">
          <div className="flex h-28 w-full items-end">
            <Line className="w-full" style={{ height: `${h}px` }} />
          </div>
          <Line className="h-3 w-6" />
        </div>
      ))}
    </div>
  );
}
