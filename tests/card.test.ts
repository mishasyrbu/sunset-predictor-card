import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../src/sunset-predictor-card";
import { eventIconPath } from "../src/event-icon";
import type { CardConfig, HomeAssistant } from "../src/types";

// Paris, 31 December 2026: sunrise 08:44, sunset 17:03 local time (UTC+1).
const SUNRISE = "2026-12-31T07:44:00.000Z";
const SUNSET = "2026-12-31T16:03:00.000Z";
const BEFORE_SUNSET = "2026-12-31T13:53:00Z"; // 2h 10m before the sunset
const EVENING_BEFORE = "2026-12-30T19:45:00Z"; // 11h 59m before the sunrise

const BASE = {
  label: "High",
  explanation: "Mid-level clouds should catch the light.",
  confidence: "high",
  timezone: "Europe/Paris",
  location: "Paris, FR",
  target_date: "2026-12-31",
  sunset_time: SUNSET,
  sunrise_time: SUNRISE,
  cloud_cover: 45,
  friendly_name: "Sunset Predictor Next sun event",
};

type Layout = "full" | "compact" | "tile";
type Kind = "sunset" | "sunrise" | "legacy";

interface CardElement extends HTMLElement {
  hass: HomeAssistant;
  setConfig(config: CardConfig): void;
  updateComplete: Promise<boolean>;
}

async function render(layout: Layout, kind: Kind, attrs: Record<string, unknown> = {}): Promise<ShadowRoot> {
  const el = document.createElement("sunset-predictor-card") as CardElement;
  el.setConfig({ type: "custom:sunset-predictor-card", entity: "sensor.sp", layout } as CardConfig);
  el.hass = {
    states: {
      "sensor.sp": {
        entity_id: "sensor.sp",
        state: "72",
        attributes: { ...BASE, ...(kind === "legacy" ? {} : { prediction_type: kind }), ...attrs },
      },
    },
    language: "en",
    locale: { language: "en", time_format: "24" },
    config: { latitude: 48.8566, longitude: 2.3522, unit_system: { temperature: "°C", length: "km" } },
    themes: { darkMode: true },
  } as unknown as HomeAssistant;
  document.body.appendChild(el);
  await el.updateComplete;
  if (!el.shadowRoot) throw new Error("the card did not render");
  return el.shadowRoot;
}

/** Text as a reader gets it: runs of white space collapsed. */
const text = (node: Element | null | undefined): string => (node?.textContent ?? "").replace(/\s+/g, " ").trim();

/** The text of `parent` that comes before and after `node`, one of its children. */
function around(parent: Element, node: Element): { before: string; after: string } {
  const parts = { before: "", after: "" };
  let seen = false;
  for (const child of parent.childNodes) {
    if (child === node) seen = true;
    // Lit leaves comment nodes as markers between the parts of a template.
    else if (child.nodeType !== Node.COMMENT_NODE) parts[seen ? "after" : "before"] += child.textContent ?? "";
  }
  if (!seen) throw new Error("not a child of this element");
  const tidy = (value: string) => value.replace(/\s+/g, " ").trim();
  return { before: tidy(parts.before), after: tidy(parts.after) };
}

function icon(scope: Element): Element {
  const found = [...scope.children].find((child) => child.matches("svg.event-icon"));
  if (!found) throw new Error("no event icon directly in this element");
  return found;
}

function eventLine(root: ShadowRoot, layout: Layout): Element {
  const line = root.querySelector(layout === "tile" ? ".tile-line" : ".sunset-line");
  if (!line) throw new Error(`no event line in the ${layout} layout`);
  return line;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(BEFORE_SUNSET));
});

afterEach(() => {
  document.body.innerHTML = "";
  vi.useRealTimers();
});

describe("score ring", () => {
  it("shows the score alone, without /100", async () => {
    const root = await render("full", "sunset");
    expect(text(root.querySelector(".ring-value"))).toBe("72");
    expect(root.querySelector(".ring-value .max")).toBeNull();
    for (const layout of ["full", "compact", "tile"] as const) {
      const shown = await render(layout, "sunset");
      const visible = [...shown.querySelectorAll("ha-card *")]
        .filter((node) => node.children.length === 0)
        .map((node) => node.textContent ?? "");
      expect(visible.join(" ")).not.toContain("/100");
    }
  });

  it("still tells screen readers that the score is out of 100", async () => {
    expect((await render("full", "sunset")).querySelector(".ring")?.getAttribute("aria-label")).toBe("High, 72/100");
    expect((await render("compact", "sunset")).querySelector(".ring")?.getAttribute("aria-label")).toBe("High, 72/100");
    expect((await render("tile", "sunset")).querySelector(".badge")?.getAttribute("aria-label")).toBe("High, 72/100");
  });
});

describe("sunset / sunrise mark", () => {
  const cases: Array<[Layout, Kind, "sunset" | "sunrise"]> = [
    ["full", "sunset", "sunset"],
    ["compact", "sunset", "sunset"],
    ["tile", "sunset", "sunset"],
    ["full", "sunrise", "sunrise"],
    ["compact", "sunrise", "sunrise"],
    ["tile", "sunrise", "sunrise"],
    // A sensor without prediction_type (integration before 1.3.0) is a sunset.
    ["full", "legacy", "sunset"],
    ["compact", "legacy", "sunset"],
    ["tile", "legacy", "sunset"],
  ];

  it.each(cases)("%s layout, %s sensor: one %s icon in the event line", async (layout, kind, expected) => {
    if (expected === "sunrise") vi.setSystemTime(new Date(EVENING_BEFORE));
    const root = await render(layout, kind);
    const icons = root.querySelectorAll("svg.event-icon");
    expect(icons).toHaveLength(1);
    expect(eventLine(root, layout).contains(icons[0])).toBe(true);
    expect(icons[0].querySelector("path")?.getAttribute("d")).toBe(eventIconPath(expected));
    // Decorative: the word next to it names the event.
    expect(icons[0].getAttribute("aria-hidden")).toBe("true");
  });

  it("no longer uses Home Assistant's sunrise icon in the tile", async () => {
    vi.setSystemTime(new Date(EVENING_BEFORE));
    const root = await render("tile", "sunrise");
    expect(root.querySelector(".tile-line ha-icon")).toBeNull();
  });
});

describe("event line", () => {
  it("full: icon, word, time, countdown", async () => {
    const line = eventLine(await render("full", "sunset"), "full");
    expect(around(line, icon(line))).toEqual({ before: "", after: "Sunset 17:03 · in 2h 10m" });
  });

  it("full: a sunrise names the sunrise and counts down to it", async () => {
    vi.setSystemTime(new Date(EVENING_BEFORE));
    expect(text(eventLine(await render("full", "sunrise"), "full"))).toBe("Sunrise 08:44 · in 11h 59m");
  });

  it("compact: icon, then the word in its own box, then the time", async () => {
    const line = eventLine(await render("compact", "sunset"), "compact");
    expect([...line.children].map((child) => child.tagName.toLowerCase())).toEqual(["svg", "span", "strong"]);
    expect(around(line, icon(line))).toEqual({ before: "", after: "Sunset 17:03" });
    expect(text(line.querySelector(".event-word"))).toBe("Sunset");
    expect(text(line.querySelector("strong"))).toBe("17:03");
    // The word can be hidden by the stylesheet on a narrow card; a reader still gets "Sunset 17:03".
    expect(text(line)).toBe("Sunset 17:03");
  });

  it("tile: label, icon, time and countdown, with the event's name for screen readers only", async () => {
    const line = eventLine(await render("tile", "sunset"), "tile");
    expect(text(line)).toBe("High · Sunset 17:03 · in 2h 10m");
    expect(text(line.querySelector(".tile-event .visually-hidden"))).toBe("Sunset");
    expect(text(line.querySelector(".tile-label"))).toBe("High");
    expect(text(line.querySelector(".tile-countdown-slot .tile-countdown"))).toBe("· in 2h 10m");
  });

  it("tile: a sunrise is marked the same way", async () => {
    vi.setSystemTime(new Date(EVENING_BEFORE));
    const line = eventLine(await render("tile", "sunrise"), "tile");
    expect(text(line)).toBe("High · Sunrise 08:44 · in 11h 59m");
    expect(text(line.querySelector(".tile-event .visually-hidden"))).toBe("Sunrise");
  });

  it("tile: the time is in the piece that never shrinks, apart from the label and the countdown", async () => {
    const line = eventLine(await render("tile", "sunset"), "tile");
    const event = line.querySelector(".tile-event");
    if (!event) throw new Error("no .tile-event");
    // Separator, icon, then the time: the icon sits right before the time it marks.
    expect(around(event, icon(event))).toEqual({ before: "·", after: "Sunset 17:03" });
    expect(event.querySelector(".tile-label, .tile-countdown")).toBeNull();
    expect([...line.children].map((child) => child.className)).toEqual([
      "tile-label",
      "tile-event",
      "tile-countdown-slot",
    ]);
  });

  it("tile: no separator before the icon when the sensor has no label", async () => {
    const line = eventLine(await render("tile", "sunset", { label: undefined }), "tile");
    expect(line.querySelector(".tile-label")).toBeNull();
    expect(text(line)).toBe("Sunset 17:03 · in 2h 10m");
  });

  it("tile: no countdown piece once the event is over", async () => {
    vi.setSystemTime(new Date("2026-12-31T16:20:00Z")); // 17 minutes after the sunset
    const line = eventLine(await render("tile", "sunset"), "tile");
    expect(line.querySelector(".tile-countdown-slot")).toBeNull();
    expect(text(line)).toBe("High · Sunset 17:03");
  });
});
