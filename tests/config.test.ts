import { describe, expect, it } from "vitest";
import {
  DEFAULT_WEATHER_ITEMS,
  SCORE_COLORS,
  getScoreBand,
  isSunsetPredictorEntity,
  resolveWeatherItems,
  shouldUseImperial,
} from "../src/types";

describe("getScoreBand", () => {
  it("uses the API thresholds 90 / 70 / 40", () => {
    expect(getScoreBand(100)).toBe("epic");
    expect(getScoreBand(90)).toBe("epic");
    expect(getScoreBand(89)).toBe("good");
    expect(getScoreBand(70)).toBe("good");
    expect(getScoreBand(69)).toBe("fair");
    expect(getScoreBand(40)).toBe("fair");
    expect(getScoreBand(39)).toBe("poor");
    expect(getScoreBand(0)).toBe("poor");
  });
});

/** WCAG relative luminance contrast against white. */
function contrastOnWhite(hex: string): number {
  const ch = (i: number) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const l = 0.2126 * ch(1) + 0.7152 * ch(3) + 0.0722 * ch(5);
  return 1.05 / (l + 0.05);
}

describe("SCORE_COLORS", () => {
  it("keeps every light-theme band readable on white (≥4.5:1)", () => {
    for (const color of Object.values(SCORE_COLORS.light)) {
      expect(contrastOnWhite(color)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe("resolveWeatherItems", () => {
  it("defaults to clouds, humidity, rain and temperature", () => {
    expect(resolveWeatherItems(undefined)).toEqual(DEFAULT_WEATHER_ITEMS);
  });

  it("accepts the list form and keeps the canonical order", () => {
    expect(resolveWeatherItems(["aqi", "clouds"])).toEqual(["clouds", "aqi"]);
  });

  it("accepts the v1 object form, where only false hides an item", () => {
    expect(resolveWeatherItems({ visibility: false, pressure: false })).toEqual([
      "clouds",
      "humidity",
      "rain",
      "temperature",
      "wind",
      "aqi",
    ]);
  });
});

describe("shouldUseImperial", () => {
  const fahrenheit = { states: {}, config: { unit_system: { temperature: "°F" } } };
  const celsius = { states: {}, config: { unit_system: { temperature: "°C" } } };

  it("follows the HA profile on auto", () => {
    expect(shouldUseImperial(fahrenheit, "auto")).toBe(true);
    expect(shouldUseImperial(celsius, "auto")).toBe(false);
    expect(shouldUseImperial(celsius, undefined)).toBe(false);
  });

  it("lets the card option override the profile", () => {
    expect(shouldUseImperial(celsius, "imperial")).toBe(true);
    expect(shouldUseImperial(fahrenheit, "metric")).toBe(false);
  });
});

describe("isSunsetPredictorEntity", () => {
  const attrs = { sunset_time: "x", label: "High", target_date: "2026-11-28" };

  it("matches sensors carrying the integration's attributes", () => {
    expect(isSunsetPredictorEntity("sensor.sunset", { state: "45", attributes: attrs })).toBe(true);
  });

  it("rejects other domains and other sensors", () => {
    expect(isSunsetPredictorEntity("weather.home", { state: "sunny", attributes: attrs })).toBe(false);
    expect(isSunsetPredictorEntity("sensor.temp", { state: "20", attributes: {} })).toBe(false);
  });
});
