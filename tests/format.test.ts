import { describe, expect, it } from "vitest";
import { formatDuration, formatTargetDay, formatTime, resolveHour12 } from "../src/format";

describe("resolveHour12", () => {
  it("prefers the card option, then the HA profile", () => {
    const h24 = { states: {}, locale: { time_format: "24" as const } };
    expect(resolveHour12(h24, "12h")).toBe(true);
    expect(resolveHour12(h24, "auto")).toBe(false);
    expect(resolveHour12({ states: {}, locale: { time_format: "language" } }, "auto")).toBeUndefined();
  });
});

describe("formatTime", () => {
  const sunset = new Date("2026-06-22T00:31:00Z");

  it("formats in the location's time zone without a leading zero in 12-hour time", () => {
    const text = formatTime(sunset, { locale: "en-US", hour12: true, timeZone: "America/New_York" });
    expect(text).toMatch(/^8:31\sPM$/);
  });

  it("uses 24-hour time when asked", () => {
    expect(formatTime(sunset, { locale: "en-GB", hour12: false, timeZone: "America/New_York" })).toBe("20:31");
  });

  it("returns a placeholder for missing dates", () => {
    expect(formatTime(null, { locale: "en", hour12: undefined, timeZone: undefined })).toBe("--:--");
  });
});

describe("formatDuration", () => {
  it("combines hours and minutes", () => {
    expect(formatDuration((2 * 60 + 14) * 60_000, "en")).toBe("2h 14m");
    expect(formatDuration(45 * 60_000, "en")).toBe("45m");
    expect(formatDuration(3 * 3600_000, "en")).toBe("3h");
  });

  it("never shows zero minutes", () => {
    expect(formatDuration(10_000, "en")).toBe("1m");
  });
});

describe("formatTargetDay", () => {
  const now = new Date("2026-11-28T15:00:00Z");

  it("says Today or Tomorrow in the location's time zone", () => {
    expect(formatTargetDay("2026-11-28", now, "America/New_York", "en", "en")).toBe("Today");
    expect(formatTargetDay("2026-11-29", now, "America/New_York", "en", "en")).toBe("Tomorrow");
    expect(formatTargetDay("2026-11-29", now, "America/New_York", "ro", "ro")).toBe("Mâine");
  });

  it("falls back to a short date further out", () => {
    expect(formatTargetDay("2026-12-01", now, "America/New_York", "en", "en-US")).toBe("Tue, Dec 1");
  });

  it("returns an empty string for missing or malformed dates", () => {
    expect(formatTargetDay(undefined, now, undefined, "en", "en")).toBe("");
    expect(formatTargetDay("28/11/2026", now, undefined, "en", "en")).toBe("");
  });
});
