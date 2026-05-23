import { describe, expect, it } from "vitest";
import { getPalette, SCORE_PALETTES } from "../src/types";

describe("getPalette", () => {
  it("returns the epic palette at and above 90", () => {
    expect(getPalette(90)).toBe(SCORE_PALETTES.epic);
    expect(getPalette(100)).toBe(SCORE_PALETTES.epic);
  });

  it("returns the good palette in [70, 90)", () => {
    expect(getPalette(70)).toBe(SCORE_PALETTES.good);
    expect(getPalette(89)).toBe(SCORE_PALETTES.good);
  });

  it("returns the fair palette in [40, 70)", () => {
    expect(getPalette(40)).toBe(SCORE_PALETTES.fair);
    expect(getPalette(69)).toBe(SCORE_PALETTES.fair);
  });

  it("returns the poor palette below 40", () => {
    expect(getPalette(0)).toBe(SCORE_PALETTES.poor);
    expect(getPalette(39)).toBe(SCORE_PALETTES.poor);
  });
});
