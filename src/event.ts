/*
 * Which event the sensor scores (sunset or sunrise), and where "now" stands
 * relative to it. Kept free of Lit so it can be unit-tested.
 */

import type { SunsetPredictionAttributes } from "./types";
import { getEveningPhases, getMorningPhases } from "./sun";

export type SunEventKind = "sunset" | "sunrise";
export type Phase = "before" | "golden" | "blue" | "after";

/** Golden and blue hour windows around the event, in the order the card draws them. */
export interface EventWindows {
  goldenStart: Date;
  goldenEnd: Date;
  blueStart: Date;
  blueEnd: Date;
}

export interface EventState {
  kind: SunEventKind;
  /** Time of the sunset or sunrise, or null if the sensor has no valid time for it. */
  event: Date | null;
  /** Null when the windows can't be computed for the sensor's location. */
  windows: EventWindows | null;
  phase: Phase;
  /** Milliseconds until the event, or null once it has passed (or is unknown). */
  msUntil: number | null;
}

/**
 * "sunrise" only when the sensor says so. Anything else, including a sensor
 * without `prediction_type` (integration older than 1.3.0), is a sunset.
 */
export function getEventKind(attrs: SunsetPredictionAttributes): SunEventKind {
  return String(attrs.prediction_type ?? "").toLowerCase() === "sunrise" ? "sunrise" : "sunset";
}

function parseTime(value: string | undefined): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function getWindows(kind: SunEventKind, event: Date, lat: number, lon: number): EventWindows | null {
  if (kind === "sunrise") {
    const p = getMorningPhases(event, lat, lon);
    return p && { blueStart: p.blueStart, blueEnd: p.sunrise, goldenStart: p.sunrise, goldenEnd: p.goldenEnd };
  }
  const p = getEveningPhases(event, lat, lon);
  return p && { goldenStart: p.goldenStart, goldenEnd: p.sunset, blueStart: p.sunset, blueEnd: p.blueEnd };
}

export function getEventState(
  attrs: SunsetPredictionAttributes,
  now: Date,
  lat: number | undefined,
  lon: number | undefined
): EventState {
  const kind = getEventKind(attrs);
  const event = parseTime(kind === "sunrise" ? attrs.sunrise_time : attrs.sunset_time);
  const windows = event && lat !== undefined && lon !== undefined ? getWindows(kind, event, lat, lon) : null;

  let phase: Phase = "after";
  let msUntil: number | null = null;
  if (event) {
    const t = now.getTime();
    // The window that leads up to the event, and the one that follows it.
    const [lead, trail]: [Phase, Phase] = kind === "sunrise" ? ["blue", "golden"] : ["golden", "blue"];
    if (t < event.getTime()) {
      const leadStart = windows && (kind === "sunrise" ? windows.blueStart : windows.goldenStart);
      phase = leadStart && t >= leadStart.getTime() ? lead : "before";
      msUntil = event.getTime() - t;
    } else if (windows) {
      const trailEnd = kind === "sunrise" ? windows.goldenEnd : windows.blueEnd;
      phase = t < trailEnd.getTime() ? trail : "after";
    }
  }

  return { kind, event, windows, phase, msUntil };
}
