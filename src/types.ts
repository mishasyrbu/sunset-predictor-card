export interface HassEntity {
  entity_id?: string;
  state: string;
  attributes: Record<string, unknown>;
  last_updated?: string;
}

export interface HomeAssistant {
  states: Record<string, HassEntity | undefined>;
  language?: string;
  locale?: {
    language?: string;
    time_format?: "language" | "system" | "12" | "24";
  };
  config?: {
    latitude?: number;
    longitude?: number;
    unit_system?: { temperature?: string; length?: string };
  };
  themes?: { darkMode?: boolean };
}

export const WEATHER_ITEMS = [
  "clouds",
  "humidity",
  "rain",
  "temperature",
  "wind",
  "visibility",
  "pressure",
  "aqi",
] as const;

export type WeatherItemKey = (typeof WEATHER_ITEMS)[number];

export type Layout = "full" | "compact" | "tile";
export type UnitSystem = "auto" | "metric" | "imperial";
export type TimeFormat = "auto" | "12h" | "24h";

export interface ActionConfig {
  action: "more-info" | "toggle" | "navigate" | "url" | "perform-action" | "call-service" | "assist" | "none";
  [key: string]: unknown;
}

export interface CardConfig {
  type: string;
  entity: string;
  layout?: Layout;
  title?: string;
  show_explanation?: boolean;
  show_timeline?: boolean;
  show_weather_details?: boolean;
  /** List of items to show. The v1 object form ({ clouds: true, ... }) is still accepted. */
  weather_items?: WeatherItemKey[] | Partial<Record<WeatherItemKey, boolean>>;
  units?: UnitSystem;
  time_format?: TimeFormat;
  tap_action?: ActionConfig;
  hold_action?: ActionConfig;
  double_tap_action?: ActionConfig;
}

export interface SunsetPredictionAttributes {
  [key: string]: unknown;
  label?: string;
  explanation?: string;
  confidence?: string;
  target_date?: string;
  /** "sunset" or "sunrise": the event the score is for. Sent by integration 1.3.0 and newer. */
  prediction_type?: string;
  sunset_time?: string;
  sunrise_time?: string;
  timezone?: string;
  location?: string;
  cloud_cover?: number;
  humidity?: number;
  visibility?: number;
  wind_speed?: number;
  wind_degree?: number;
  rain_probability?: number;
  condition?: string;
  temperature?: number;
  dew_point?: number;
  pressure?: number;
  aqi?: number;
  friendly_name?: string;
}

export const DEFAULT_WEATHER_ITEMS: WeatherItemKey[] = ["clouds", "humidity", "rain", "temperature"];

export const DEFAULT_CONFIG: Partial<CardConfig> = {
  layout: "full",
  show_explanation: true,
  show_timeline: true,
  show_weather_details: true,
  units: "auto",
  time_format: "auto",
  tap_action: { action: "more-info" },
};

/** Normalise list or legacy object form of `weather_items` to an ordered list. */
export function resolveWeatherItems(items: CardConfig["weather_items"]): WeatherItemKey[] {
  if (items === undefined) return [...DEFAULT_WEATHER_ITEMS];
  if (Array.isArray(items)) {
    return WEATHER_ITEMS.filter((key) => items.includes(key));
  }
  // v1 object form: every item defaulted to on, so only `false` hides one.
  return WEATHER_ITEMS.filter((key) => items[key] !== false);
}

/** True for a sensor entity created by the Sunset Predictor integration. */
export function isSunsetPredictorEntity(entityId: string, entity: HassEntity | undefined): boolean {
  if (!entityId.startsWith("sensor.") || !entity) return false;
  const attrs = entity.attributes;
  return "sunset_time" in attrs && "label" in attrs && "target_date" in attrs;
}

/* Score bands follow the API thresholds (Very High ≥90, High ≥70, Moderate ≥40, Low). */
export type ScoreBand = "epic" | "good" | "fair" | "poor";

export function getScoreBand(score: number): ScoreBand {
  if (score >= 90) return "epic";
  if (score >= 70) return "good";
  if (score >= 40) return "fair";
  return "poor";
}

/**
 * Band colours per theme. Dark values match sunset-predictor.com; light values
 * are darker shades of the same hues so text keeps ≥4.5:1 contrast on white.
 */
export const SCORE_COLORS: Record<"dark" | "light", Record<ScoreBand, string>> = {
  dark: { epic: "#a78bfa", good: "#fb923c", fair: "#fbbf24", poor: "#94a3b8" },
  light: { epic: "#6d28d9", good: "#c2410c", fair: "#a16207", poor: "#475569" },
};

export function shouldUseImperial(hass: HomeAssistant | undefined, units: UnitSystem | undefined): boolean {
  if (units === "imperial") return true;
  if (units === "metric") return false;
  return hass?.config?.unit_system?.temperature === "°F";
}

/** Rain probability arrives as 0–1 from the API; tolerate a value already in percent. */
export function rainPercent(raw: number): number {
  return raw <= 1 ? Math.round(raw * 100) : Math.round(raw);
}

export function formatWeatherValue(
  key: WeatherItemKey,
  raw: number | null | undefined,
  imperial: boolean
): string {
  if (raw == null || Number.isNaN(raw)) return "—";
  switch (key) {
    case "clouds":
    case "humidity":
      return `${Math.round(raw)}%`;
    case "rain":
      return `${rainPercent(raw)}%`;
    case "wind":
      return imperial ? `${(raw * 2.237).toFixed(1)} mph` : `${raw.toFixed(1)} m/s`;
    case "temperature":
      return imperial ? `${Math.round((raw * 9) / 5 + 32)}°F` : `${Math.round(raw)}°C`;
    case "visibility":
      return imperial ? `${(raw / 1609.34).toFixed(1)} mi` : `${(raw / 1000).toFixed(1)} km`;
    case "pressure":
      return imperial ? `${(raw * 0.02953).toFixed(2)} inHg` : `${Math.round(raw)} hPa`;
    case "aqi":
      return `${raw}/5`;
  }
}

/** Sensor attribute holding each weather item's raw value. */
export const WEATHER_ATTRIBUTE: Record<WeatherItemKey, keyof SunsetPredictionAttributes> = {
  clouds: "cloud_cover",
  humidity: "humidity",
  rain: "rain_probability",
  temperature: "temperature",
  wind: "wind_speed",
  visibility: "visibility",
  pressure: "pressure",
  aqi: "aqi",
};

export const WEATHER_ICON: Record<WeatherItemKey, string> = {
  clouds: "mdi:weather-cloudy",
  humidity: "mdi:water-percent",
  rain: "mdi:weather-rainy",
  temperature: "mdi:thermometer",
  wind: "mdi:weather-windy",
  visibility: "mdi:eye-outline",
  pressure: "mdi:gauge",
  aqi: "mdi:leaf",
};

/** English labels for the editor (the editor follows HA's own English-first convention). */
export const WEATHER_ITEM_LABELS: Record<WeatherItemKey, string> = {
  clouds: "Clouds",
  humidity: "Humidity",
  rain: "Rain probability",
  temperature: "Temperature",
  wind: "Wind",
  visibility: "Visibility",
  pressure: "Pressure",
  aqi: "Air quality (AQI)",
};
