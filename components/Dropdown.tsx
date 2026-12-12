"use client";

import { KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { useDropdownMotion } from "@/lib/dropdownMotion";

export type DropdownOption<T extends string> = { value: T; label: string };

interface DropdownProps<T extends string> {
  value: T | "";
  onChange: (value: T) => void;
  options: DropdownOption<T>[];
  /** Id of the element that names this dropdown. */
  labelledBy: string;
  /** Id for the button, so a <label htmlFor> can point at it. */
  id?: string;
  /** Shown while nothing is chosen. */
  placeholder?: string;
  invalid?: boolean;
  className?: string;
}

/** A dropdown of our own, because a native <select> cannot be animated. */
export default function Dropdown<T extends string>({
  value, onChange, options, labelledBy, id, placeholder, invalid, className = "",
}: DropdownProps<T>) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const valueId = useId();
  const dropdown = useDropdownMotion();
  const current = options.find((o) => o.value === value);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  // Start on the chosen option, in view, so the arrow keys work at once.
  useEffect(() => {
    if (!open) return;
    const list = root.current?.querySelector<HTMLElement>('[role="listbox"]');
    const item = list?.querySelector<HTMLElement>('[aria-selected="true"]') ?? list?.querySelector<HTMLElement>('[role="option"]');
    if (!list || !item) return;
    item.focus({ preventScroll: true });
    list.scrollTop = item.offsetTop - (list.clientHeight - item.offsetHeight) / 2;
  }, [open]);

  const choose = (next: T) => {
    onChange(next);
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
    <div className={`relative ${className}`} ref={root} onKeyDown={onKeyDown}>
      <button
        ref={trigger}
        id={id}
        type="button"
        data-enter-native
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-invalid={invalid}
        aria-labelledby={`${labelledBy} ${valueId}`}
        onClick={() => setOpen((v) => !v)}
        className="field flex cursor-pointer items-center justify-between gap-2 text-left"
      >
        <span id={valueId} className={`truncate ${current ? "" : "text-muted"}`}>{current?.label ?? placeholder}</span>
        <ChevronDown aria-hidden="true" className={`h-4 w-4 flex-shrink-0 text-muted transition-transform duration-short ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div {...dropdown} className="stock absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden">
            <div role="listbox" aria-labelledby={labelledBy} className="relative max-h-60 overflow-y-auto py-2 sm:max-h-80">
              {options.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  role="option"
                  aria-selected={o.value === value}
                  tabIndex={-1}
                  data-enter-native
                  onClick={() => choose(o.value)}
                  className={`block w-full px-4 py-2 text-left font-medium transition-colors active:bg-paper-3 focus-visible:-outline-offset-2 ${o.value === value ? "bg-paper-2 text-ink" : "text-muted hover:bg-paper-2 hover:text-ink"}`}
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
