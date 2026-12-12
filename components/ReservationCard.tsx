"use client";

import Image from "next/image";
import { format, isBefore } from "date-fns";
import { th } from "date-fns/locale";
import { Trash2 } from "lucide-react";
import { Reservation, EQUIPMENT_OPTIONS, getRoomTheme, getRoomLabel } from "@/types";
import { getRoomStyle } from "@/lib/roomStyles";
import { Countdown, spellMinutes } from "@/lib/nextBooking";

type ReservationWithExtras = Reservation & {
  user_name?: string;
  user_email?: string;
  avatar_url?: string | null;
  department?: string | null;
  internal_number?: string | null;
};

interface ReservationCardProps {
  res: ReservationWithExtras;
  /** Show the "who booked this" block (used on the all-reservations page). */
  showUser?: boolean;
  /** Show the cancel button + confirm flow (used on my-reservations). */
  cancellable?: boolean;
  isConfirmingCancel?: boolean;
  isCancelling?: boolean;
  onRequestCancel?: () => void;
  onConfirmCancel?: () => void;
  onDismissCancel?: () => void;
  /** Set on the nearest booking: marks the card out and counts down to it. */
  countdown?: Countdown;
}

const getRoomIds = (res: ReservationWithExtras): string[] =>
  res.room_ids?.length ? res.room_ids : res.room_id ? [res.room_id] : [];

export default function ReservationCard({
  res,
  showUser = false,
  cancellable = false,
  isConfirmingCancel = false,
  isCancelling = false,
  onRequestCancel,
  onConfirmCancel,
  onDismissCancel,
  countdown,
}: ReservationCardProps) {
  const isPast = isBefore(new Date(res.date + "T" + res.end_time), new Date());
  const isCancelled = res.status === "cancelled";
  const roomIds = getRoomIds(res);
  const isMultiRoom = roomIds.length > 1;
  const day = new Date(res.date + "T00:00:00");

  return (
    <article className={`stock ${countdown ? "overflow-hidden outline outline-2 -outline-offset-2 outline-ink" : ""}`}>
      {countdown && (
        <div className="board flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 sm:px-6">
          <p className="text-lg font-semibold">{countdown.state === "now" ? "กำลังใช้ห้องอยู่" : "การจองถัดไป"}</p>
          <p>
            {countdown.state === "now" ? "เหลืออีก" : "อีก"} <span className="fig text-3xl">{countdown.minutes.toLocaleString("th-TH")}</span> นาที
            {countdown.minutes >= 60 && <span className="block text-sm sm:ml-2 sm:inline">({spellMinutes(countdown.minutes)})</span>}
          </p>
        </div>
      )}
      <div className="grid grid-cols-1 gap-x-6 gap-y-3 p-4 sm:grid-cols-[8.5rem_minmax(0,1fr)] sm:p-6">
        {/* The date, as the slip's index tab */}
        <p className="flex items-baseline gap-2 sm:block sm:border-r sm:border-rule sm:pr-4">
          <span className="block text-sm text-muted">{format(day, "EEEE", { locale: th })}</span>
          <span className="fig block text-3xl">{format(day, "d")}</span>
          <span className="block text-sm text-muted">{format(day, "MMMM yyyy", { locale: th })}</span>
        </p>

        <div className="min-w-0">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h3 className={`truncate ${isCancelled ? "text-muted line-through" : "text-ink"}`}>{res.title}</h3>
              {res.department && <p className="text-sm text-muted">สาขา: {res.department}</p>}
              {res.internal_number && <p className="text-sm text-muted">เบอร์ภายใน: {res.internal_number}</p>}
            </div>
            {isCancelled ? (
              <span className="tag">ยกเลิก</span>
            ) : isPast ? (
              <span className="tag">ผ่านไปแล้ว</span>
            ) : (
              <span className="stamp">ยืนยันแล้ว</span>
            )}
          </div>

          <ul className="mt-3">
            {roomIds.map((rid) => {
              const style = getRoomStyle(getRoomTheme(rid));
              return (
                <li key={rid} className={`flex flex-wrap items-center gap-x-3 gap-y-1 py-2 ${style.chipBg}`}>
                  <span className={style.badgeBg}>{getRoomLabel(rid)}</span>
                  <span className={`font-medium ${style.text}`}>{rid === "smc-601" ? "SMC 601" : "SMC 605"}</span>
                  <span className="fig ml-auto text-sm">
                    {res.start_time.slice(0, 5)}-{res.end_time.slice(0, 5)} น.
                  </span>
                </li>
              );
            })}
          </ul>

          {(isMultiRoom || (res.equipment && res.equipment.length > 0) || res.description) && (
            <div className="space-y-2 border-t border-rule pt-3">
              <div className="flex flex-wrap gap-2 empty:hidden">
                {isMultiRoom && <span className="tag">จอง {roomIds.length} ห้อง</span>}
                {res.equipment?.map((eq) => {
                  const opt = EQUIPMENT_OPTIONS.find((e) => e.id === eq);
                  return opt ? <span key={eq} className="tag">{opt.label}</span> : null;
                })}
              </div>
              {res.description && <p className="text-sm text-ink-2">{res.description}</p>}
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted">จองเมื่อ {format(new Date(res.created_at), "d MMM yyyy HH:mm", { locale: th })}</p>

            {showUser && (
              <div className="flex min-w-0 items-center gap-2">
                {res.avatar_url ? (
                  <Image src={res.avatar_url} alt="avatar" width={28} height={28} className="rounded-full" />
                ) : (
                  <span aria-hidden="true" className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full border border-rule-2 text-sm font-medium">
                    {(res.user_name || "U")[0].toUpperCase()}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink">{res.user_name}</p>
                  <p className="truncate text-sm text-muted">{res.user_email}</p>
                </div>
              </div>
            )}

            {cancellable && !isCancelled && !isPast && (
              isConfirmingCancel ? (
                <div className="flex items-center gap-2">
                  <button type="button" onClick={onConfirmCancel} disabled={isCancelling} aria-busy={isCancelling} className="btn btn-ink">
                    {isCancelling ? "กำลังยกเลิก…" : "ยืนยัน"}
                  </button>
                  <button type="button" onClick={onDismissCancel} className="btn">ไม่ใช่</button>
                </div>
              ) : (
                <button type="button" onClick={onRequestCancel} className="btn">
                  <Trash2 size={16} aria-hidden="true" />
                  ยกเลิกการจอง
                </button>
              )
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
