import { LitElement, html, css, TemplateResult, CSSResultGroup, nothing } from "lit";
import { property, state } from "lit/decorators.js";
import {
  CardConfig,
  HomeAssistant,
  DEFAULT_CONFIG,
  WEATHER_ITEMS,
  WEATHER_ITEM_LABELS,
  resolveWeatherItems,
} from "./types";

type Schema = Record<string, unknown>;

const LABELS: Record<string, string> = {
  entity: "Sunset Predictor sensor",
  layout: "Layout",
  title: "Title (defaults to the location)",
  content: "Content",
  show_explanation: "Explanation",
  show_timeline: "Golden and blue hour timeline",
  show_weather_details: "Weather",
  weather_items: "Weather items",
  formatting: "Units and time",
  units: "Units",
  time_format: "Time format",
  interactions: "Interactions",
  tap_action: "Tap action",
  hold_action: "Hold action",
  double_tap_action: "Double tap action",
};

const HELPERS: Record<string, string> = {
  entity:
    "“Next sun event” shows the sunrise forecast once the sunset is over (integration 1.3.0 or newer). “Sunset Prediction” always shows the sunset.",
  show_timeline: "Uses your Home Assistant home location. Hidden when the sensor is set up for a different place.",
};

function buildSchema(config: CardConfig): Schema[] {
  const layout = config.layout ?? "full";
  const content: Schema[] =
    layout === "full"
      ? [
          { name: "show_explanation", selector: { boolean: {} } },
          { name: "show_timeline", selector: { boolean: {} } },
          { name: "show_weather_details", selector: { boolean: {} } },
          ...(config.show_weather_details !== false
            ? [
                {
                  name: "weather_items",
                  selector: {
                    select: {
                      multiple: true,
                      mode: "list",
                      options: WEATHER_ITEMS.map((key) => ({ value: key, label: WEATHER_ITEM_LABELS[key] })),
                    },
                  },
                },
              ]
            : []),
        ]
      : [];

  return [
    {
      name: "entity",
      required: true,
      selector: { entity: { filter: [{ domain: "sensor", integration: "sunset_predictor" }] } },
    },
    {
      name: "layout",
      selector: {
        select: {
          mode: "box",
          options: [
            { value: "full", label: "Full" },
            { value: "compact", label: "Compact" },
            { value: "tile", label: "Tile" },
          ],
        },
      },
    },
    { name: "title", selector: { text: {} } },
    ...(content.length
      ? [{ name: "content", type: "expandable", flatten: true, icon: "mdi:text-short", schema: content }]
      : []),
    {
      name: "formatting",
      type: "expandable",
      flatten: true,
      icon: "mdi:ruler",
      schema: [
        {
          name: "units",
          selector: {
            select: {
              mode: "dropdown",
              options: [
                { value: "auto", label: "From my profile" },
                { value: "metric", label: "Metric (°C, m/s, km)" },
                { value: "imperial", label: "Imperial (°F, mph, mi)" },
              ],
            },
          },
        },
        {
          name: "time_format",
          selector: {
            select: {
              mode: "dropdown",
              options: [
                { value: "auto", label: "From my profile" },
                { value: "12h", label: "12-hour" },
                { value: "24h", label: "24-hour" },
              ],
            },
          },
        },
      ],
    },
    {
      name: "interactions",
      type: "expandable",
      flatten: true,
      icon: "mdi:gesture-tap",
      schema: [
        { name: "tap_action", selector: { ui_action: { default_action: "more-info" } } },
        { name: "hold_action", selector: { ui_action: { default_action: "none" } } },
        { name: "double_tap_action", selector: { ui_action: { default_action: "none" } } },
      ],
    },
  ];
}

export class SunsetPredictorCardEditor extends LitElement {
  @property({ attribute: false }) public hass?: HomeAssistant;
  @state() private _config?: CardConfig;

  setConfig(config: CardConfig): void {
    this._config = config;
  }

  protected render(): TemplateResult | typeof nothing {
    if (!this.hass || !this._config) return nothing;

    const data = {
      ...DEFAULT_CONFIG,
      ...this._config,
      weather_items: resolveWeatherItems(this._config.weather_items),
    };

    return html`
      <ha-form
        .hass=${this.hass}
        .data=${data}
        .schema=${buildSchema(this._config)}
        .computeLabel=${(s: { name: string }) => LABELS[s.name] ?? s.name}
        .computeHelper=${(s: { name: string }) => HELPERS[s.name]}
        @value-changed=${this._valueChanged}
      ></ha-form>
    `;
  }

  private _valueChanged(ev: CustomEvent): void {
    ev.stopPropagation();
    const next: Record<string, unknown> = { ...ev.detail.value };
    const original = (this._config ?? {}) as unknown as Record<string, unknown>;

    // Don't write defaults the user never set into their YAML.
    for (const [key, value] of Object.entries(DEFAULT_CONFIG)) {
      if (!(key in original) && JSON.stringify(next[key]) === JSON.stringify(value)) {
        delete next[key];
      }
    }
    if (!("weather_items" in original) && JSON.stringify(next.weather_items) === JSON.stringify(resolveWeatherItems(undefined))) {
      delete next.weather_items;
    }
    for (const [key, value] of Object.entries(next)) {
      if (value === undefined || value === "") delete next[key];
    }

    // Keep type and entity first so the YAML view reads like other cards.
    const { type, entity, ...rest } = next;
    this.dispatchEvent(
      new CustomEvent("config-changed", {
        detail: { config: { type, entity, ...rest } },
        bubbles: true,
        composed: true,
      })
    );
  }

  static get styles(): CSSResultGroup {
    return css`
      :host {
        display: block;
      }
    `;
  }
}

customElements.define("sunset-predictor-card-editor", SunsetPredictorCardEditor);
