import { Reservation } from "@/types";

/** "date" orders by date then start time; the day lists use it as their time order. */
export type SortKey = "soonest" | "date-desc" | "date-asc" | "created-desc" | "title" | "room" | "user";
export type SortOption = { value: SortKey; label: string };

const thai = new Intl.Collator("th", { numeric: true });
const when = (r: Reservation) => r.date + r.start_time;
const rooms = (r: Reservation) => (r.room_ids?.length ? [...r.room_ids] : [r.room_id ?? ""]).sort().join();
const byDate = (a: Reservation, b: Reservation) => when(a).localeCompare(when(b));

// Still going to be used: confirmed and not over yet.
const toCome = (r: Reservation) => r.status === "confirmed" && new Date(`${r.date}T${r.end_time}`) >= new Date();

// Ties fall back to the date, earliest first.
const COMPARE: Record<SortKey, (a: Reservation, b: Reservation) => number> = {
  // Bookings still to come, nearest first. Past and cancelled ones follow, latest first.
  soonest: (a, b) => Number(toCome(b)) - Number(toCome(a)) || (toCome(a) ? byDate(a, b) : byDate(b, a)),
  "date-desc": (a, b) => byDate(b, a),
  "date-asc": byDate,
  "created-desc": (a, b) => b.created_at.localeCompare(a.created_at),
  title: (a, b) => thai.compare(a.title, b.title) || byDate(a, b),
  room: (a, b) => thai.compare(rooms(a), rooms(b)) || byDate(a, b),
  user: (a, b) => thai.compare(a.user_name ?? "", b.user_name ?? "") || byDate(a, b),
};

export const sortReservations = <T extends Reservation>(list: T[], key: SortKey): T[] => [...list].sort(COMPARE[key]);

const BY_TITLE: SortOption = { value: "title", label: "ชื่อการจอง: ก-ฮ" };
const BY_ROOM: SortOption = { value: "room", label: "ห้อง: 601 ไป 605" };

/** For lists that span many days. */
export const LIST_SORTS: SortOption[] = [
  { value: "soonest", label: "ใกล้ถึงวันใช้ห้อง" },
  { value: "created-desc", label: "จองล่าสุดก่อน" },
  BY_TITLE,
  BY_ROOM,
];

export const ALL_LIST_SORTS: SortOption[] = [...LIST_SORTS, { value: "user", label: "ผู้จอง: ก-ฮ" }];

const EARLY: SortOption = { value: "date-asc", label: "เวลา: เช้าไปเย็น" };
const LATE: SortOption = { value: "date-desc", label: "เวลา: เย็นไปเช้า" };

/** For the bookings of a single day. */
export const DAY_SORTS: SortOption[] = [EARLY, LATE, BY_TITLE, BY_ROOM];

/** For the bookings of a single day in a single room. */
export const SLOT_SORTS: SortOption[] = [EARLY, LATE, BY_TITLE];
