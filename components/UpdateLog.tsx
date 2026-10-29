"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { History, X } from "lucide-react";
import { CHANGELOG } from "@/lib/changelog";

const DAY = new Intl.DateTimeFormat("th-TH", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const formatDay = (date: string) => DAY.format(new Date(`${date}T00:00:00Z`));

// A small footer link that opens the list of recent updates.
export default function UpdateLog() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1 text-xs text-ink-subtle hover:text-ink-muted hover:underline underline-offset-2 transition-colors">
        <History size={12} />
        บันทึกการอัปเดต · {formatDay(CHANGELOG[0].date)}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-[90] grid place-items-center bg-ink/30 p-4"
          >
            <motion.div
              role="dialog" aria-modal="true" aria-labelledby="update-log-title"
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.97 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="card rounded-2xl w-full max-w-sm max-h-[70vh] flex flex-col"
            >
              <div className="flex items-center justify-between border-b border-line px-5 py-3">
                <h2 id="update-log-title" className="flex items-center gap-2 text-lg text-ink">
                  <History size={18} className="text-primary-600" /> บันทึกการอัปเดต
                </h2>
                <button type="button" aria-label="ปิด" autoFocus onClick={() => setOpen(false)}
                  className="w-8 h-8 grid place-items-center rounded-full text-ink-subtle hover:text-ink hover:bg-surface-hover transition-all">
                  <X size={16} />
                </button>
              </div>
              <ol className="overflow-y-auto px-5 py-4 space-y-4">
                {CHANGELOG.map((release) => (
                  <li key={release.date}>
                    <p>
                      <span className="rounded-full bg-primary-50 px-2 text-sm font-semibold text-primary-700">{formatDay(release.date)}</span>
                    </p>
                    <ul className="mt-1.5 list-disc pl-5 space-y-1 text-sm text-ink-muted">
                      {release.changes.map((change) => <li key={change}>{change}</li>)}
                    </ul>
                  </li>
                ))}
              </ol>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
