import { describe, expect, it } from "vitest";
import { getEveningPhases } from "../src/sun";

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
