"use client";

import { useId } from "react";
import Dropdown from "@/components/Dropdown";
import { SortKey, SortOption } from "@/lib/sortReservations";

interface SortSelectProps {
  value: SortKey;
  onChange: (key: SortKey) => void;
  options: SortOption[];
}

export default function SortSelect({ value, onChange, options }: SortSelectProps) {
  const id = useId();
  return (
    <div className="flex items-center gap-2">
      <span id={id} className="whitespace-nowrap text-sm text-muted">เรียงตาม</span>
      <Dropdown value={value} onChange={onChange} options={options} labelledBy={id} className="w-48" />
    </div>
  );
}
