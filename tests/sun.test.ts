import { describe, expect, it } from "vitest";
import { getEveningPhases, getMorningPhases } from "../src/sun";

const minutes = (a: Date, b: Date) => (b.getTime() - a.getTime()) / 60_000;

describe("getEveningPhases", () => {
  // Bradley Beach, NJ. Sunset 2026-06-21 ≈ 00:31 UTC on the 22nd (20:31 EDT).
  const lat = 40.2;
  const lon = -74.01;

  it("anchors windows on the API sunset when coordinates match", () => {
    const apiSunset = new Date("2026-06-22T00:31:00Z");
    const phases = getEveningPhases(apiSunset, lat, lon);
    expect(phases).not.toBeNull();
    expect(phases!.sunset).toEqual(apiSunset);
    // Midsummer at 40°N: sun from +6° to sunset ≈ 40 min, civil twilight ≈ 32 min.
    expect(minutes(phases!.goldenStart, apiSunset)).toBeGreaterThan(35);
    expect(minutes(phases!.goldenStart, apiSunset)).toBeLessThan(50);
    expect(minutes(apiSunset, phases!.blueEnd)).toBeGreaterThan(28);
    expect(minutes(apiSunset, phases!.blueEnd)).toBeLessThan(38);
  });

  it("handles a western location whose sunset falls on the next UTC day", () => {
    // Los Angeles, 2026-11-28 sunset ≈ 16:44 PST = 00:44 UTC on the 29th.
    const phases = getEveningPhases(new Date("2026-11-29T00:44:00Z"), 34.05, -118.24);
    expect(phases).not.toBeNull();
  });

  it("returns null when the sensor is for a different place", () => {
    // Sensor sunset for Paris, HA home in New Jersey.
    expect(getEveningPhases(new Date("2026-11-28T15:56:00Z"), lat, lon)).toBeNull();
  });

  it("returns null when the sun doesn't reach the altitudes (polar)", () => {
    // Tromsø midsummer: the sun never sets.
    expect(getEveningPhases(new Date("2026-06-21T22:00:00Z"), 69.65, 18.96)).toBeNull();
  });

  it("returns null for an invalid date or coordinates", () => {
    expect(getEveningPhases(new Date("nope"), lat, lon)).toBeNull();
    expect(getEveningPhases(new Date(), Number.NaN, lon)).toBeNull();
  });
});

describe("getMorningPhases", () => {
  // Bradley Beach, NJ. Sunrise 2026-06-21 ≈ 09:28 UTC (05:28 EDT).
  const lat = 40.2;
  const lon = -74.01;

  it("anchors windows on the API sunrise when coordinates match", () => {
    const apiSunrise = new Date("2026-06-21T09:28:00Z");
    const phases = getMorningPhases(apiSunrise, lat, lon);
    expect(phases).not.toBeNull();
    expect(phases!.sunrise).toEqual(apiSunrise);
    // SunCalc for that morning: civil dawn 08:54:56, sunrise 09:27:58, sun at +6° 10:08:54 (UTC).
    expect(minutes(phases!.blueStart, apiSunrise)).toBeCloseTo(33.0, 1);
    expect(minutes(apiSunrise, phases!.goldenEnd)).toBeCloseTo(40.9, 1);
  });

  it("gives the same windows as SunCalc for a morning and an evening", () => {
    // Paris, 2026-12-31. SunCalc: dawn 07:08:13, sunrise 07:45:18, +6° 08:40:10,
    // +6° 15:09:03, sunset 16:03:55, dusk 16:40:59 (UTC).
    const morning = getMorningPhases(new Date("2026-12-31T07:45:18Z"), 48.8566, 2.3522);
    const evening = getEveningPhases(new Date("2026-12-31T16:03:55Z"), 48.8566, 2.3522);
    const secondsOff = (actual: Date, expected: string) =>
      Math.abs(actual.getTime() - new Date(`2026-12-31T${expected}Z`).getTime()) / 1000;
    expect(secondsOff(morning!.blueStart, "07:08:13")).toBeLessThanOrEqual(1);
    expect(secondsOff(morning!.goldenEnd, "08:40:10")).toBeLessThanOrEqual(1);
    expect(secondsOff(evening!.goldenStart, "15:09:03")).toBeLessThanOrEqual(1);
    expect(secondsOff(evening!.blueEnd, "16:40:59")).toBeLessThanOrEqual(1);
  });

  it("handles an eastern location whose sunrise falls on the previous UTC day", () => {
    // Tokyo, sunrise of 2026-12-31 ≈ 06:52 JST = 21:52 UTC on the 30th.
    const phases = getMorningPhases(new Date("2026-12-30T21:52:00Z"), 35.68, 139.69);
    expect(phases).not.toBeNull();
    expect(minutes(phases!.blueStart, phases!.sunrise)).toBeCloseTo(28.4, 1);
    expect(minutes(phases!.sunrise, phases!.goldenEnd)).toBeCloseTo(39.3, 1);
  });

  it("returns null when the sensor is for a different place", () => {
    // Sensor sunrise for Paris, HA home in New Jersey.
    expect(getMorningPhases(new Date("2026-12-31T07:45:00Z"), lat, lon)).toBeNull();
  });

  it("does not take a sunset for a sunrise", () => {
    // New Jersey's sunset time is not within the drift of its sunrise.
    expect(getMorningPhases(new Date("2026-06-22T00:31:00Z"), lat, lon)).toBeNull();
  });

  it("returns null when the sun doesn't reach the altitudes (polar)", () => {
    // Tromsø midsummer: the sun never rises because it never set.
    expect(getMorningPhases(new Date("2026-06-21T01:00:00Z"), 69.65, 18.96)).toBeNull();
  });

  it("returns null for an invalid date or coordinates", () => {
    expect(getMorningPhases(new Date("nope"), lat, lon)).toBeNull();
    expect(getMorningPhases(new Date(), Number.NaN, lon)).toBeNull();
  });
});
