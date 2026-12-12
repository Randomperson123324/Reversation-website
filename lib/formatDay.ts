const DAY = new Intl.DateTimeFormat("th-TH", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** "2026-12-12" in Thai, the same on the server and in the browser. */
export const formatDay = (date: string) => DAY.format(new Date(`${date}T00:00:00Z`));
