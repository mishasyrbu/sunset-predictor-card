import { describe, expect, it } from "vitest";
import { eventIconPath } from "../src/event-icon";

/** The part of a path that starts at the given "M x y". */
function subpath(path: string, startsWith: string): string {
  const part = path.split("M").find((p) => `M${p}`.startsWith(startsWith));
  if (!part) throw new Error(`no subpath starting with ${startsWith}`);
  return `M${part}`;
}

describe("eventIconPath", () => {
  it("draws the same sun on the horizon for both events", () => {
    const sun = "M3 19H21M7 19a5 5 0 0 1 10 0";
    expect(eventIconPath("sunset").startsWith(sun)).toBe(true);
    expect(eventIconPath("sunrise").startsWith(sun)).toBe(true);
  });

  it("points the arrow down for a sunset and up for a sunrise", () => {
    // The arrow's shaft runs from y = 2.5 (top) to y = 9.5 (just above the sun).
    // The head is "left wing, tip, right wing": its tip is the middle point.
    const tipY = (kind: "sunset" | "sunrise") => {
      const head = subpath(eventIconPath(kind), "M8.5 6");
      const [, tip] = head.slice(1).trim().split(/\s+(?=12 )/);
      return Number(tip.split(" ")[1]);
    };
    expect(tipY("sunset")).toBe(9.5);
    expect(tipY("sunrise")).toBe(2.5);
  });

  it("gives the two events different marks", () => {
    expect(eventIconPath("sunset")).not.toBe(eventIconPath("sunrise"));
  });
});
