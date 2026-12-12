"use client";

import { KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { useDropdownMotion } from "@/lib/dropdownMotion";
import { SortKey, SortOption } from "@/lib/sortReservations";

interface SortSelectProps {
  value: SortKey;
  onChange: (key: SortKey) => void;
  options: SortOption[];
}

/** Sort dropdown, styled and animated like the calendar's month/year picker. */
export default function SortSelect({ value, onChange, options }: SortSelectProps) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  const dropdown = useDropdownMotion();
  const current = options.find((o) => o.value === value);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  // Start on the chosen option, so the arrow keys work at once.
  useEffect(() => {
    if (open) root.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus({ preventScroll: true });
  }, [open]);

  const choose = (key: SortKey) => {
    onChange(key);
    setOpen(false);
    trigger.current?.focus();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (!open) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setOpen(true); }
      return;
    }
    if (e.key === "Escape") { e.preventDefault(); setOpen(false); trigger.current?.focus(); return; }
    if (e.key === "Tab") { setOpen(false); return; }

    const items = Array.from(root.current?.querySelectorAll<HTMLElement>('[role="option"]') ?? []);
    const at = items.indexOf(document.activeElement as HTMLElement);
    const to = e.key === "ArrowDown" ? at + 1 : e.key === "ArrowUp" ? at - 1
      : e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : null;
    if (to === null || !items.length) return;
    e.preventDefault();
    items[(to + items.length) % items.length].focus();
  };

  return (
    <div className="flex items-center gap-2">
      <span id={`${id}-label`} className="whitespace-nowrap text-sm text-ink-muted">เรียงตาม</span>
      <div className="relative" ref={root} onKeyDown={onKeyDown}>
        <button
          ref={trigger}
          type="button"
          data-enter-native
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-labelledby={`${id}-label ${id}-value`}
          onClick={() => setOpen((v) => !v)}
          className="input-field flex w-48 items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-base cursor-pointer"
        >
          <span id={`${id}-value`} className="truncate">{current?.label}</span>
          <ChevronDown aria-hidden="true" className={`w-4 h-4 flex-shrink-0 text-ink-subtle transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
        </button>
        <AnimatePresence>
          {open && (
            <motion.div {...dropdown} className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden card rounded-2xl">
              <div role="listbox" aria-labelledby={`${id}-label`} className="py-2">
                {options.map((o) => (
                  <button
                    key={o.value}
                    type="button"
                    role="option"
                    aria-selected={o.value === value}
                    tabIndex={-1}
                    data-enter-native
                    onClick={() => choose(o.value)}
                    className={`block w-full px-4 py-1.5 text-left text-base font-semibold transition-all focus-visible:-outline-offset-2 ${o.value === value ? "text-primary-600 bg-primary-50" : "text-ink-muted hover:text-ink hover:bg-surface-hover"}`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
