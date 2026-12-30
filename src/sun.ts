/*
 * Sun-phase times for the golden/blue hour timeline.
 *
 * A minimal port of the SunCalc formulas (https://github.com/mourner/suncalc,
 * BSD-2-Clause) that sunset-predictor.com uses, so the card's windows match
 * the website. Evening: golden hour starts when the sun drops to +6°, the sun
 * sets at -0.833°, and blue hour ends at civil dusk (-6°). Morning is the
 * mirror: blue hour starts at civil dawn (-6°), the sun rises at -0.833°, and
 * golden hour ends when the sun reaches +6°.
 */

const RAD = Math.PI / 180;
const DAY_MS = 86_400_000;
const J1970 = 2440588;
const J2000 = 2451545;
const J0 = 0.0009;
const OBLIQUITY = RAD * 23.4397;

const toDays = (date: Date): number => date.valueOf() / DAY_MS - 0.5 + J1970 - J2000;
const fromJulian = (j: number): Date => new Date((j + 0.5 - J1970) * DAY_MS);

const solarMeanAnomaly = (d: number): number => RAD * (357.5291 + 0.98560028 * d);

function eclipticLongitude(m: number): number {
  const center = RAD * (1.9148 * Math.sin(m) + 0.02 * Math.sin(2 * m) + 0.0003 * Math.sin(3 * m));
  const perihelion = RAD * 102.9372;
  return m + center + perihelion + Math.PI;
}

const declination = (l: number): number => Math.asin(Math.sin(OBLIQUITY) * Math.sin(l));
const julianCycle = (d: number, lw: number): number => Math.round(d - J0 - lw / (2 * Math.PI));
const approxTransit = (ht: number, lw: number, n: number): number => J0 + (ht + lw) / (2 * Math.PI) + n;
const solarTransitJ = (ds: number, m: number, l: number): number =>
  J2000 + ds + 0.0053 * Math.sin(m) - 0.0069 * Math.sin(2 * l);

function hourAngle(h: number, phi: number, dec: number): number {
  return Math.acos((Math.sin(h) - Math.sin(phi) * Math.sin(dec)) / (Math.cos(phi) * Math.cos(dec)));
}

type DayHalf = "morning" | "evening";

/**
 * Time in the morning or evening of `date`'s solar day when the sun's centre
 * reaches `altitudeDeg`, or null if it never does.
 */
function timeAt(half: DayHalf, altitudeDeg: number, date: Date, lat: number, lon: number): Date | null {
  const lw = RAD * -lon;
  const phi = RAD * lat;
  const n = julianCycle(toDays(date), lw);
  const ds = approxTransit(0, lw, n);
  const m = solarMeanAnomaly(ds);
  const l = eclipticLongitude(m);
  const dec = declination(l);
  const w = hourAngle(altitudeDeg * RAD, phi, dec);
  if (Number.isNaN(w)) return null;
  const evening = solarTransitJ(approxTransit(w, lw, n), m, l);
  if (half === "evening") return fromJulian(evening);
  // The morning crossing is as long before solar noon as the evening one is after it.
  const noon = solarTransitJ(ds, m, l);
  return fromJulian(noon - (evening - noon));
}

export interface EveningPhases {
  goldenStart: Date;
  sunset: Date;
  blueEnd: Date;
}

/** How far the computed sunset may drift from the API's before we distrust the coordinates. */
export const MAX_SUNSET_DRIFT_MS = 15 * 60_000;

/**
 * Golden hour start and blue hour end around `apiSunset`, computed at `lat`/`lon`.
 *
 * The integration can be configured for any coordinates, but the card only knows
 * Home Assistant's home location. If the sunset computed there is more than
 * MAX_SUNSET_DRIFT_MS away from the sensor's sunset, the sensor is for somewhere
 * else and we return null rather than draw a wrong timeline. Otherwise the
 * computed offsets are anchored on the API's sunset so all times agree.
 */
export function getEveningPhases(apiSunset: Date, lat: number, lon: number): EveningPhases | null {
  if (Number.isNaN(apiSunset.getTime()) || !Number.isFinite(lat) || !Number.isFinite(lon)) {
    return null;
  }
  const sunset = timeAt("evening", -0.833, apiSunset, lat, lon);
  const golden = timeAt("evening", 6, apiSunset, lat, lon);
  const dusk = timeAt("evening", -6, apiSunset, lat, lon);
  if (!sunset || !golden || !dusk) return null;
  if (Math.abs(sunset.getTime() - apiSunset.getTime()) > MAX_SUNSET_DRIFT_MS) return null;
  return {
    goldenStart: new Date(apiSunset.getTime() - (sunset.getTime() - golden.getTime())),
    sunset: apiSunset,
    blueEnd: new Date(apiSunset.getTime() + (dusk.getTime() - sunset.getTime())),
  };
}

export interface MorningPhases {
  blueStart: Date;
  sunrise: Date;
  goldenEnd: Date;
}

/**
 * Blue hour start and golden hour end around `apiSunrise`, computed at `lat`/`lon`.
 *
 * The morning mirror of getEveningPhases, with the same guard: null when the
 * sunrise computed at Home Assistant's home location is more than
 * MAX_SUNSET_DRIFT_MS away from the sensor's sunrise.
 */
export function getMorningPhases(apiSunrise: Date, lat: number, lon: number): MorningPhases | null {
  if (Number.isNaN(apiSunrise.getTime()) || !Number.isFinite(lat) || !Number.isFinite(lon)) {
    return null;
  }
  const sunrise = timeAt("morning", -0.833, apiSunrise, lat, lon);
  const golden = timeAt("morning", 6, apiSunrise, lat, lon);
  const dawn = timeAt("morning", -6, apiSunrise, lat, lon);
  if (!sunrise || !golden || !dawn) return null;
  if (Math.abs(sunrise.getTime() - apiSunrise.getTime()) > MAX_SUNSET_DRIFT_MS) return null;
  return {
    blueStart: new Date(apiSunrise.getTime() - (sunrise.getTime() - dawn.getTime())),
    sunrise: apiSunrise,
    goldenEnd: new Date(apiSunrise.getTime() + (golden.getTime() - sunrise.getTime())),
  };
}
