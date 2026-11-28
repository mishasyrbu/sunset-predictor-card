import type { HomeAssistant, TimeFormat } from "./types";
import { translate } from "./i18n";

/** BCP-47 locale for Intl formatting, from the user's HA profile. */
export function intlLocale(hass: HomeAssistant | undefined): string | undefined {
  return hass?.locale?.language || hass?.language || undefined;
}

/**
 * hour12 to use: the card option wins, then the HA profile setting.
 * `undefined` lets Intl pick the locale's convention.
 */
export function resolveHour12(hass: HomeAssistant | undefined, option: TimeFormat | undefined): boolean | undefined {
  if (option === "12h") return true;
  if (option === "24h") return false;
  switch (hass?.locale?.time_format) {
    case "12":
      return true;
    case "24":
      return false;
    default:
      return undefined;
  }
}

export interface TimeContext {
  locale: string | undefined;
  hour12: boolean | undefined;
  timeZone: string | undefined;
}

export function formatTime(date: Date | null | undefined, ctx: TimeContext): string {
  if (!date || Number.isNaN(date.getTime())) return "--:--";
  try {
    return new Intl.DateTimeFormat(ctx.locale, {
      hour: "numeric",
      minute: "2-digit",
      hour12: ctx.hour12,
      timeZone: ctx.timeZone,
    }).format(date);
  } catch {
    // Unknown time zone or locale: fall back to the browser defaults.
    return new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(date);
  }
}

/** "2h 14m" style duration, localised through Intl unit formatting. */
export function formatDuration(ms: number, locale: string | undefined): string {
  const totalMin = Math.max(1, Math.round(ms / 60_000));
  const hours = Math.floor(totalMin / 60);
  const minutes = totalMin % 60;
  const unit = (value: number, u: "hour" | "minute") =>
    new Intl.NumberFormat(locale, { style: "unit", unit: u, unitDisplay: "narrow" }).format(value);
  if (hours === 0) return unit(minutes, "minute");
  if (minutes === 0) return unit(hours, "hour");
  return `${unit(hours, "hour")} ${unit(minutes, "minute")}`;
}

export function formatCountdown(ms: number, language: string, locale: string | undefined): string {
  return translate(language, "in_duration", { d: formatDuration(ms, locale) });
}

/** "YYYY-MM-DD" for `now` as seen in `timeZone`. */
function isoDateIn(now: Date, timeZone: string | undefined): string {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  } catch {
    return new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  }
}

/** "Today", "Tomorrow", or a short weekday + date for the prediction's target day. */
export function formatTargetDay(
  targetDate: string | undefined,
  now: Date,
  timeZone: string | undefined,
  language: string,
  locale: string | undefined
): string {
  if (!targetDate || !/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) return "";
  const today = isoDateIn(now, timeZone);
  if (targetDate === today) return translate(language, "today");
  const tomorrow = isoDateIn(new Date(now.getTime() + 86_400_000), timeZone);
  if (targetDate === tomorrow) return translate(language, "tomorrow");
  const date = new Date(`${targetDate}T12:00:00Z`);
  return new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(date);
}
