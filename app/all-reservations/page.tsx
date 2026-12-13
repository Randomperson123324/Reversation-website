"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Navbar from "@/components/Navbar";
import PageHeader from "@/components/PageHeader";
import { createClient } from "@/lib/supabase/client";
import { isBefore } from "date-fns";
import { Reservation } from "@/types";
import { Calendar, Search } from "lucide-react";
import FilterTabs, { ReservationFilter, FILTER_ORDER } from "@/components/FilterTabs";
import ReservationCard from "@/components/ReservationCard";
import SortSelect from "@/components/SortSelect";
import { sortReservations, SortKey, ALL_LIST_SORTS } from "@/lib/sortReservations";
import { useMinute, countdowns } from "@/lib/nextBooking";
import { ReservationCardSkeleton } from "@/components/Skeleton";
import { motion, AnimatePresence } from "framer-motion";

// Slide direction for the content area: 1 = tab moved right, -1 = tab moved left.
// Same technique as the reserve page's step transitions — no opacity fade, content
// slides fully off screen on exit (fast) and the new content bounces into place.
// Used only for filter-tab switches, not for the initial skeleton → real-data swap.
const contentSlideVariants = {
  enter: (dir: number) => ({ x: dir > 0 ? "100%" : "-100%" }),
  center: { x: 0, transition: { type: "spring" as const, stiffness: 500, damping: 36 } },
  exit: (dir: number) => ({ x: dir > 0 ? "-100%" : "100%", transition: { duration: 0.12, ease: "easeIn" as const } }),
};

// Used for the skeleton → real-data swap: no horizontal movement, the outer
// motion.div's `layout` already handles the height expanding/shrinking to fit.
const loadFadeVariants = {
  enter: { opacity: 0 },
  center: { opacity: 1, transition: { duration: 0.25, ease: "easeOut" as const } },
  exit: { opacity: 0, transition: { duration: 0.15, ease: "easeIn" as const } },
};

export default function AllReservationsPage() {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<ReservationFilter>("upcoming");
  const [sort, setSort] = useState<SortKey>("soonest");
  const minute = useMinute();
  const [searchQuery, setSearchQuery] = useState("");
  const filterDirectionRef = useRef(1);
  // True on the render right after `loading` flips to false, so that specific swap
  // uses a fade (height-only) instead of the slide used for filter-tab switches.
  const prevLoadingRef = useRef(true);
  const cameFromLoading = prevLoadingRef.current;
  useEffect(() => { prevLoadingRef.current = loading; });
  const supabase = createClient();

  const handleFilterChange = (f: ReservationFilter) => {
    filterDirectionRef.current = FILTER_ORDER.indexOf(f) > FILTER_ORDER.indexOf(filter) ? 1 : -1;
    setFilter(f);
  };

  useEffect(() => {
    fetchReservations();
  }, []);

  const fetchReservations = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from("reservations")
      .select("*, profiles(full_name, email, avatar_url, department)")
      .order("date", { ascending: false })
      .order("start_time", { ascending: false });

    // Type assertion correctly passing the populated user data
    const formattedData = (data || []).map(r => ({
      ...r,
      user_name: r.profiles?.full_name || r.profiles?.email || "Unknown User",
      user_email: r.profiles?.email || "",
      avatar_url: r.profiles?.avatar_url || null,
      department: r.department || r.profiles?.department || null
    }));

    setReservations(formattedData as any[]);
    setLoading(false);
  }, [supabase]);

  const isPastRes = (r: Reservation) => isBefore(new Date(r.date + "T" + r.end_time), new Date());

  const filteredReservations = sortReservations(reservations, sort).filter((r) => {
    let matchFilter = true;
    if (filter === "upcoming") matchFilter = r.status === "confirmed" && !isPastRes(r);
    if (filter === "past") matchFilter = r.status === "confirmed" && isPastRes(r);
    if (filter === "cancelled") matchFilter = r.status === "cancelled";

    const matchSearch = r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (r.user_name || "").toLowerCase().includes(searchQuery.toLowerCase());

    return matchFilter && matchSearch;
  });

  const soon = countdowns(reservations, minute);

  const filterCounts: Record<ReservationFilter, number> = {
    all: reservations.length,
    upcoming: reservations.filter((r) => r.status === "confirmed" && !isPastRes(r)).length,
    past: reservations.filter((r) => r.status === "confirmed" && isPastRes(r)).length,
    cancelled: reservations.filter((r) => r.status === "cancelled").length,
  };

  return (
    <div className="min-h-[100dvh]">
      <Navbar />

      <main className="pt-16">
        <div className="wrap wrap--narrow pb-16">
          <PageHeader icon={Calendar} title="การจองทั้งหมด" lead="ดูรายการจองห้องประชุมทั้งหมดในระบบ" />

          {/* Controls: Search and Filters */}
          <div className="mb-3 flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={18} aria-hidden="true" />
              <input
                type="text"
                aria-label="ค้นหาชื่อการจอง, ผู้จอง"
                placeholder="ค้นหาชื่อการจอง, ผู้จอง…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="field !pl-10"
              />
            </div>

            <FilterTabs value={filter} onChange={handleFilterChange} counts={filterCounts} />
          </div>
          <div className="mb-6 flex justify-end">
            <SortSelect value={sort} onChange={setSort} options={ALL_LIST_SORTS} />
          </div>

          {/* Content — layout animates the container's height as it swaps
              between skeleton / empty state / real list, and AnimatePresence
              slides the content itself left/right when the filter tab changes. */}
          {/* overflow-x-hidden clips the slide so it never creates a page-wide horizontal
              scrollbar — the slide only crosses within this single container, unlike the
              reserve page's cross-section morph, so clipping here is safe. */}
          <motion.div layout transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }} className="-mx-3 overflow-x-clip px-3 pb-3">
            <AnimatePresence mode="wait" custom={filterDirectionRef.current}>
              {loading ? (
                <motion.div key="loading" variants={loadFadeVariants} initial="enter" animate="center" exit="exit" className="space-y-4 [@media(pointer:coarse)]:will-change-transform">
                  {[1, 2, 3].map((i) => (
                    <ReservationCardSkeleton key={i} />
                  ))}
                </motion.div>
              ) : filteredReservations.length === 0 ? (
                <motion.div key={`empty-${filter}`} custom={filterDirectionRef.current} variants={cameFromLoading ? loadFadeVariants : contentSlideVariants} initial="enter" animate="center" exit="exit" className="stock px-4 py-16 text-center [@media(pointer:coarse)]:will-change-transform">
                  <Calendar size={40} aria-hidden="true" className="mx-auto mb-3 text-muted" />
                  <h2 className="mb-1">ไม่พบการจอง</h2>
                  <p className="text-muted">ไม่มีรายการในหมวดนี้หรือคำค้นหาของคุณ</p>
                </motion.div>
              ) : (
                <motion.div key={`list-${filter}`} custom={filterDirectionRef.current} variants={cameFromLoading ? loadFadeVariants : contentSlideVariants} initial="enter" animate="center" exit="exit" className="space-y-4 [@media(pointer:coarse)]:will-change-transform">
                  {filteredReservations.map((res: any) => (
                    <ReservationCard key={res.id} res={res} showUser countdown={soon.get(res.id)} />
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
