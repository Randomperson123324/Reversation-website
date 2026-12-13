import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import PageHeader from "@/components/PageHeader";
import DaysAgo from "@/components/DaysAgo";
import { getUpdates } from "@/lib/githubUpdates";
import { formatDay, formatDayParts } from "@/lib/formatDay";
import { History } from "lucide-react";

export const metadata: Metadata = { title: "บันทึกการอัปเดต | SMC Room Booking" };

export default async function UpdatesPage() {
  const updates = await getUpdates();
  return (
    <div className="min-h-[100dvh]">
      <Navbar />

      <main className="pt-16">
        <div className="wrap wrap--narrow pb-16">
          <PageHeader icon={History} title="บันทึกการอัปเดต" lead="สิ่งที่เปลี่ยนแปลงในระบบจองห้อง เรียงจากล่าสุด" />

          {updates.length === 0 ? (
            <p className="stock p-6 text-muted">ยังไม่มีบันทึกการอัปเดต</p>
          ) : (
            <ol className="space-y-4">
              {updates.map((release, index) => {
                const isLatest = index === 0;
                const { weekday, day, monthYear } = formatDayParts(release.date);
                return (
                  <li
                    key={release.date}
                    className={`stock ${isLatest ? "overflow-hidden outline outline-2 -outline-offset-2 outline-ink" : ""}`}
                  >
                    {isLatest && (
                      <div className="board flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 sm:px-6">
                        <p className="text-lg font-semibold">อัปเดตล่าสุด</p>
                        <DaysAgo date={release.date} />
                      </div>
                    )}
                    <div className="grid grid-cols-1 gap-x-6 gap-y-3 p-4 sm:grid-cols-[8.5rem_minmax(0,1fr)] sm:p-6">
                      <h2 className="sr-only">{formatDay(release.date)}</h2>
                      <p aria-hidden="true" className="flex items-baseline gap-2 sm:block sm:border-r sm:border-rule sm:pr-4">
                        <span className="block text-sm text-muted">{weekday}</span>
                        <span className="fig block text-3xl text-ink">{day}</span>
                        <span className="block text-sm text-muted">{monthYear}</span>
                      </p>
                      <ul className="list-disc space-y-1.5 pl-5 text-ink-2">
                        {release.changes.map((change) => <li key={change} className="break-words">{change}</li>)}
                      </ul>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </main>
    </div>
  );
}
