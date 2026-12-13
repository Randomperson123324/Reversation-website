"use client";

import { useState, useEffect, useCallback, useDeferredValue, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Navbar from "@/components/Navbar";
import MonthCalendar, { dayLayoutId } from "@/components/MonthCalendar";
import ReservationCard from "@/components/ReservationCard";
import SortSelect from "@/components/SortSelect";
import { sortReservations, SortKey, DAY_SORTS } from "@/lib/sortReservations";
import PageHeader from "@/components/PageHeader";
import { createClient } from "@/lib/supabase/client";
import { format, startOfMonth, endOfMonth, subMonths, eachDayOfInterval, isSameDay } from "date-fns";
import { th } from "date-fns/locale";
import { Reservation, EQUIPMENT_OPTIONS, getRoomTheme } from "@/types";
import { getRoomStyle } from "@/lib/roomStyles";
import { exportReservationsToExcel } from "@/lib/exportExcel";
import { StatCardSkeleton, RoomCardSkeleton, BarRowSkeleton, BarChartSkeleton } from "@/components/Skeleton";
import { BarChart3, TrendingUp, BarChart2, Projector, Volume2, CalendarRange, ChevronLeft, ChevronRight, X, FileSpreadsheet } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const ICON_MAP: Record<string, React.ElementType> = { BarChart2, Projector, Volume2 };

type StatsView = "month" | "year";

function StatisticsContent() {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(new Date());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [yearReservations, setYearReservations] = useState<Reservation[]>([]);
  const [yearLoading, setYearLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);
  const [daySort, setDaySort] = useState<SortKey>("date-asc");
  const searchParams = useSearchParams();
  const supabase = createClient();

  // Drop the day summary when the viewed month changes — it's no longer in view.
  useEffect(() => { setSelectedDay(null); }, [selectedMonth]);

  const [view, setView] = useState<StatsView>(searchParams.get("view") === "year" ? "year" : "month");
  useEffect(() => {
    setView(searchParams.get("view") === "year" ? "year" : "month");
  }, [searchParams]);

  // The switch itself responds to the tap at once; the sections follow a moment
  // later, so building the other view never holds up the button.
  const shownView = useDeferredValue(view);

  const switchView = (v: StatsView) => {
    setView(v);
    window.history.replaceState(null, "", `/statistics?view=${v}`);
  };

  useEffect(() => {
    fetchAllReservations();
  }, []);

  const fetchAllReservations = async () => {
    setLoading(true);
    const threeMonthsAgo = format(subMonths(new Date(), 3), "yyyy-MM-dd");
    const { data } = await supabase
      .from("reservations")
      .select("*")
      .eq("status", "confirmed")
      .gte("date", threeMonthsAgo)
      .order("date");
    setReservations(data || []);
    setLoading(false);
  };

  const fetchYearReservations = useCallback(async (year: number) => {
    setYearLoading(true);
    const { data } = await supabase
      .from("reservations")
      .select("*")
      .eq("status", "confirmed")
      .gte("date", `${year}-01-01`)
      .lte("date", `${year}-12-31`)
      .order("date");
    setYearReservations(data || []);
    setYearLoading(false);
  }, []);

  useEffect(() => {
    if (view === "year") fetchYearReservations(selectedYear);
  }, [selectedYear, view, fetchYearReservations]);

  const monthReservations = reservations.filter((r) => {
    const d = new Date(r.date + "T00:00:00");
    return d >= startOfMonth(selectedMonth) && d <= endOfMonth(selectedMonth);
  });

  const getRoom = (roomId: string) =>
    monthReservations.filter((r) => (r.room_ids || [r.room_id]).includes(roomId));

  const room601 = getRoom("smc-601");
  const room605 = getRoom("smc-605");

  const totalHours = (res: Reservation[]) =>
    res.reduce((acc, r) => {
      const [sh, sm] = r.start_time.split(":").map(Number);
      const [eh, em] = r.end_time.split(":").map(Number);
      return acc + (eh * 60 + em - sh * 60 - sm) / 60;
    }, 0);

  // Equipment usage counts
  const equipmentCounts = EQUIPMENT_OPTIONS.map((eq) => ({
    ...eq,
    count: monthReservations.filter((r) => r.equipment?.includes(eq.id)).length,
  }));
  const maxEquipCount = Math.max(...equipmentCounts.map((e) => e.count), 1);

  // Days heatmap
  const days = eachDayOfInterval({
    start: startOfMonth(selectedMonth),
    end: endOfMonth(selectedMonth),
  });

  const dayCounts = new Map<string, number>();
  monthReservations.forEach((r) => dayCounts.set(r.date, (dayCounts.get(r.date) ?? 0) + 1));
  const getDayCount = (date: Date) => dayCounts.get(format(date, "yyyy-MM-dd")) ?? 0;

  const selectedDayReservations = selectedDay
    ? sortReservations(monthReservations.filter((r) => isSameDay(new Date(r.date + "T00:00:00"), selectedDay)), daySort)
    : [];

  const maxDayCount = Math.max(...days.map(getDayCount), 1);

  // Hour distribution
  const hourDistribution = Array.from({ length: 10 }, (_, i) => {
    const hour = 8 + i;
    const label = `${String(hour).padStart(2, "0")}:00`;
    const count = monthReservations.filter((r) => {
      const startH = parseInt(r.start_time.split(":")[0]);
      const endH = parseInt(r.end_time.split(":")[0]);
      return startH <= hour && endH > hour;
    }).length;
    return { label, count };
  });
  const maxHourCount = Math.max(...hourDistribution.map((h) => h.count), 1);

  // Yearly summary
  const yearRoom601 = yearReservations.filter((r) => (r.room_ids || [r.room_id]).includes("smc-601"));
  const yearRoom605 = yearReservations.filter((r) => (r.room_ids || [r.room_id]).includes("smc-605"));
  const yearActiveDays = new Set(yearReservations.map((r) => r.date)).size;

  const monthlyBreakdown = Array.from({ length: 12 }, (_, i) => {
    const count = yearReservations.filter((r) => new Date(r.date + "T00:00:00").getMonth() === i).length;
    const label = format(new Date(selectedYear, i, 1), "MMM", { locale: th });
    return { label, count };
  });
  const maxMonthlyCount = Math.max(...monthlyBreakdown.map((m) => m.count), 1);
  const isCurrentYear = selectedYear >= new Date().getFullYear();

  const Stat = ({ label, value, sublabel }: { label: string; value: string | number; sublabel?: string }) => (
    <div className="min-w-0 p-4 sm:p-6">
      <p className="text-sm font-medium text-ink-2">{label}</p>
      <p className="fig text-3xl text-ink">{value}</p>
      {sublabel && <p className="text-sm text-muted">{sublabel}</p>}
    </div>
  );

  // One room's totals for the month or year shown.
  const roomPanel = (room: string, id: string, res: Reservation[], total: number) => {
    const style = getRoomStyle(getRoomTheme(id));
    const share = total ? res.length / total : 0;
    return (
      <div key={id} className="p-4 sm:p-6">
        <div className="mb-3 flex items-center gap-3">
          <span className={style.badgeBg}>{id === "smc-601" ? "601" : "605"}</span>
          <h3>{room}</h3>
          <span className="ml-auto text-sm text-muted"><span className="fig text-base text-ink">{res.length}</span> ครั้ง</span>
        </div>
        <div className="flex justify-between text-muted">
          <span>ชั่วโมงรวม</span>
          <span className="text-ink"><span className="fig">{totalHours(res).toFixed(1)}</span> ชม.</span>
        </div>
        <div className="flex justify-between text-muted">
          <span>สัดส่วน</span>
          <span className="fig text-ink">{Math.round(share * 100)}%</span>
        </div>
        <div className="track mt-3">
          <span className={style.dot} style={{ transform: `scaleX(${share})` }} />
        </div>
      </div>
    );
  };

  const isCurrentMonth = selectedMonth.getMonth() >= new Date().getMonth() &&
    selectedMonth.getFullYear() >= new Date().getFullYear();

  const statGrid = "stock grid grid-cols-2 divide-rule lg:grid-cols-4 lg:divide-x";
  const roomGrid = "stock grid grid-cols-1 divide-y divide-rule sm:grid-cols-2 sm:divide-x sm:divide-y-0";

  return (
    <div className="min-h-[100dvh]">
      <Navbar />
      <main className="pt-16">
        <div className="wrap space-y-6 pb-16">

          <div className="flex flex-wrap items-end justify-between gap-x-6">
            <PageHeader icon={BarChart3} title="สถิติการจอง" lead="ภาพรวมการใช้งานห้องประชุม SMC" />

            {/* View switch — mirrors the navbar's "สถิติการจอง" dropdown */}
            <div className="groove mb-6 inline-grid grid-cols-2 gap-1">
              {(["month", "year"] as StatsView[]).map((v) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={view === v}
                  onClick={() => switchView(v)}
                  className={`min-h-[40px] whitespace-nowrap rounded-btn px-4 font-medium transition-colors active:bg-paper-3 ${view === v ? "riding text-ink" : "text-muted hover:text-ink"}`}
                >
                  {v === "month" ? "สรุปรายเดือน" : "สรุปรายปี"}
                </button>
              ))}
            </div>
          </div>

          {shownView === "month" && (
          <>

          {/* Month selector */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" onClick={() => setSelectedMonth((m) => subMonths(m, 1))} className="btn">
                <ChevronLeft size={16} aria-hidden="true" />
                เดือนก่อน
              </button>
              <h2 aria-live="polite">{format(selectedMonth, "MMMM yyyy", { locale: th })}</h2>
              <button
                type="button"
                onClick={() => { if (!isCurrentMonth) setSelectedMonth((m) => { const n = new Date(m); n.setMonth(n.getMonth() + 1); return n; }); }}
                disabled={isCurrentMonth}
                className="btn"
              >
                เดือนถัดไป
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => exportReservationsToExcel(monthReservations, `การจอง-${format(selectedMonth, "yyyy-MM")}.xlsx`)}
              disabled={monthReservations.length === 0}
              className="btn btn-ink"
            >
              <FileSpreadsheet size={18} aria-hidden="true" />
              ส่งออกเป็น Excel
            </button>
          </div>

          {/* Totals */}
          <motion.div layout layoutDependency={loading} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }} className={statGrid}>
            {loading ? (
              <>
                <StatCardSkeleton /><StatCardSkeleton /><StatCardSkeleton /><StatCardSkeleton />
              </>
            ) : (
              <>
                <Stat label="การจองทั้งหมด" value={monthReservations.length} sublabel="ครั้ง" />
                <Stat label="ชั่วโมงรวม" value={totalHours(monthReservations).toFixed(1)} sublabel="ชั่วโมง" />
                <Stat label="วันที่มีการจอง" value={new Set(monthReservations.map((r) => r.date)).size} sublabel="วัน" />
                <Stat label="เฉลี่ยต่อวัน" value={
                  new Set(monthReservations.map((r) => r.date)).size > 0
                    ? (monthReservations.length / new Set(monthReservations.map((r) => r.date)).size).toFixed(1)
                    : "0"
                } sublabel="ครั้ง/วัน" />
              </>
            )}
          </motion.div>

          {/* Room comparison */}
          <motion.div layout layoutDependency={loading} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }} className={roomGrid}>
            {loading ? (
              <>
                <RoomCardSkeleton /><RoomCardSkeleton />
              </>
            ) : (
              <>
                {roomPanel("SMC 601", "smc-601", room601, monthReservations.length)}
                {roomPanel("SMC 605", "smc-605", room605, monthReservations.length)}
              </>
            )}
          </motion.div>

          </>
          )}

          {shownView === "year" && (
          <>

          {/* Year selector */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" onClick={() => setSelectedYear((y) => y - 1)} className="btn">
                <ChevronLeft size={16} aria-hidden="true" />
                ปีก่อน
              </button>
              <h2 className="fig" aria-live="polite">{selectedYear}</h2>
              <button
                type="button"
                onClick={() => { if (!isCurrentYear) setSelectedYear((y) => y + 1); }}
                disabled={isCurrentYear}
                className="btn"
              >
                ปีถัดไป
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => exportReservationsToExcel(yearReservations, `การจอง-${selectedYear}.xlsx`)}
              disabled={yearReservations.length === 0}
              className="btn btn-ink"
            >
              <FileSpreadsheet size={18} aria-hidden="true" />
              ส่งออกเป็น Excel
            </button>
          </div>

          {/* Totals */}
          <motion.div layout layoutDependency={yearLoading} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }} className={statGrid}>
            {yearLoading ? (
              <>
                <StatCardSkeleton /><StatCardSkeleton /><StatCardSkeleton /><StatCardSkeleton />
              </>
            ) : (
              <>
                <Stat label="การจองทั้งหมด" value={yearReservations.length} sublabel="ครั้ง" />
                <Stat label="ชั่วโมงรวม" value={totalHours(yearReservations).toFixed(1)} sublabel="ชั่วโมง" />
                <Stat label="วันที่มีการจอง" value={yearActiveDays} sublabel="วัน" />
                <Stat label="เฉลี่ยต่อวัน" value={
                  yearActiveDays > 0 ? (yearReservations.length / yearActiveDays).toFixed(1) : "0"
                } sublabel="ครั้ง/วัน" />
              </>
            )}
          </motion.div>

          {/* Room comparison */}
          <motion.div layout layoutDependency={yearLoading} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }} className={roomGrid}>
            {yearLoading ? (
              <>
                <RoomCardSkeleton /><RoomCardSkeleton />
              </>
            ) : (
              <>
                {roomPanel("SMC 601", "smc-601", yearRoom601, yearReservations.length)}
                {roomPanel("SMC 605", "smc-605", yearRoom605, yearReservations.length)}
              </>
            )}
          </motion.div>

          {/* Monthly breakdown chart */}
          <div className="stock min-w-0 p-4 sm:p-6">
            <h3 className="mb-5 flex items-center gap-2">
              <CalendarRange size={18} aria-hidden="true" />
              การจองรายเดือน
            </h3>
            <motion.div layout layoutDependency={`${yearLoading}-${yearReservations.length === 0}`} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}>
              {yearLoading ? (
                <BarChartSkeleton bars={12} />
              ) : (
                <>
                  <div className="flex h-40 items-end gap-1 sm:gap-2">
                    {monthlyBreakdown.map(({ label, count }) => (
                      <div key={label} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                        <div className="h-28 w-full">
                          <span className="column" style={{ transform: `scaleY(${count / maxMonthlyCount})` }} title={`${count} ครั้ง`} />
                        </div>
                        <span className="whitespace-nowrap text-xs text-muted">{label}</span>
                      </div>
                    ))}
                  </div>
                  {yearReservations.length === 0 && (
                    <p className="py-4 text-center text-sm text-muted">ไม่มีการจองในปีนี้</p>
                  )}
                </>
              )}
            </motion.div>
          </div>

          </>
          )}

          {shownView === "month" && (
          <>

          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
          <div className="min-w-0 space-y-6">

          {/* Equipment usage */}
          <div className="stock min-w-0 p-4 sm:p-6">
            <h3 className="mb-5 flex items-center gap-2">
              <BarChart3 size={18} aria-hidden="true" />
              การใช้อุปกรณ์
            </h3>
            <motion.div layout layoutDependency={`${loading}-${equipmentCounts.every((e) => e.count === 0)}`} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }} className="space-y-3">
              {loading ? (
                <>
                  <BarRowSkeleton /><BarRowSkeleton /><BarRowSkeleton />
                </>
              ) : (
                <>
                  {equipmentCounts.map((eq) => {
                    const IconComp = ICON_MAP[eq.iconName];
                    const pct = maxEquipCount > 0 ? (eq.count / maxEquipCount) * 100 : 0;
                    return (
                      <div key={eq.id} className="flex items-center gap-4">
                        <div className="min-w-0 flex-1">
                          <div className="mb-1 flex items-center justify-between gap-3">
                            <span className="flex items-center gap-2 text-ink-2">
                              {IconComp && <IconComp size={16} aria-hidden="true" />}
                              {eq.label}
                            </span>
                            <span className="text-muted"><span className="fig text-ink">{eq.count}</span> ครั้ง</span>
                          </div>
                          <div className="track">
                            <span className="bar" style={{ transform: `scaleX(${pct / 100})` }} />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {equipmentCounts.every((e) => e.count === 0) && (
                    <p className="py-4 text-center text-sm text-muted">ไม่มีการใช้อุปกรณ์เพิ่มเติมในเดือนนี้</p>
                  )}
                </>
              )}
            </motion.div>
          </div>

          {/* Time distribution */}
          <div className="stock min-w-0 p-4 sm:p-6">
            <h3 className="mb-5 flex items-center gap-2">
              <BarChart3 size={18} aria-hidden="true" />
              การกระจายตามช่วงเวลา
            </h3>
            <motion.div layout layoutDependency={loading} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}>
              {loading ? (
                <BarChartSkeleton bars={10} />
              ) : (
                <>
                  <div className="flex h-40 items-end gap-1 sm:gap-2">
                    {hourDistribution.map(({ label, count }) => (
                      <div key={label} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                        <div className="h-28 w-full">
                          <span className="column" style={{ transform: `scaleY(${count / maxHourCount})` }} title={`${count} ครั้ง`} />
                        </div>
                        <span className="fig text-xs text-muted">{label.slice(0, 2)}</span>
                      </div>
                    ))}
                  </div>
                  <p className="mt-2 text-center text-sm text-muted">ช่วงเวลา (น.)</p>
                </>
              )}
            </motion.div>
          </div>

          </div>

          {/* Calendar heatmap — reuses MonthCalendar in density mode */}
          <div className="stock min-w-0 p-4 sm:p-6">
            <h3 className="mb-5 flex items-center gap-2">
              <TrendingUp size={18} aria-hidden="true" />
              ความหนาแน่นการจองรายวัน
            </h3>
            <MonthCalendar
              currentMonth={selectedMonth}
              onMonthChange={setSelectedMonth}
              showHeader={false}
              selectedDate={selectedDay ?? undefined}
              onSelectDate={(day) => setSelectedDay((prev) => (prev && isSameDay(prev, day) ? null : day))}
              getDayIntensity={(day) => getDayCount(day) / maxDayCount}
              getDayTitle={(day) => `${format(day, "d MMM", { locale: th })}: ${getDayCount(day)} การจอง`}
            />

            {/* Day summary — morphs out of the clicked grid cell into a popup, and shrinks back into it on close. */}
            <AnimatePresence>
              {selectedDay && (
                <motion.div
                  className="fixed inset-0 z-[60] flex items-center justify-center p-4"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setSelectedDay(null)}
                >
                  <div className="absolute inset-0 bg-scrim" />
                  <motion.div
                    layoutId={dayLayoutId(selectedDay)}
                    transition={{ type: "spring", bounce: 0.15, duration: 0.4 }}
                    onClick={(e) => e.stopPropagation()}
                    role="dialog"
                    aria-modal="true"
                    className="relative max-h-[80dvh] w-full max-w-xl overflow-y-auto rounded-card bg-paper-2 p-4 sm:p-6"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="font-display text-xl font-semibold text-ink">
                        {format(selectedDay, "EEEE d MMMM yyyy", { locale: th })}
                      </h4>
                      <button
                        onClick={() => setSelectedDay(null)}
                        type="button"
                        aria-label="ปิด"
                        className="btn btn-quiet btn-icon"
                      >
                        <X size={18} aria-hidden="true" />
                      </button>
                    </div>
                    {selectedDayReservations.length === 0 ? (
                      <p className="py-6 text-center text-sm text-muted">ไม่มีการจองในวันนี้</p>
                    ) : (
                      <div className="space-y-3">
                        {selectedDayReservations.length > 1 && (
                          <div className="flex justify-end">
                            <SortSelect value={daySort} onChange={setDaySort} options={DAY_SORTS} />
                          </div>
                        )}
                        {selectedDayReservations.map((res) => (
                          <ReservationCard key={res.id} res={res} />
                        ))}
                      </div>
                    )}
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          </div>

          </>
          )}

        </div>
      </main>
    </div>
  );
}

export default function StatisticsPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-[100dvh] items-center justify-center">
        <span className="spinner" />
      </div>
    }>
      <StatisticsContent />
    </Suspense>
  );
}
