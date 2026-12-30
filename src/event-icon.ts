import { html, TemplateResult } from "lit";
import type { SunEventKind } from "./event";

/*
 * The card draws its own sunset and sunrise marks. Home Assistant's pair
 * (mdi:weather-sunset-down / -up) differs only by a small chevron under the sun,
 * which is hard to tell apart at the 14–16 px the card shows them at. Here the sun
 * sits on the horizon and a full arrow above it points down for a sunset, up for a
 * sunrise.
 */
const SUN_ON_HORIZON = "M3 19H21M7 19a5 5 0 0 1 10 0M6.6 13.6 5.2 12.2M17.4 13.6 18.8 12.2";
const ARROW_SHAFT = "M12 2.5V9.5";
const ARROW_HEAD: Record<SunEventKind, string> = {
  sunset: "M8.5 6 12 9.5 15.5 6",
  sunrise: "M8.5 6 12 2.5 15.5 6",
};

/** SVG path data (24 × 24 grid, drawn as 2 px round strokes) for the mark of an event. */
export function eventIconPath(kind: SunEventKind): string {
  return `${SUN_ON_HORIZON}${ARROW_SHAFT}${ARROW_HEAD[kind]}`;
}

/** Decorative: the event's name is always in the text next to it, visible or for screen readers. */
export function eventIcon(kind: SunEventKind): TemplateResult {
  return html`<svg class="event-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d=${eventIconPath(kind)}></path>
  </svg>`;
}
