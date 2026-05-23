import { describe, expect, it } from "vitest";
import { formatWeatherValue } from "../src/types";

describe("formatWeatherValue", () => {
  it("returns an em dash for null or undefined", () => {
    expect(formatWeatherValue("temperature", null, false)).toBe("—");
    expect(formatWeatherValue("temperature", undefined, true)).toBe("—");
  });

  describe("percent-based items", () => {
    it("formats clouds, humidity, and rain as integer percent", () => {
      expect(formatWeatherValue("clouds", 42, false)).toBe("42%");
      expect(formatWeatherValue("humidity", 88, true)).toBe("88%");
      expect(formatWeatherValue("rain", 0, false)).toBe("0%");
    });
  });

  describe("wind", () => {
    it("uses m/s in metric and mph in imperial", () => {
      expect(formatWeatherValue("wind", 5, false)).toBe("5.0 m/s");
      expect(formatWeatherValue("wind", 5, true)).toBe("11.2 mph");
    });
  });

  describe("temperature", () => {
    it("uses °C in metric and converts to °F in imperial", () => {
      expect(formatWeatherValue("temperature", 20, false)).toBe("20.0°C");
      expect(formatWeatherValue("temperature", 0, true)).toBe("32.0°F");
      expect(formatWeatherValue("temperature", 100, true)).toBe("212.0°F");
    });
  });

  describe("visibility", () => {
    it("converts metres to km in metric and to miles in imperial", () => {
      expect(formatWeatherValue("visibility", 10000, false)).toBe("10.0 km");
      expect(formatWeatherValue("visibility", 1609.34, true)).toBe("1.0 mi");
    });
  });

  describe("pressure", () => {
    it("uses hPa in metric and converts to inHg in imperial", () => {
      expect(formatWeatherValue("pressure", 1013, false)).toBe("1013 hPa");
      expect(formatWeatherValue("pressure", 1013, true)).toBe("29.91 inHg");
    });
  });

  describe("aqi", () => {
    it("formats as X/5 regardless of unit system", () => {
      expect(formatWeatherValue("aqi", 1, false)).toBe("1/5");
      expect(formatWeatherValue("aqi", 5, true)).toBe("5/5");
    });
  });
});
