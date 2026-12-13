export const CHRISTMAS_SETTINGS = {
  enabled: true,
  startDate: "2026-12-13",
  endDate: "2026-12-31",
  businessTimeZone: "Asia/Muscat",
  snowfall: true,
  giftPopup: true,
  sleighFooter: true,
  flyingSanta: true,
  santaMinimumIntervalMs: 45_000,
  santaMaximumIntervalMs: 120_000,
} as const;

export function isChristmasSeasonActive(now = new Date()): boolean {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: CHRISTMAS_SETTINGS.businessTimeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(now);
  const getPart = (type: "year" | "month" | "day") => parts.find((part) => part.type === type)?.value ?? "";
  const date = `${getPart("year")}-${getPart("month").padStart(2, "0")}-${getPart("day").padStart(2, "0")}`;

  return CHRISTMAS_SETTINGS.enabled &&
    date >= CHRISTMAS_SETTINGS.startDate &&
    date <= CHRISTMAS_SETTINGS.endDate;
}

export function millisecondsUntilMuscatMidnight(now = new Date()): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: CHRISTMAS_SETTINGS.businessTimeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(now);
  const getPart = (type: "year" | "month" | "day") => Number(parts.find((part) => part.type === type)?.value);
  const nextMidnightUtc = Date.UTC(getPart("year"), getPart("month") - 1, getPart("day") + 1) - 4 * 60 * 60 * 1000;

  return Math.max(1, nextMidnightUtc - now.getTime());
}
