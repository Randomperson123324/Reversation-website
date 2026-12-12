import { useEffect, useState } from "react";
import { Reservation } from "@/types";

/** A booking about to be used ("next", minutes until it starts) or in use ("now", minutes left). */
export type Countdown = { state: "next" | "now"; minutes: number };

const MINUTE = 60_000;
const currentMinute = () => Math.floor(Date.now() / MINUTE);

/** The current minute, kept up to date so countdowns move without a reload. */
export function useMinute() {
  const [minute, setMinute] = useState(currentMinute);
  useEffect(() => {
    const timer = setInterval(() => setMinute(currentMinute()), 1000);
    return () => clearInterval(timer);
  }, []);
  return minute;
}

const at = (r: Reservation, time: string) => new Date(`${r.date}T${time}`).getTime() / MINUTE;

/** Countdowns by booking id: the next one(s) to start, and any in use at this moment. */
export function countdowns(list: Reservation[], minute: number) {
  const confirmed = list.filter((r) => r.status === "confirmed");
  const nextStart = Math.min(...confirmed.map((r) => at(r, r.start_time)).filter((start) => start > minute));

  const found = new Map<string, Countdown>();
  for (const r of confirmed) {
    const start = at(r, r.start_time);
    const end = at(r, r.end_time);
    if (start === nextStart) found.set(r.id, { state: "next", minutes: start - minute });
    else if (start <= minute && minute < end) found.set(r.id, { state: "now", minutes: end - minute });
  }
  return found;
}

/** 1590 becomes "1 วัน 2 ชั่วโมง 30 นาที". */
export function spellMinutes(total: number) {
  const days = Math.floor(total / 1440);
  const hours = Math.floor((total % 1440) / 60);
  const minutes = total % 60;
  return [days && `${days} วัน`, hours && `${hours} ชั่วโมง`, minutes && `${minutes} นาที`].filter(Boolean).join(" ");
}
