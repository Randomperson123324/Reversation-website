"use client";

import { useEffect, useState } from "react";

const DAY_MS = 86_400_000;
const BKK_DAY = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Bangkok",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function calcDaysAgo(date: string) {
  const today = BKK_DAY.format(new Date());
  const diff = Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${date}T00:00:00Z`)) / DAY_MS);
  return Math.max(0, diff);
}

/** Live count of days since a YYYY-MM-DD release date (Bangkok calendar day). */
export default function DaysAgo({ date }: { date: string }) {
  const [days, setDays] = useState<number | null>(null);

  useEffect(() => {
    const update = () => setDays(calcDaysAgo(date));
    update();
    const timer = setInterval(update, 60_000);
    return () => clearInterval(timer);
  }, [date]);

  if (days === null) {
    return (
      <p aria-hidden="true" className="invisible">
        <span className="fig text-3xl">0</span> วันที่แล้ว
      </p>
    );
  }

  return (
    <p>
      <span className="fig text-3xl">{days.toLocaleString("th-TH")}</span> วันที่แล้ว
      {days === 0 && <span className="ml-2 text-sm opacity-90">(วันนี้)</span>}
    </p>
  );
}
