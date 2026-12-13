"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { TransitionLink, usePageTransition } from "@/components/PageTransition";
import { createClient } from "@/lib/supabase/client";
import { format, startOfMonth, endOfMonth, isSameDay } from "date-fns";
import { th } from "date-fns/locale";
import { Reservation, ROOMS, getRoomTheme, getRoomLabel } from "@/types";
import { getRoomStyle } from "@/lib/roomStyles";
import Navbar from "@/components/Navbar";
import ReserveGuide from "@/components/ReserveGuide";
import UpdateLog from "@/components/UpdateLog";
import SortSelect from "@/components/SortSelect";
import { sortReservations, SortKey, DAY_SORTS } from "@/lib/sortReservations";
import MonthCalendar, { dateTransitionLayoutId } from "@/components/MonthCalendar";
import { Plus, Calendar, BarChart3, UserRoundCheck, HelpCircle } from "lucide-react";

export default function HomePage() {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [currentMonth, setCurrentMonth] = useState<Date>(new Date());
  const [loading, setLoading] = useState(true);
  // This page is built ahead of time, so anything showing today's date waits for the browser.
  // Otherwise the built date and today's differ, React redraws the whole page, and the intro is lost.
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  const [daySort, setDaySort] = useState<SortKey>("date-asc");
  const router = useRouter();
  const supabase = createClient();
  const { beginTransition, isTransitioning } = usePageTransition();

  const fetchReservations = useCallback(async () => {
    setLoading(true);
    const start = format(startOfMonth(currentMonth), "yyyy-MM-dd");
    const end = format(endOfMonth(currentMonth), "yyyy-MM-dd");
    const { data } = await supabase
      .from("reservations")
      .select("*, profiles(department)")
      .eq("status", "confirmed")
      .gte("date", start)
      .lte("date", end)
      .order("start_time");
    setReservations(data || []);
    setLoading(false);
  }, [currentMonth]);

  useEffect(() => { fetchReservations(); }, [fetchReservations]);

  const getDayReservations = (date: Date) =>
    reservations.filter((r) => isSameDay(new Date(r.date + "T00:00:00"), date));

  // Read the bookings once, then look each day cell up, instead of scanning them all per cell.
  const dots = new Map<string, { has601: boolean; has605: boolean }>();
  reservations.forEach((r) => {
    const rooms = r.room_ids || [r.room_id];
    const day = dots.get(r.date) ?? { has601: false, has605: false };
    dots.set(r.date, { has601: day.has601 || rooms.includes("smc-601"), has605: day.has605 || rooms.includes("smc-605") });
  });
  const getDayDots = (date: Date) => dots.get(format(date, "yyyy-MM-dd")) ?? { has601: false, has605: false };

  const selectedDateReservations = sortReservations(getDayReservations(selectedDate), daySort);

  // Monthly stats per room
  const getMonthStats = (roomId: string) => {
    const roomRes = reservations.filter((r) => (r.room_ids || [r.room_id]).includes(roomId));
    const totalHours = roomRes.reduce((acc, r) => {
      const [sh, sm] = r.start_time.split(":").map(Number);
      const [eh, em] = r.end_time.split(":").map(Number);
      return acc + (eh * 60 + em - sh * 60 - sm) / 60;
    }, 0);
    const uniqueDays = new Set(roomRes.map((r) => r.date)).size;
    return { count: roomRes.length, hours: totalHours, days: uniqueDays };
  };

  const share = (count: number) => (reservations.length ? count / reservations.length : 0);
  const figure = (value: number) =>
    loading ? <span className="skeleton inline-block h-9 w-12 rounded-input" /> : value;

  return (
    <div className="min-h-[100dvh]">
      <Navbar />

      <main>
        {/* The desk: welcome and the day's slip on the left, the calendar sheet on the right. */}
        <section className="desk pt-16">
          <div className="wrap grid grid-cols-1 items-start gap-x-10 gap-y-6 py-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:grid-rows-[auto_1fr] lg:py-10">
            <header>
              <Image src="/header-logo.png" alt="SMC Logo" width={176} height={48} className="mb-4 h-12 w-auto object-contain" priority />
              <h1 className="text-ink">
                ยินดีต้อนรับเข้าสู่
                <br />
                ระบบจองห้อง SMC
              </h1>
              <p className="mt-1 text-lg text-muted">Smart Classroom</p>

              <div className="mt-5 flex flex-col gap-2 sm:max-w-md">
                <TransitionLink href="/reserve" label="จองห้องประชุม" icon={Plus} iconSize={20} className="btn btn-ink btn-lg" />
                {/* Tiles with the icon on top on phones, a row of ordinary buttons from 640px. */}
                <div className="grid grid-cols-3 gap-2">
                  <TransitionLink href="/my-reservations" label="การจองของฉัน" icon={UserRoundCheck} iconSize={16} iconClassName="h-6 w-6 sm:h-4 sm:w-4" gapClassName="flex-col gap-1.5 sm:flex-row sm:gap-2" className="btn whitespace-normal px-1 py-3 text-center text-xs min-[360px]:text-sm sm:whitespace-nowrap sm:px-2 sm:py-0" />
                  <TransitionLink href="/all-reservations" label="การจองทั้งหมด" icon={Calendar} iconSize={16} iconClassName="h-6 w-6 sm:h-4 sm:w-4" gapClassName="flex-col gap-1.5 sm:flex-row sm:gap-2" className="btn whitespace-normal px-1 py-3 text-center text-xs min-[360px]:text-sm sm:whitespace-nowrap sm:px-2 sm:py-0" />
                  <TransitionLink href="/statistics" label="สถิติการจอง" icon={BarChart3} iconSize={16} iconClassName="h-6 w-6 sm:h-4 sm:w-4" gapClassName="flex-col gap-1.5 sm:flex-row sm:gap-2" className="btn whitespace-normal px-1 py-3 text-center text-xs min-[360px]:text-sm sm:whitespace-nowrap sm:px-2 sm:py-0" />
                </div>
                <a
                  href="#reserve-guide"
                  onClick={(e) => {
                    e.preventDefault();
                    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
                    document.getElementById("reserve-guide")?.scrollIntoView({ behavior: calm ? "auto" : "smooth" });
                  }}
                  className="btn btn-quiet self-start px-2"
                >
                  <HelpCircle size={16} aria-hidden="true" />
                  ดูวิธีจอง
                </a>
              </div>
            </header>

            {/* Calendar sheet */}
            <div className="stock min-w-0 p-4 sm:p-6 lg:col-start-2 lg:row-span-2 lg:row-start-1">
              {mounted ? (
                <MonthCalendar
                  currentMonth={currentMonth}
                  onMonthChange={setCurrentMonth}
                  selectedDate={selectedDate}
                  onSelectDate={setSelectedDate}
                  onDoubleClickDate={(day) => {
                    if (isTransitioning) return;
                    const href = `/reserve?date=${format(day, "yyyy-MM-dd")}&step=2`;
                    const id = dateTransitionLayoutId(day);
                    const rect = document.querySelector(`[data-date-transition="${id}"]`)?.getBoundingClientRect();
                    beginTransition({ id, href, label: "จองห้องประชุม", icon: Plus, rect });
                    router.push(href);
                  }}
                  enableDateTransition
                  roomy
                  getDayDots={getDayDots}
                />
              ) : (
                // Holds the calendar's space so nothing jumps when it appears.
                <div aria-busy="true" className="skeleton h-[469px] rounded-input min-[390px]:h-[421px] sm:h-[487px] lg:h-[583px]" />
              )}
            </div>

            {/* The selected day's slip. Always the height it has on a day with no
                bookings, so the page doesn't jump; a longer list scrolls inside. */}
            <section className="stock flex h-[282px] min-w-0 flex-col p-4 sm:h-[290px] sm:p-5">
              <div className="flex flex-shrink-0 flex-wrap items-center justify-between gap-2 border-b border-rule pb-2">
                <h2>{mounted ? format(selectedDate, "d MMMM yyyy", { locale: th }) : "\u00a0"}</h2>
                {!loading && selectedDateReservations.length > 1 && (
                  <SortSelect value={daySort} onChange={setDaySort} options={DAY_SORTS} />
                )}
              </div>
              {loading ? (
                <div className="min-h-0 flex-1 space-y-4 overflow-hidden pt-3" aria-busy="true">
                  {[1, 2].map((i) => (
                    <div key={i} className="space-y-2">
                      <div className="skeleton h-4 w-40 rounded-input" />
                      <div className="skeleton h-3 w-24 rounded-input" />
                      <div className="skeleton h-9 w-full rounded-input" />
                    </div>
                  ))}
                </div>
              ) : selectedDateReservations.length === 0 ? (
                <div className="flex min-h-0 flex-1 flex-col items-center justify-center px-4 text-center">
                  <Calendar size={40} aria-hidden="true" className="mx-auto mb-3 text-muted" />
                  <h2 className="mb-1">ไม่พบการจอง</h2>
                  <p className="text-muted">ไม่มีการจองในวันนี้</p>
                </div>
              ) : (
                <ul className="min-h-0 flex-1 overflow-y-auto" tabIndex={0}>
                  {selectedDateReservations.map((res) => {
                    const ids: string[] = res.room_ids?.length ? res.room_ids : res.room_id ? [res.room_id] : [];
                    return (
                      <li key={res.id} className="border-b border-rule py-3 last:border-b-0">
                        <p className="truncate font-medium text-ink">{res.title}</p>
                        {res.department && <p className="text-sm text-muted">สาขา: {res.department}</p>}
                        {res.internal_number && <p className="text-sm text-muted">เบอร์ภายใน: {res.internal_number}</p>}
                        {ids.map((id) => {
                          const style = getRoomStyle(getRoomTheme(id));
                          return (
                            <div key={id} className="mt-2 flex items-start gap-3">
                              <span className={style.badgeBg}>{getRoomLabel(id)}</span>
                              <span className="min-w-0 flex-1">
                                <span className="fig block text-sm leading-7">
                                  {res.start_time.slice(0, 5)}-{res.end_time.slice(0, 5)}
                                </span>
                                {res.description && <span className="line-clamp-2 block text-sm text-ink-2">{res.description}</span>}
                              </span>
                            </div>
                          );
                        })}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>
        </section>

        {/* The month, on the ink board */}
        <section className="board">
          <div className="wrap grid grid-cols-1 gap-8 py-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-10">
            <div>
              <h2>ภาพรวมเดือนนี้</h2>
              <p>{mounted ? format(currentMonth, "MMMM yyyy", { locale: th }) : "\u00a0"}</p>
              <dl className="mt-6 grid grid-cols-2 gap-4">
                <div className="flex flex-col-reverse justify-end">
                  <dt className="text-sm">การจองทั้งหมด</dt>
                  <dd className="fig text-3xl">{figure(reservations.length)}</dd>
                </div>
                <div className="flex flex-col-reverse justify-end">
                  <dt className="text-sm">วันที่มีการจอง</dt>
                  <dd className="fig text-3xl">{figure(new Set(reservations.map((r) => r.date)).size)}</dd>
                </div>
              </dl>
            </div>

            {/* Per-room breakdown */}
            <div className="stock self-start px-4 sm:px-6">
              {ROOMS.map((room) => {
                const stats = getMonthStats(room.id);
                const style = getRoomStyle(getRoomTheme(room.id));
                return (
                  <div key={room.id} className="border-b border-rule py-4 last:border-b-0">
                    {loading ? (
                      <div className="space-y-3" aria-busy="true">
                        <div className="skeleton h-6 w-24 rounded-input" />
                        <div className="skeleton h-2 w-full rounded-input" />
                        <div className="skeleton h-4 w-40 rounded-input" />
                      </div>
                    ) : (
                      <>
                        <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span className={style.badgeBg}>{getRoomLabel(room.id)}</span>
                          <h3>{room.name}</h3>
                          <p className="ml-auto flex gap-4 text-sm text-muted">
                            <span><span className="fig text-ink">{stats.count}</span> ครั้ง</span>
                            <span><span className="fig text-ink">{stats.hours.toFixed(1)}</span> ชม.</span>
                            <span><span className="fig text-ink">{stats.days}</span> วัน</span>
                          </p>
                        </div>
                        <div className="track">
                          <span className={style.dot} style={{ transform: `scaleX(${share(stats.count)})` }} />
                        </div>
                        <p className="mt-2 text-sm text-muted">{Math.round(share(stats.count) * 100)}% ของการจองทั้งหมด</p>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <ReserveGuide />
      </main>

      <footer className="flex flex-col items-center justify-center gap-3 bg-paper-2 px-4 py-8">
        <Image src="/footer-logo.png" alt="SMC Footer Logo" width={180} height={60} className="object-contain" />
        <div className="flex flex-col items-center">
          <p className="text-center text-sm text-muted">หน่วยเทคโนโลยีการศึกษา 1151</p>
          <UpdateLog />
        </div>
      </footer>
    </div>
  );
}
