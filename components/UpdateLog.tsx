"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { History } from "lucide-react";
import { CHANGELOG } from "@/lib/changelog";
import { formatDay } from "@/lib/formatDay";

// A small footer link to the update history page.
export default function UpdateLog() {
  // The saved date until the server says when the newest change was.
  const [latest, setLatest] = useState(CHANGELOG[0].date);

  useEffect(() => {
    fetch("/api/updates")
      .then((res) => res.json())
      .then(({ date }) => date && setLatest(date))
      .catch(() => {});
  }, []);

  return (
    <Link href="/updates"
      className="inline-flex min-h-[44px] items-center gap-2 text-sm text-muted decoration-[var(--color-accent-2)] underline-offset-2 transition-colors hover:text-ink hover:underline active:text-ink-2">
      <History size={14} aria-hidden="true" />
      บันทึกการอัปเดต ({formatDay(latest)})
    </Link>
  );
}
