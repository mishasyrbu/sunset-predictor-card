import { describe, expect, it } from "vitest";
import { STRING_KEYS, TRANSLATIONS, resolveLanguage, translate, translateLabel } from "../src/i18n";

const INTEGRATION_LANGUAGES = ["en", "ru", "fr", "ro", "uk", "de", "es", "it", "ar", "ja", "he", "zh-CN", "pt", "hi"];

describe("translations", () => {
  it("cover every language the integration supports", () => {
    expect(Object.keys(TRANSLATIONS).sort()).toEqual([...INTEGRATION_LANGUAGES].sort());
  });

  it("have a non-empty value for every key", () => {
    for (const lang of INTEGRATION_LANGUAGES) {
      for (const key of STRING_KEYS) {
        expect(TRANSLATIONS[lang][key], `${lang}.${key}`).toBeTruthy();
      }
    }
  });

  it("keep the {d} and {entity} placeholders", () => {
    for (const lang of INTEGRATION_LANGUAGES) {
      expect(TRANSLATIONS[lang].in_duration).toContain("{d}");
      expect(TRANSLATIONS[lang].entity_not_found).toContain("{entity}");
    }
  });
});

describe("resolveLanguage", () => {
  it("maps HA language codes to supported ones", () => {
    expect(resolveLanguage("ro")).toBe("ro");
    expect(resolveLanguage("pt-BR")).toBe("pt");
    expect(resolveLanguage("en-GB")).toBe("en");
    expect(resolveLanguage("zh-Hans")).toBe("zh-CN");
    expect(resolveLanguage("nl")).toBe("en");
    expect(resolveLanguage(undefined)).toBe("en");
  });
});

describe("translate", () => {
  it("fills placeholders", () => {
    expect(translate("en", "in_duration", { d: "2h" })).toBe("in 2h");
  });
});

describe("translateLabel", () => {
  it("translates the API's English band labels", () => {
    expect(translateLabel("ro", "Moderate")).toBe("Moderat");
    expect(translateLabel("en", "very high")).toBe("Very High");
  });

  it("passes unknown labels through unchanged", () => {
    expect(translateLabel("ro", "Spectacular")).toBe("Spectacular");
  });
});
