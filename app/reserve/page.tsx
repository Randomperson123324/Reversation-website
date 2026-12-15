"use client";

import { useState, useEffect, useCallback, useRef, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Navbar from "@/components/Navbar";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import {
  format, isSameDay,
  startOfMonth, endOfMonth,
} from "date-fns";
import { th } from "date-fns/locale";
import { ROOMS, TIME_OPTIONS, EQUIPMENT_OPTIONS, Equipment, Reservation, getRoomTheme } from "@/types";
import { getRoomStyle } from "@/lib/roomStyles";
import MonthCalendar from "@/components/MonthCalendar";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import Expand from "@/components/Expand";
import {
  Calendar, Clock, Users, ChevronLeft, ChevronRight, CheckCircle,
  BarChart2, Projector, Volume2, Wrench,
  Phone, GraduationCap, User, FileText, X, CircleAlert, DoorOpen, UserRoundCheck,
} from "lucide-react";
import SortSelect from "@/components/SortSelect";
import Dropdown from "@/components/Dropdown";
import { sortReservations, SortKey, SLOT_SORTS } from "@/lib/sortReservations";
import BookingStamped, { BookedSlip } from "@/components/BookingStamped";
import { usePageTransition } from "@/components/PageTransition";

const ICON_MAP: Record<string, React.ElementType> = { BarChart2, Projector, Volume2 };

const DEPARTMENTS = [
  "สาขาวิชาการพยาบาลผู้ใหญ่และผู้สูงอายุ",
  "สาขาวิชาการพยาบาลอนามัยชุมชน",
  "สาขาวิชาการพยาบาลจิตเวชและสุขภาพจิต",
  "สาขาวิชาการพยาบาลเด็ก",
  "สาขาวิชาการพยาบาลมารดา ทารก และการผดุงครรภ์",
  "สาขาวิชาการพยาบาลพื้นฐานและบริหารการพยาบาล",
  "อื่นๆ",
];

// All tappable slots — 07:00 to 18:00 (18:00 acts as end-only)
const ALL_SLOTS = TIME_OPTIONS; // 07:00 … 18:00

// Per-room time selection state
type RoomTime = { start: string; end: string; tapStart: string | null };
const emptyRoomTime = (): RoomTime => ({ start: "", end: "", tapStart: null });

/** Shared between the step row and the screen-reader heading — one source of truth for the labels. */
const STEPS = [
  { n: 1, label: "เลือกวันที่" },
  { n: 2, label: "ห้อง & เวลา" },
  { n: 3, label: "อุปกรณ์" },
  { n: 4, label: "รายละเอียด" },
];

/** Slide direction for the step content card: 1 = forward (next), -1 = backward (back).
    No opacity fade — the old step slides fully off screen fast, then the new one
    bounces into place, each with its own transition rather than one shared curve. */
const stepSlideVariants = {
  enter: (dir: number) => ({ x: dir > 0 ? "100%" : "-100%" }),
  center: { x: 0, transition: { type: "spring" as const, stiffness: 500, damping: 36 } },
  exit: (dir: number) => ({ x: dir > 0 ? "-100%" : "100%", transition: { duration: 0.12, ease: "easeIn" as const } }),
};

// Slot grid for one room
function RoomSlotGrid({
  roomTime, onTap, isSlotBooked, reservations,
}: {
  roomTime: RoomTime;
  onTap: (slot: string) => void;
  isSlotBooked: (slot: string) => boolean;
  reservations: Reservation[];
}) {
  const [sort, setSort] = useState<SortKey>("date-asc");
  const slotClass = (slot: string) => {
    const booked = isSlotBooked(slot);
    if (booked) return "bg-paper-3 text-muted line-through cursor-not-allowed";
    const inRange = roomTime.start && roomTime.end && slot >= roomTime.start && slot <= roomTime.end;
    const isPending = roomTime.tapStart === slot;
    if (isPending) return "riding text-ink outline outline-2 -outline-offset-2 outline-ink";
    if (inRange) return "board";
    if (slot === "18:00" && !roomTime.tapStart && !roomTime.start) return "border border-dashed border-rule-2 text-muted cursor-not-allowed";
    return "riding text-ink cursor-pointer hover:-translate-y-px active:translate-y-px";
  };

  return (
    <div className="space-y-3 pt-1">
      {/* Hint */}
      <p className="flex items-center gap-2 text-sm font-medium text-ink-2" aria-live="polite">
        <Clock size={14} aria-hidden="true" />
        {!roomTime.tapStart && !roomTime.start
          ? "แตะเวลาเริ่มต้น"
          : roomTime.tapStart
            ? `เริ่ม ${roomTime.tapStart} น. แตะเวลาสิ้นสุด`
            : `${roomTime.start}-${roomTime.end} น.`}
      </p>

      {/* Slots: 07:00–17:00 are start slots; 18:00 is end-only */}
      <div className="groove grid grid-cols-4 gap-1.5 p-1.5 sm:grid-cols-6">
        {ALL_SLOTS.map((slot) => (
          <button key={slot} type="button"
            disabled={isSlotBooked(slot) || (slot === "18:00" && !roomTime.tapStart && !roomTime.start)}
            onClick={() => onTap(slot)}
            className={`fig min-h-[44px] select-none rounded-btn text-sm transition-transform ${slotClass(slot)}`}>
            {slot}
          </button>
        ))}
      </div>

      {/* Existing bookings */}
      {reservations.length > 1 && (
        <div className="flex justify-end">
          <SortSelect value={sort} onChange={setSort} options={SLOT_SORTS} />
        </div>
      )}
      {reservations.length > 0 && (
        <ul>
          {sortReservations(reservations, sort).map((r) => (
            <li key={r.id} className="flex items-center gap-3 border-t border-rule py-2 text-sm">
              <span className="fig flex-shrink-0 text-ink">{r.start_time.slice(0, 5)}-{r.end_time.slice(0, 5)} น.</span>
              <span className="truncate text-muted">{r.title}</span>
            </li>
          ))}
        </ul>
      )}

      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-sm text-muted">
        <span className="flex items-center gap-2"><span className="riding inline-block h-4 w-4" />ว่าง</span>
        <span className="flex items-center gap-2"><span className="riding inline-block h-4 w-4 outline outline-2 -outline-offset-2 outline-ink" />เวลาเริ่ม</span>
        <span className="flex items-center gap-2"><span className="board inline-block h-4 w-4 rounded-input" />ช่วงที่เลือก</span>
        <span className="flex items-center gap-2"><span className="inline-block h-4 w-4 rounded-input border border-rule-2 bg-paper-3" />ถูกจอง</span>
      </div>
    </div>
  );
}

// Shared foot of every step: Back on the left, the step's main action on the
// right, and above them any reason the step can't move on yet.
function StepFooter({
  onBack, backDisabled, error, children,
}: {
  onBack?: () => void;
  backDisabled?: boolean;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <AnimatePresence initial={false}>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          >
            <p role="alert" className="mt-6 flex items-start gap-2 rounded-input border border-error px-4 py-3 text-sm font-medium text-error">
              <CircleAlert size={16} aria-hidden="true" className="mt-0.5 flex-shrink-0" />
              {error}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="mt-8 flex items-center justify-between gap-3">
        {onBack ? (
          <button type="button" onClick={onBack} disabled={backDisabled} data-enter-native className="btn btn-quiet btn-lg">
            <ChevronLeft size={18} aria-hidden="true" /> ย้อนกลับ
          </button>
        ) : <span />}
        <div className="flex items-center gap-3">{children}</div>
      </div>
    </>
  );
}

// Next, with a hint for keyboard users that Enter does the same (hidden on
// touch-sized screens).
function NextButton({ onClick }: { onClick: () => void }) {
  return (
    <>
      <span className="hidden items-center gap-2 text-sm text-muted md:inline-flex">
        <kbd className="rounded-input border border-rule-2 px-2 font-mono text-sm">Enter</kbd>
        ไปต่อ
      </span>
      <button type="button" onClick={onClick} className="btn btn-ink btn-lg">
        ถัดไป <ChevronRight size={18} aria-hidden="true" />
      </button>
    </>
  );
}

// A field's error, appearing under it.
function ErrorText({ message }: { message?: string }) {
  return (
    <AnimatePresence initial={false}>
      {message && (
        <motion.p
          role="alert"
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="pt-1.5 text-sm font-medium text-error"
        >
          {message}
        </motion.p>
      )}
    </AnimatePresence>
  );
}

function ReserveContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = createClient();

  const [user, setUser] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [step, setStep] = useState(() => {
    const s = searchParams.get("step");
    return s === "2" ? 2 : 1;
  });
  // Tracks which way the step content should slide: 1 = forward, -1 = backward.
  const [stepDirection, setStepDirection] = useState(1);
  const goToStep = (n: number) => {
    setStepDirection(n > step ? 1 : -1);
    setStep(n);
    setStepError("");
  };
  // Why the current step can't move on yet, shown above its footer.
  const [stepError, setStepError] = useState("");

  // Step 1
  const [selectedDate, setSelectedDate] = useState<Date>(() => {
    const d = searchParams.get("date");
    return d ? new Date(d + "T00:00:00") : new Date();
  });
  const [currentMonth, setCurrentMonth] = useState<Date>(() => {
    const d = searchParams.get("date");
    return d ? new Date(d + "T00:00:00") : new Date();
  });
  const [monthReservations, setMonthReservations] = useState<Reservation[]>([]);

  // Step 2 — per-room selection
  const [allDayReservations, setAllDayReservations] = useState<Reservation[]>([]);
  // Which room card is currently open/expanded (only one at a time)
  const [expandedRooms, setExpandedRooms] = useState<Set<string>>(new Set(["smc-601", "smc-605"]));
  // Per-room time state: roomId → { start, end, tapStart }
  const [roomTimes, setRoomTimes] = useState<Record<string, RoomTime>>({
    "smc-601": emptyRoomTime(),
    "smc-605": emptyRoomTime(),
  });

  // Step 3
  const [selectedEquipment, setSelectedEquipment] = useState<Equipment[]>([]);

  // Step 4
  const [department, setDepartment] = useState("");
  const [phoneInternal, setPhoneInternal] = useState("");
  const [instructorName, setInstructorName] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ department?: string; instructorName?: string }>({});

  // Step 5: the booking went through. What was sent, for the stamped slip.
  const [booked, setBooked] = useState<BookedSlip | null>(null);
  const calm = useReducedMotion();
  // How many step boxes have inked in, left to right, once the booking is done.
  const [inked, setInked] = useState(0);
  useEffect(() => {
    if (step !== 5) return setInked(0);
    if (calm) return setInked(STEPS.length);
    const timers = STEPS.map((_, i) => setTimeout(() => setInked(i + 1), 140 + i * 70));
    return () => timers.forEach(clearTimeout);
  }, [step, calm]);
  const { beginTransition } = usePageTransition();
  // The countdown and the button can both ask to leave; only the first one counts.
  const leaving = useRef(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
      setAuthLoading(false);
    });
  }, []);

  // Month dots
  const fetchMonthReservations = useCallback(async () => {
    const start = format(startOfMonth(currentMonth), "yyyy-MM-dd");
    const end = format(endOfMonth(currentMonth), "yyyy-MM-dd");
    const { data } = await supabase.from("reservations").select("*")
      .eq("status", "confirmed").gte("date", start).lte("date", end);
    setMonthReservations(data || []);
  }, [currentMonth]);

  useEffect(() => { fetchMonthReservations(); }, [fetchMonthReservations]);

  // Day reservations
  const fetchDayReservations = useCallback(async () => {
    const { data } = await supabase.from("reservations").select("*")
      .eq("status", "confirmed").eq("date", format(selectedDate, "yyyy-MM-dd"));
    setAllDayReservations(data || []);
  }, [selectedDate]);

  useEffect(() => { if (step >= 2) fetchDayReservations(); }, [fetchDayReservations, step]);

  // Calendar
  // Read the bookings once, then look each day cell up, instead of scanning them all per cell.
  const dots = new Map<string, { has601: boolean; has605: boolean }>();
  monthReservations.forEach((r) => {
    const rooms = r.room_ids || [r.room_id];
    const day = dots.get(r.date) ?? { has601: false, has605: false };
    dots.set(r.date, { has601: day.has601 || rooms.includes("smc-601"), has605: day.has605 || rooms.includes("smc-605") });
  });
  const getDayDots = (date: Date) => dots.get(format(date, "yyyy-MM-dd")) ?? { has601: false, has605: false };

  // Room helpers
  const getRoomReservations = (roomId: string) =>
    allDayReservations.filter((r) => (r.room_ids || [r.room_id]).includes(roomId));

  const isSlotBooked = (roomId: string, slot: string) => {
    return getRoomReservations(roomId).some(
      (r) => slot >= r.start_time.slice(0, 5) && slot <= r.end_time.slice(0, 5)
    );
  };

  const toggleExpand = (roomId: string) => {
    setExpandedRooms((prev) => {
      const next = new Set(prev);
      if (next.has(roomId)) next.delete(roomId); else next.add(roomId);
      return next;
    });
    if (!roomTimes[roomId]) {
      setRoomTimes((prev) => ({ ...prev, [roomId]: emptyRoomTime() }));
    }
  };

  // A new time choice answers whatever the step error asked for.
  useEffect(() => { setStepError(""); }, [roomTimes]);

  const clearRoom = (roomId: string) => {
    setRoomTimes((prev) => ({ ...prev, [roomId]: emptyRoomTime() }));
    setExpandedRooms((prev) => { const next = new Set(prev); next.delete(roomId); return next; });
  };

  const handleSlotTap = (roomId: string, slot: string) => {
    const rt = roomTimes[roomId] || emptyRoomTime();

    if (!rt.tapStart) {
      // 18:00 can't be a start time
      if (slot === "18:00") return;
      if (isSlotBooked(roomId, slot)) return;
      // First tap → set start
      setRoomTimes((prev) => ({ ...prev, [roomId]: { start: slot, end: "", tapStart: slot } }));
    } else {
      // Second tap → end time
      // Must be after start
      if (slot <= rt.tapStart) {
        // Tapped same or earlier — restart from this slot
        if (slot === "18:00") return;
        if (isSlotBooked(roomId, slot)) return;
        setRoomTimes((prev) => ({ ...prev, [roomId]: { start: slot, end: "", tapStart: slot } }));
        return;
      }
      const s = rt.tapStart;
      const e = slot; // end time is exactly the tapped slot
      const eIdx = TIME_OPTIONS.indexOf(e);

      // Check no booked slot in range [s, e) — slots the booking occupies
      const sIdx = TIME_OPTIONS.indexOf(s);
      const range = TIME_OPTIONS.slice(sIdx, eIdx);
      if (range.some((sl) => isSlotBooked(roomId, sl))) {
        toast.error("มีการจองในช่วงเวลาที่เลือก กรุณาเลือกใหม่");
        setRoomTimes((prev) => ({ ...prev, [roomId]: emptyRoomTime() }));
        return;
      }
      setRoomTimes((prev) => ({ ...prev, [roomId]: { start: s, end: e, tapStart: null } }));
      // Auto-collapse after confirming
      setExpandedRooms((prev) => { const next = new Set(prev); next.delete(roomId); return next; });
    }
  };

  const toggleEquipment = (eq: Equipment) => {
    setSelectedEquipment((prev) => prev.includes(eq) ? prev.filter((e) => e !== eq) : [...prev, eq]);
  };

  // Rooms that have a fully confirmed time (independent of expand state)
  const confirmedRooms = ROOMS.map((r) => r.id).filter((id) => {
    const rt = roomTimes[id];
    return rt?.start && rt?.end && !rt?.tapStart;
  });

  // Any room mid-tap?
  const anyPending = Object.values(roomTimes).some((rt) => rt?.tapStart);

  const handleSubmit = async () => {
    const errors = {
      department: department.trim() ? undefined : "กรุณาเลือกสาขาวิชา",
      instructorName: instructorName.trim() ? undefined : "กรุณากรอกชื่อผู้สอน",
    };
    setFieldErrors(errors);
    if (errors.department || errors.instructorName) return;

    setSubmitting(true);

    // Insert one record per room so each keeps its own start/end time
    const rows = confirmedRooms.map((roomId) => ({
      user_id: user.id,
      room_ids: [roomId],
      date: format(selectedDate, "yyyy-MM-dd"),
      start_time: roomTimes[roomId].start,
      end_time: roomTimes[roomId].end,
      title: instructorName.trim(),
      department: department || null,
      internal_number: phoneInternal || null,
      description: description || null,
      equipment: selectedEquipment,
      status: "confirmed",
    }));

    const { error } = await supabase.from("reservations").insert(rows);

    if (error) toast.error("เกิดข้อผิดพลาด: " + error.message);
    else {
      setBooked({
        date: selectedDate,
        title: instructorName.trim(),
        department,
        equipment: selectedEquipment,
        rooms: confirmedRooms.map((id) => ({
          id, name: ROOMS.find((r) => r.id === id)?.name ?? id, start: roomTimes[id].start, end: roomTimes[id].end,
        })),
      });
      leaving.current = false;
      goToStep(5);
    }
    setSubmitting(false);
  };

  // After the stamp: on to My Reservations with the site's page transition.
  const openMine = () => {
    if (leaving.current) return;
    leaving.current = true;
    beginTransition({ id: null, href: "/my-reservations", label: "การจองของฉัน", icon: UserRoundCheck });
    router.push("/my-reservations");
  };

  // Another booking: rooms, equipment and the note start empty; who is booking stays filled in.
  // The month is read again so the time just booked shows as taken.
  const bookAgain = () => {
    setRoomTimes({ "smc-601": emptyRoomTime(), "smc-605": emptyRoomTime() });
    setExpandedRooms(new Set(["smc-601", "smc-605"]));
    setSelectedEquipment([]);
    setDescription("");
    setFieldErrors({});
    setBooked(null);
    fetchMonthReservations();
    setStepDirection(1);
    setStep(1);
    setStepError("");
  };

  // Moves to the next step, or says what is still missing.
  const tryNext = () => {
    if (step === 2) {
      const pendingRoom = ROOMS.find((r) => roomTimes[r.id]?.tapStart);
      if (pendingRoom) return setStepError(`เลือกเวลาสิ้นสุดของ${pendingRoom.name}ให้เสร็จก่อน`);
      if (confirmedRooms.length === 0) return setStepError("กรุณาเลือกเวลาอย่างน้อย 1 ห้อง");
    }
    if (step < 4) goToStep(step + 1);
  };

  // Enter moves on from anywhere on the page. The latest handler sits in a ref
  // so the one document listener always sees the current step and form.
  const enterRef = useRef<(event: KeyboardEvent) => void>();
  enterRef.current = (event) => {
    if (event.key !== "Enter" || event.defaultPrevented || event.isComposing) return;
    if (event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) return;
    // The last step books the room, which stays a deliberate click.
    if (authLoading || step === 4 || submitting) return;
    // Enter keeps its own meaning in text areas, selects, the navbar, and on
    // controls marked data-enter-native (Back, room toggles, dropdowns).
    const target = event.target as HTMLElement;
    if (target.closest("textarea, select, nav, [role=option], [data-enter-native]")) return;
    // Also stops Enter from re-clicking a focused day, slot or equipment tile.
    event.preventDefault();
    // Once booked, Enter skips the wait.
    if (step === 5) return openMine();
    tryNext();
  };
  useEffect(() => {
    const listener = (event: KeyboardEvent) => enterRef.current?.(event);
    document.addEventListener("keydown", listener);
    return () => document.removeEventListener("keydown", listener);
  }, []);

  if (authLoading) return (
    <div className="flex min-h-[100dvh] items-center justify-center">
      <span className="spinner" />
    </div>
  );

  return (
    <div className="min-h-[100dvh]">
      <Navbar />

      <main className="pt-16">
      <div className="wrap wrap--narrow pb-6 pt-10">
          {/* Visually-hidden heading for a11y — the visible row below isn't a real <h1> since all 4 steps share one line. */}
          <h1 className="sr-only">{step === 5 ? "จองห้องสำเร็จ" : STEPS.find((s) => s.n === step)?.label}</h1>

          {/* Desktop/tablet (sm+): every step on one line. Each item keeps the same DOM
              node across steps, so framer-motion's `layout` prop animates the change
              as the current step grows and the rest shrink. */}
          <div className="scrollbar-hide hidden flex-nowrap items-center gap-3 overflow-x-auto py-1 sm:flex">
            {STEPS.map(({ n, label }, i, arr) => {
              const isCurrent = step === n;
              const done = step > n;
              return (
                <div key={n} className="flex items-center gap-3">
                  <motion.div
                    layout
                    layoutDependency={step}
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    className={`fig flex flex-shrink-0 items-center justify-center rounded-btn border-[1.5px] ${isCurrent
                      ? "board h-11 w-11 border-ink text-xl"
                      : step === 5 && inked > i
                        ? "step-ink board h-8 w-8 border-ink text-sm"
                        : done
                          ? "h-8 w-8 border-ink text-sm text-ink"
                          : "h-8 w-8 border-rule-2 text-sm text-muted"
                      }`}
                  >
                    {done ? <CheckCircle size={16} aria-hidden="true" /> : n}
                  </motion.div>
                  <motion.div
                    layout
                    layoutDependency={step}
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    className={`whitespace-nowrap font-display ${isCurrent
                      ? "text-2xl font-semibold text-ink"
                      : `text-base font-medium ${done ? "text-ink-2" : "text-muted"}`
                      }`}
                  >
                    {label}
                  </motion.div>
                  {i < arr.length - 1 && (
                    <div className={`h-px w-6 ${step > n ? "bg-ink" : "bg-rule-2"}`} />
                  )}
                </div>
              );
            })}
          </div>

          {/* Mobile (below sm): steps stack top to bottom with a connecting line. */}
          <div className="flex flex-col sm:hidden">
            {STEPS.map(({ n, label }, i, arr) => {
              const isCurrent = step === n;
              const done = step > n;
              return (
                <div key={n} className="flex gap-3">
                  <div className="flex w-10 flex-col items-center">
                    <motion.div
                      layout
                      layoutDependency={step}
                      transition={{ type: "spring", stiffness: 300, damping: 30 }}
                      className={`fig flex flex-shrink-0 items-center justify-center rounded-btn border-[1.5px] ${isCurrent
                        ? "board h-10 w-10 border-ink text-lg"
                        : step === 5 && inked > i
                          ? "step-ink board h-8 w-8 border-ink text-sm"
                          : done
                            ? "h-8 w-8 border-ink text-sm text-ink"
                            : "h-8 w-8 border-rule-2 text-sm text-muted"
                        }`}
                    >
                      {done ? <CheckCircle size={16} aria-hidden="true" /> : n}
                    </motion.div>
                    {i < arr.length - 1 && (
                      <div className={`min-h-[0.75rem] w-px flex-1 ${step > n ? "bg-ink" : "bg-rule-2"}`} />
                    )}
                  </div>
                  <motion.div
                    layout
                    layoutDependency={step}
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    className={`pb-3 pt-1 font-display ${isCurrent
                      ? "text-xl font-semibold text-ink"
                      : `text-base font-medium ${done ? "text-ink-2" : "text-muted"}`
                      }`}
                  >
                    {label}
                  </motion.div>
                </div>
              );
            })}
          </div>
      </div>

      <div className="wrap wrap--narrow pb-16">
        <p className={`mb-4 text-muted ${step === 5 ? "invisible" : ""}`}>กรอกข้อมูลทีละขั้นตอนเพื่อจองห้องประชุม</p>

        {/* Clips the sideways slide without clipping the sheet's shadow. */}
        <div className="-mx-3 overflow-x-clip px-3 pb-4">
        <AnimatePresence mode="wait" custom={stepDirection}>
        {/* ═══ STEP 1: Calendar ═══ */}
        {step === 1 && (
          <motion.div key="step-1" custom={stepDirection} variants={stepSlideVariants}
            initial="enter" animate="center" exit="exit"
            // Day cells are square and grow with the width, so the whole card is
            // capped at about the home page calendar's size instead of filling the page.
            className="[@media(pointer:coarse)]:will-change-transform stock mx-auto max-w-2xl p-4 sm:p-6">
            <h2 className="mb-4 flex items-center gap-2">
              <Calendar size={20} aria-hidden="true" /> เลือกวันที่ต้องการจอง
            </h2>

            <MonthCalendar
              currentMonth={currentMonth}
              onMonthChange={setCurrentMonth}
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              onDoubleClickDate={(day) => { setSelectedDate(day); goToStep(2); }}
              getDayDots={getDayDots}
              disablePast
            />

            <p className="mt-4 text-lg font-medium text-ink" aria-live="polite">{format(selectedDate, "EEEE d MMMM yyyy", { locale: th })}</p>

            <StepFooter error={stepError}>
              <NextButton onClick={tryNext} />
            </StepFooter>
          </motion.div>
        )}

        {/* ═══ STEP 2: Rooms & Time ═══ */}
        {step === 2 && (
          <motion.div key="step-2" custom={stepDirection} variants={stepSlideVariants}
            initial="enter" animate="center" exit="exit"
            className="[@media(pointer:coarse)]:will-change-transform stock p-4 sm:p-6">
            <div className="mb-1 flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2">
                <DoorOpen size={20} aria-hidden="true" /> เลือกห้องและเวลา
              </h2>
              <span className="tag">
                {format(selectedDate, "EEEE d MMMM yyyy", { locale: th })}
              </span>
            </div>
            <p className="mb-4 text-sm text-muted">คลิกที่ห้องเพื่อดูช่วงเวลาว่างและเลือกเวลา</p>

            <div>
              {ROOMS.map((room) => {
                const isExpanded = expandedRooms.has(room.id);
                const rt = roomTimes[room.id] || emptyRoomTime();
                // Confirmed = has a valid time set (regardless of expand state)
                const isConfirmed = !!(rt.start && rt.end && !rt.tapStart);
                const roomRes = getRoomReservations(room.id);
                const style = getRoomStyle(getRoomTheme(room.id));

                return (
                  <div key={room.id} className={`border-t ${isConfirmed ? "border-ink" : "border-rule"}`}>
                    {/* Room header — always visible, click to expand */}
                    <div className="flex items-center gap-2">
                      <button type="button" data-enter-native aria-expanded={isExpanded} onClick={() => toggleExpand(room.id)}
                        className="flex min-w-0 flex-1 items-center justify-between gap-3 rounded-btn py-4 text-left transition-colors hover:bg-paper-2 active:bg-paper-3">
                        <span className="flex min-w-0 items-center gap-3">
                          <span className={style.badgeBg}>{room.id === "smc-601" ? "601" : "605"}</span>
                          <span className="min-w-0">
                            <span className="block font-display text-lg font-semibold text-ink">{room.name}</span>
                            <span className="flex flex-wrap items-center gap-2 text-sm text-muted">
                              <Users size={14} aria-hidden="true" /> {room.capacity} คน, {room.description}
                            </span>
                          </span>
                        </span>
                        {isConfirmed
                          ? <span className="fig flex-shrink-0 whitespace-nowrap text-sm text-ink">{rt.start}-{rt.end} น.</span>
                          : <ChevronRight size={20} aria-hidden="true" className={`flex-shrink-0 text-muted transition-transform duration-short ${isExpanded ? "rotate-90" : ""}`} />}
                      </button>
                      {isConfirmed && (
                        <button type="button" data-enter-native aria-label={`ล้างเวลา${room.name}`} onClick={(e) => { e.stopPropagation(); clearRoom(room.id); }}
                          className="btn btn-quiet btn-icon">
                          <X size={16} aria-hidden="true" />
                        </button>
                      )}
                    </div>

                    {/* Slot grid: rooms already open don't animate in with the step. */}
                    <AnimatePresence initial={false}>
                      {isExpanded && (
                        <Expand>
                          <div className="pb-5">
                            <RoomSlotGrid
                              roomTime={rt}
                              onTap={(slot) => handleSlotTap(room.id, slot)}
                              isSlotBooked={(slot) => isSlotBooked(room.id, slot)}
                              reservations={roomRes}
                            />
                          </div>
                        </Expand>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>

            <StepFooter onBack={() => goToStep(1)} error={stepError}>
              <NextButton onClick={tryNext} />
            </StepFooter>
          </motion.div>
        )}

        {/* ═══ STEP 3: Equipment ═══ */}
        {step === 3 && (
          <motion.div key="step-3" custom={stepDirection} variants={stepSlideVariants}
            initial="enter" animate="center" exit="exit"
            className="[@media(pointer:coarse)]:will-change-transform stock p-4 sm:p-6">
            <h2 className="mb-1 flex items-center gap-2">
              <Wrench size={20} aria-hidden="true" /> อุปกรณ์ที่ต้องการ
            </h2>
            <p className="mb-6 text-sm text-muted">เลือกได้มากกว่า 1 รายการ (ไม่บังคับ)</p>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {EQUIPMENT_OPTIONS.map((eq) => {
                const active = selectedEquipment.includes(eq.id);
                const IconComp = ICON_MAP[eq.iconName];
                return (
                  <button key={eq.id} type="button" aria-pressed={active} onClick={() => toggleEquipment(eq.id)}
                    className={`btn min-h-[52px] justify-start px-4 ${active ? "btn-ink" : ""}`}>
                    {IconComp && <IconComp size={20} aria-hidden="true" />}
                    <span className="flex-1 text-left">{eq.label}</span>
                    {active && <CheckCircle size={18} aria-hidden="true" />}
                  </button>
                );
              })}
            </div>

            <StepFooter onBack={() => goToStep(2)} error={stepError}>
              <NextButton onClick={tryNext} />
            </StepFooter>
          </motion.div>
        )}

        {/* ═══ STEP 4: Details ═══ */}
        {step === 4 && (
          <motion.div key="step-4" custom={stepDirection} variants={stepSlideVariants}
            initial="enter" animate="center" exit="exit"
            className="[@media(pointer:coarse)]:will-change-transform stock p-4 sm:p-6">
            <h2 className="mb-5 flex items-center gap-2">
              <FileText size={20} aria-hidden="true" /> รายละเอียดการจอง
            </h2>

            <div className="space-y-5">
              <div>
                <label id="department-label" htmlFor="department" className="mb-1 block text-sm font-medium text-ink-2">
                  <GraduationCap size={16} aria-hidden="true" className="mr-1.5 inline text-muted" />
                  สาขาวิชา <span className="text-error">*</span>
                </label>
                <Dropdown id="department" labelledBy="department-label" value={department}
                  onChange={(d) => { setDepartment(d); setFieldErrors((f) => ({ ...f, department: undefined })); }}
                  options={DEPARTMENTS.map((d) => ({ value: d, label: d }))}
                  placeholder="เลือกสาขาวิชา"
                  invalid={!!fieldErrors.department} />
                <ErrorText message={fieldErrors.department} />
              </div>

              <div>
                <label htmlFor="phoneInternal" className="mb-1 block text-sm font-medium text-ink-2">
                  <Phone size={16} aria-hidden="true" className="mr-1.5 inline text-muted" />
                  เบอร์ติดต่อภายใน
                  <span className="ml-1.5 text-muted">(ไม่บังคับ)</span>
                </label>
                <input id="phoneInternal" type="text" value={phoneInternal} onChange={(e) => setPhoneInternal(e.target.value)}
                  placeholder="เช่น 1234" className="field" maxLength={10} />
              </div>

              <div>
                <label htmlFor="instructorName" className="mb-1 block text-sm font-medium text-ink-2">
                  <User size={16} aria-hidden="true" className="mr-1.5 inline text-muted" />
                  ชื่อผู้สอน <span className="text-error">*</span>
                </label>
                <input id="instructorName" type="text" value={instructorName}
                  onChange={(e) => { setInstructorName(e.target.value); setFieldErrors((f) => ({ ...f, instructorName: undefined })); }}
                  aria-invalid={!!fieldErrors.instructorName}
                  placeholder="กรอกชื่อ-นามสกุล ผู้สอน" maxLength={100}
                  className="field" />
                <ErrorText message={fieldErrors.instructorName} />
              </div>

              <div>
                <label htmlFor="description" className="mb-1 block text-sm font-medium text-ink-2">
                  หมายเหตุ <span className="ml-1.5 text-muted">(ไม่บังคับ)</span>
                </label>
                <textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)}
                  placeholder="รายละเอียดเพิ่มเติม…" rows={3}
                  className="field resize-none" maxLength={500} />
              </div>
            </div>

            {/* Summary */}
            <div className="mt-6 border-t-2 border-ink pt-4">
              <h3 className="mb-3">สรุปการจอง</h3>
              <div className="space-y-2">
                <div className="flex justify-between gap-4">
                  <span className="flex-shrink-0 text-muted">วันที่</span>
                  <span className="text-right font-medium text-ink">{format(selectedDate, "d MMM yyyy", { locale: th })}</span>
                </div>
                {confirmedRooms.map((id) => {
                  const rt = roomTimes[id];
                  const room = ROOMS.find((r) => r.id === id);
                  return (
                    <div key={id} className="flex justify-between gap-4">
                      <span className="flex-shrink-0 text-muted">{room?.name}</span>
                      <span className="text-right font-medium text-ink">{rt.start}-{rt.end} น.</span>
                    </div>
                  );
                })}
                {selectedEquipment.length > 0 && (
                  <div className="flex justify-between gap-4">
                    <span className="flex-shrink-0 text-muted">อุปกรณ์</span>
                    <span className="text-right font-medium text-ink">{selectedEquipment.map((eq) => EQUIPMENT_OPTIONS.find((e) => e.id === eq)?.label).join(", ")}</span>
                  </div>
                )}
                {department && (
                  <div className="flex justify-between gap-4">
                    <span className="flex-shrink-0 text-muted">สาขา</span>
                    <span className="text-right font-medium text-ink">{department}</span>
                  </div>
                )}
              </div>
            </div>

            <StepFooter onBack={() => goToStep(3)} backDisabled={submitting} error={stepError}>
              <button type="button" onClick={handleSubmit} disabled={submitting}
                aria-busy={submitting} className="btn btn-ink btn-lg">
                {submitting ? (
                  <>
                    <span className="spinner spinner--sm" />
                    กำลังจอง…
                  </>
                ) : (
                  <>
                    <CheckCircle size={18} aria-hidden="true" /> ยืนยันการจอง
                  </>
                )}
              </button>
            </StepFooter>
          </motion.div>
        )}

        {/* ═══ DONE: the slip, stamped ═══ */}
        {step === 5 && booked && (
          <motion.div key="step-5" custom={stepDirection} variants={stepSlideVariants}
            initial="enter" animate="center" exit="exit"
            className="[@media(pointer:coarse)]:will-change-transform">
            <BookingStamped booking={booked} onOpenMine={openMine} onBookAgain={bookAgain} />
          </motion.div>
        )}
        </AnimatePresence>
        </div>

      </div>
      </main>
    </div>
  );
}

export default function ReservePage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-[100dvh] items-center justify-center">
        <span className="spinner" />
      </div>
    }>
      <ReserveContent />
    </Suspense>
  );
}
