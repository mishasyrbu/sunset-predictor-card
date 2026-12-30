import { describe, expect, it } from "vitest";
import { getEventKind, getEventState } from "../src/event";
import type { SunsetPredictionAttributes } from "../src/types";

// Paris, 31 December 2026 (UTC), from SunCalc:
// dawn 07:08, sunrise 07:45, sun at +6° 08:40 ... sun at +6° 15:09, sunset 16:04, dusk 16:41.
const PARIS = { lat: 48.8566, lon: 2.3522 };
const SUNRISE = "2026-12-31T07:45:00.000Z";
const SUNSET = "2026-12-31T16:04:00.000Z";
const at = (time: string) => new Date(`2026-12-31T${time}:00Z`);

const sunsetAttrs = { prediction_type: "sunset", sunrise_time: SUNRISE, sunset_time: SUNSET };
const sunriseAttrs = { prediction_type: "sunrise", sunrise_time: SUNRISE, sunset_time: SUNSET };

describe("getEventKind", () => {
  it("is a sunrise only when the sensor says so", () => {
    expect(getEventKind({ prediction_type: "sunrise" })).toBe("sunrise");
    expect(getEventKind({ prediction_type: "Sunrise" })).toBe("sunrise");
    expect(getEventKind({ prediction_type: "sunset" })).toBe("sunset");
  });

  it("treats a sensor without prediction_type (integration before 1.3.0) as a sunset", () => {
    expect(getEventKind({})).toBe("sunset");
    // Home Assistant can deliver null for an attribute the integration left empty.
    expect(getEventKind({ prediction_type: null } as unknown as SunsetPredictionAttributes)).toBe("sunset");
    expect(getEventKind({ prediction_type: "next" })).toBe("sunset");
  });
});

describe("getEventState for a sunset", () => {
  const state = (time: string, attrs: Record<string, unknown> = sunsetAttrs) =>
    getEventState(attrs, at(time), PARIS.lat, PARIS.lon);

  it("uses the sunset time, with golden hour before it and blue hour after", () => {
    const s = state("12:00");
    expect(s.kind).toBe("sunset");
    expect(s.event).toEqual(new Date(SUNSET));
    expect(s.windows!.goldenEnd).toEqual(new Date(SUNSET));
    expect(s.windows!.blueStart).toEqual(new Date(SUNSET));
    expect(s.windows!.goldenStart.getTime()).toBeLessThan(s.windows!.goldenEnd.getTime());
    expect(s.windows!.blueEnd.getTime()).toBeGreaterThan(s.windows!.blueStart.getTime());
  });

  it("moves through before, golden, blue and after", () => {
    expect(state("12:00").phase).toBe("before");
    expect(state("15:08").phase).toBe("before");
    expect(state("15:10").phase).toBe("golden");
    expect(state("16:03").phase).toBe("golden");
    expect(state("16:04").phase).toBe("blue");
    expect(state("16:40").phase).toBe("blue");
    expect(state("16:42").phase).toBe("after");
  });

  it("counts down until the sunset and not after it", () => {
    expect(state("14:04").msUntil).toBe(2 * 3_600_000);
    expect(state("16:03").msUntil).toBe(60_000);
    expect(state("16:04").msUntil).toBeNull();
    expect(state("20:00").msUntil).toBeNull();
  });

  it("behaves the same without prediction_type", () => {
    const legacy = { sunrise_time: SUNRISE, sunset_time: SUNSET };
    for (const time of ["06:00", "07:30", "08:00", "15:30", "16:20", "18:00"]) {
      expect(state(time, legacy)).toEqual(state(time));
    }
  });
});

describe("getEventState for a sunrise", () => {
  const state = (time: string) => getEventState(sunriseAttrs, at(time), PARIS.lat, PARIS.lon);

  it("uses the sunrise time, with blue hour before it and golden hour after", () => {
    const s = state("05:00");
    expect(s.kind).toBe("sunrise");
    expect(s.event).toEqual(new Date(SUNRISE));
    expect(s.windows!.blueEnd).toEqual(new Date(SUNRISE));
    expect(s.windows!.goldenStart).toEqual(new Date(SUNRISE));
    expect(s.windows!.blueStart.getTime()).toBeLessThan(s.windows!.blueEnd.getTime());
    expect(s.windows!.goldenEnd.getTime()).toBeGreaterThan(s.windows!.goldenStart.getTime());
  });

  it("moves through before, blue, golden and after", () => {
    expect(state("05:00").phase).toBe("before");
    expect(state("07:07").phase).toBe("before");
    expect(state("07:09").phase).toBe("blue");
    expect(state("07:44").phase).toBe("blue");
    expect(state("07:45").phase).toBe("golden");
    expect(state("08:39").phase).toBe("golden");
    expect(state("08:41").phase).toBe("after");
  });

  it("counts down until the sunrise and not after it", () => {
    expect(state("05:45").msUntil).toBe(2 * 3_600_000);
    expect(state("07:44").msUntil).toBe(60_000);
    expect(state("07:45").msUntil).toBeNull();
  });

  it("counts down from the evening before", () => {
    const evening = getEventState(sunriseAttrs, new Date("2026-12-30T19:45:00Z"), PARIS.lat, PARIS.lon);
    expect(evening.phase).toBe("before");
    expect(evening.msUntil).toBe(12 * 3_600_000);
  });
});

describe("getEventState without usable windows", () => {
  it("still counts down when Home Assistant has no home location", () => {
    const s = getEventState(sunriseAttrs, at("06:45"), undefined, undefined);
    expect(s.windows).toBeNull();
    expect(s.phase).toBe("before");
    expect(s.msUntil).toBe(3_600_000);
    expect(getEventState(sunriseAttrs, at("09:00"), undefined, undefined).phase).toBe("after");
  });

  it("still counts down when the sensor is for a different place", () => {
    // Home Assistant in New Jersey, sensor for Paris.
    const s = getEventState(sunriseAttrs, at("06:45"), 40.2, -74.01);
    expect(s.windows).toBeNull();
    expect(s.msUntil).toBe(3_600_000);
  });

  it("has no event when the time is missing or invalid", () => {
    for (const attrs of [{ prediction_type: "sunrise" }, { prediction_type: "sunrise", sunrise_time: "nope" }]) {
      const s = getEventState(attrs, at("06:45"), PARIS.lat, PARIS.lon);
      expect(s.event).toBeNull();
      expect(s.windows).toBeNull();
      expect(s.phase).toBe("after");
      expect(s.msUntil).toBeNull();
    }
  });

  it("does not fall back to the sunset time in sunrise mode", () => {
    const s = getEventState({ prediction_type: "sunrise", sunset_time: SUNSET }, at("12:00"), PARIS.lat, PARIS.lon);
    expect(s.event).toBeNull();
  });
});
