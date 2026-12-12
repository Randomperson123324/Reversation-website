const DAY = new Intl.DateTimeFormat("th-TH", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const WEEKDAY = new Intl.DateTimeFormat("th-TH", { weekday: "long", timeZone: "UTC" });
const DAY_NUM = new Intl.DateTimeFormat("en-US", { day: "numeric", timeZone: "UTC" });
const MONTH_YEAR = new Intl.DateTimeFormat("th-TH", { month: "long", year: "numeric", timeZone: "UTC" });

/** "2026-12-12" in Thai, the same on the server and in the browser. */
export const formatDay = (date: string) => DAY.format(new Date(`${date}T00:00:00Z`));

/** Split "2026-12-12" into slip index-tab parts matching ReservationCard. */
export function formatDayParts(date: string) {
  const d = new Date(`${date}T00:00:00Z`);
  return {
    weekday: WEEKDAY.format(d).replace(/^วัน/, ""),
    day: DAY_NUM.format(d),
    monthYear: MONTH_YEAR.format(d),
  };
}
