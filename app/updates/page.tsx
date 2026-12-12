import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import PageHeader from "@/components/PageHeader";
import { CHANGELOG } from "@/lib/changelog";
import { formatDay } from "@/lib/formatDay";
import { History } from "lucide-react";

export const metadata: Metadata = { title: "บันทึกการอัปเดต | SMC Room Booking" };

export default function UpdatesPage() {
  return (
    <div className="min-h-[100dvh]">
      <Navbar />

      <main className="pt-16">
        <div className="wrap wrap--narrow pb-16">
          <PageHeader icon={History} title="บันทึกการอัปเดต" lead="สิ่งที่เปลี่ยนแปลงในระบบจองห้อง เรียงจากล่าสุด" />

          <ol className="space-y-4">
            {CHANGELOG.map((release) => (
              <li key={release.date} className="stock grid grid-cols-1 gap-x-6 gap-y-3 p-4 sm:grid-cols-[11rem_minmax(0,1fr)] sm:p-6">
                <h2 className="text-lg text-ink sm:border-r sm:border-rule sm:pr-4">{formatDay(release.date)}</h2>
                <ul className="list-disc space-y-1.5 pl-5 text-ink-2">
                  {release.changes.map((change) => <li key={change}>{change}</li>)}
                </ul>
              </li>
            ))}
          </ol>
        </div>
      </main>
    </div>
  );
}
