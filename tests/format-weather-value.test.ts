import { describe, expect, it } from "vitest";
import { formatWeatherValue, rainPercent } from "../src/types";

describe("formatWeatherValue", () => {
  it("returns an em dash for null, undefined or NaN", () => {
    expect(formatWeatherValue("temperature", null, false)).toBe("—");
    expect(formatWeatherValue("temperature", undefined, true)).toBe("—");
    expect(formatWeatherValue("clouds", Number.NaN, false)).toBe("—");
  });

  it("formats clouds and humidity as integer percent", () => {
    expect(formatWeatherValue("clouds", 42, false)).toBe("42%");
    expect(formatWeatherValue("humidity", 88, true)).toBe("88%");
  });

  describe("rain", () => {
    it("converts the API's 0–1 probability to percent", () => {
      expect(formatWeatherValue("rain", 0.03, false)).toBe("3%");
      expect(formatWeatherValue("rain", 0, false)).toBe("0%");
      expect(formatWeatherValue("rain", 1, false)).toBe("100%");
    });

    it("keeps values that are already percentages", () => {
      expect(rainPercent(35)).toBe(35);
    });
  });

  it("uses m/s in metric and mph in imperial for wind", () => {
    expect(formatWeatherValue("wind", 5, false)).toBe("5.0 m/s");
    expect(formatWeatherValue("wind", 5, true)).toBe("11.2 mph");
  });

  it("rounds temperature and converts to °F in imperial", () => {
    expect(formatWeatherValue("temperature", 20.4, false)).toBe("20°C");
    expect(formatWeatherValue("temperature", 0, true)).toBe("32°F");
    expect(formatWeatherValue("temperature", 5.9, true)).toBe("43°F");
  });

  it("converts visibility metres to km or miles", () => {
    expect(formatWeatherValue("visibility", 10000, false)).toBe("10.0 km");
    expect(formatWeatherValue("visibility", 1609.34, true)).toBe("1.0 mi");
  });

  it("uses hPa in metric and inHg in imperial for pressure", () => {
    expect(formatWeatherValue("pressure", 1013, false)).toBe("1013 hPa");
    expect(formatWeatherValue("pressure", 1013, true)).toBe("29.91 inHg");
  });

  it("formats AQI as X/5", () => {
    expect(formatWeatherValue("aqi", 1, false)).toBe("1/5");
  });
});
