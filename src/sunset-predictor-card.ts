import { LitElement, html, nothing, TemplateResult, PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import {
  CardConfig,
  HomeAssistant,
  HassEntity,
  SunsetPredictionAttributes,
  DEFAULT_CONFIG,
  SCORE_COLORS,
  ScoreBand,
  WEATHER_ATTRIBUTE,
  WEATHER_ICON,
  WeatherItemKey,
  formatWeatherValue,
  getScoreBand,
  isSunsetPredictorEntity,
  resolveWeatherItems,
  shouldUseImperial,
} from "./types";
import { RTL_LANGUAGES, resolveLanguage, translate, translateLabel, StringKey } from "./i18n";
import { formatCountdown, formatTargetDay, formatTime, intlLocale, resolveHour12, TimeContext } from "./format";
import { EventWindows, Phase, SunEventKind, getEventKind, getEventState } from "./event";
import { eventIcon } from "./event-icon";
import { GestureController, fireAction, hasAction } from "./actions";
import { cardStyles } from "./styles";
import "./editor";

const RING_RADIUS = 52;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const TICK_MS = 30_000;

interface ViewModel {
  score: number;
  band: ScoreBand;
  label: string;
  title: string;
  day: string;
  confidence: string;
  explanation: string;
  /** "sunset", or "sunrise" when the sensor scores the next sunrise. */
  kind: SunEventKind;
  eventText: string;
  countdown: string;
  phase: Phase;
  windows: EventWindows | null;
  time: TimeContext;
  attrs: SunsetPredictionAttributes;
}

class SunsetPredictorCard extends LitElement {
  @property({ attribute: false }) public hass?: HomeAssistant;
  @state() private _config?: CardConfig;
  @state() private _now = Date.now();
  private _tick?: ReturnType<typeof setInterval>;
  private _gestures = new GestureController(
    () => this._config as CardConfig,
    (kind) => this._config && fireAction(this, this._config, kind)
  );

  static styles = cardStyles;

  static getConfigElement(): HTMLElement {
    return document.createElement("sunset-predictor-card-editor");
  }

  static getStubConfig(hass?: HomeAssistant): Partial<CardConfig> {
    const entity = Object.keys(hass?.states ?? {}).find((id) => isSunsetPredictorEntity(id, hass?.states[id]));
    return { entity: entity ?? "sensor.sunset_prediction" };
  }

  setConfig(config: CardConfig): void {
    if (!config || !config.entity) {
      throw new Error("Choose a Sunset Predictor sensor in the entity field");
    }
    this._config = { ...DEFAULT_CONFIG, ...config };
  }

  getCardSize(): number {
    const layout = this._config?.layout ?? "full";
    if (layout === "tile") return 1;
    if (layout === "compact") return 2;
    let size = 3;
    if (this._config?.show_explanation !== false) size += 1;
    if (this._config?.show_timeline !== false) size += 1;
    if (this._config?.show_weather_details !== false) size += 1;
    return size;
  }

  /** Sizing for the Sections view (HA 2024.11+). */
  getGridOptions(): Record<string, number | string> {
    switch (this._config?.layout) {
      case "tile":
        return { columns: 6, rows: 1, min_columns: 3, min_rows: 1, max_rows: 1 };
      case "compact":
        return { columns: 6, rows: 2, min_columns: 6, min_rows: 2 };
      default:
        return { columns: 12, rows: "auto", min_columns: 6 };
    }
  }

  connectedCallback(): void {
    super.connectedCallback();
    this._now = Date.now();
    this._tick = setInterval(() => (this._now = Date.now()), TICK_MS);
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    if (this._tick) clearInterval(this._tick);
    this._tick = undefined;
    this._gestures.dispose();
  }

  protected shouldUpdate(changed: PropertyValues): boolean {
    if (!this._config) return false;
    if (changed.has("_config") || changed.has("_now") || !changed.has("hass")) return true;
    // Only re-render for hass changes that affect this card.
    const old = changed.get("hass") as HomeAssistant | undefined;
    if (!old || !this.hass) return true;
    return (
      old.states[this._config.entity] !== this.hass.states[this._config.entity] ||
      old.language !== this.hass.language ||
      old.locale !== this.hass.locale ||
      old.themes?.darkMode !== this.hass.themes?.darkMode ||
      old.config !== this.hass.config
    );
  }

  private get _language(): string {
    return resolveLanguage(this.hass?.locale?.language ?? this.hass?.language);
  }

  private _t(key: StringKey, params?: Record<string, string>): string {
    return translate(this._language, key, params);
  }

  protected render(): TemplateResult | typeof nothing {
    const config = this._config;
    if (!config) return nothing;
    const layout = config.layout ?? "full";

    if (!this.hass) {
      return html`<ha-card class="placeholder ${layout}" aria-busy="true"></ha-card>`;
    }

    const stateObj = this.hass.states[config.entity];
    if (!stateObj) {
      return html`<ha-card class="message warning">${this._t("entity_not_found", { entity: config.entity })}</ha-card>`;
    }

    const score = Number(stateObj.state);
    if (stateObj.state === "unavailable" || stateObj.state === "unknown" || Number.isNaN(score)) {
      return html`<ha-card class="message ${layout}">
        <span class="name">${this._title(stateObj)}</span>
        <span class="secondary">${this._t("unavailable")}</span>
      </ha-card>`;
    }

    const vm = this._viewModel(stateObj, score);
    const actionable = hasAction(config.tap_action) || hasAction(config.hold_action) || hasAction(config.double_tap_action);
    const dark = this.hass.themes?.darkMode ?? true;
    const color = SCORE_COLORS[dark ? "dark" : "light"][vm.band];
    const content =
      layout === "tile" ? this._renderTile(vm) : layout === "compact" ? this._renderCompact(vm) : this._renderFull(vm);

    return html`
      <ha-card
        class="${layout} ${actionable ? "actionable" : ""} ${RTL_LANGUAGES.has(this._language) ? "rtl" : ""}"
        style="--sp-score: var(--sp-color-${vm.band}, ${color})"
        role=${actionable ? "button" : nothing}
        tabindex=${actionable ? "0" : nothing}
        aria-label=${actionable ? this._summary(vm) : nothing}
        @pointerdown=${actionable ? this._gestures.onPointerDown : nothing}
        @pointermove=${actionable ? this._gestures.onPointerMove : nothing}
        @pointercancel=${actionable ? this._gestures.onPointerCancel : nothing}
        @click=${actionable ? this._gestures.onClick : nothing}
        @keydown=${actionable ? this._gestures.onKeyDown : nothing}
      >
        ${actionable ? html`<ha-ripple></ha-ripple>` : nothing} ${content}
      </ha-card>
    `;
  }

  /* ---------- data ---------- */

  private _title(stateObj: HassEntity): string {
    const attrs = stateObj.attributes as SunsetPredictionAttributes;
    return this._config?.title || attrs.location || attrs.friendly_name || this._t(getEventKind(attrs));
  }

  private _viewModel(stateObj: HassEntity, score: number): ViewModel {
    const config = this._config as CardConfig;
    const attrs = stateObj.attributes as SunsetPredictionAttributes;
    const lang = this._language;
    const locale = intlLocale(this.hass);
    const time: TimeContext = {
      locale,
      hour12: resolveHour12(this.hass, config.time_format),
      timeZone: attrs.timezone || undefined,
    };
    const now = new Date(this._now);
    const event = getEventState(attrs, now, this.hass?.config?.latitude, this.hass?.config?.longitude);
    const countdown = event.msUntil !== null ? formatCountdown(event.msUntil, lang, locale) : "";

    const confidenceKey = `confidence_${(attrs.confidence ?? "").toLowerCase()}` as StringKey;
    const confidence = ["confidence_high", "confidence_medium", "confidence_low"].includes(confidenceKey)
      ? translate(lang, confidenceKey)
      : "";

    return {
      score: Math.round(Math.min(100, Math.max(0, score))),
      band: getScoreBand(score),
      label: translateLabel(lang, attrs.label),
      title: this._title(stateObj),
      day: formatTargetDay(attrs.target_date, now, time.timeZone, lang, locale),
      confidence,
      explanation: attrs.explanation ?? "",
      kind: event.kind,
      eventText: formatTime(event.event, time),
      countdown,
      phase: event.phase,
      windows: event.windows,
      time,
      attrs,
    };
  }

  private _summary(vm: ViewModel): string {
    return `${vm.title}: ${vm.label}, ${vm.score}/100. ${this._t(vm.kind)} ${vm.eventText}${vm.countdown ? `, ${vm.countdown}` : ""}`;
  }

  /* ---------- pieces ---------- */

  private _ring(vm: ViewModel, size: number, stroke: number): TemplateResult {
    const offset = RING_CIRCUMFERENCE * (1 - vm.score / 100);
    return html`
      <div class="ring" style="width:${size}px;height:${size}px" role="img" aria-label="${vm.label}, ${vm.score}/100">
        <svg viewBox="0 0 128 128" aria-hidden="true">
          <circle class="ring-track" cx="64" cy="64" r=${RING_RADIUS} stroke-width=${stroke}></circle>
          <circle
            class="ring-fill"
            cx="64"
            cy="64"
            r=${RING_RADIUS}
            stroke-width=${stroke}
            stroke-dasharray=${RING_CIRCUMFERENCE}
            stroke-dashoffset=${offset}
          ></circle>
        </svg>
        <div class="ring-value" aria-hidden="true">
          <span class="score">${vm.score}</span>
        </div>
      </div>
    `;
  }

  private _eventLine(vm: ViewModel): TemplateResult {
    return html`<span class="sunset-line"
      >${eventIcon(vm.kind)}${this._t(vm.kind)} <strong>${vm.eventText}</strong>${vm.countdown
        ? html`<span class="countdown"> · ${vm.countdown}</span>`
        : nothing}</span
    >`;
  }

  /**
   * Compact: one line that must not wrap. The time is never cut; the word shortens
   * first, and is only spoken, not shown, when the card is too narrow for it (styles.ts).
   * The space after the word is for screen readers; a flex row does not draw it.
   */
  private _compactEventLine(vm: ViewModel): TemplateResult {
    return html`<span class="sunset-line event-row"
      >${eventIcon(vm.kind)}<span class="event-word">${this._t(vm.kind)}</span>
      <strong>${vm.eventText}</strong></span
    >`;
  }

  private _timeline(vm: ViewModel): TemplateResult | typeof nothing {
    const w = vm.windows;
    if (!w) return nothing;
    // Evening: golden hour, sunset, blue hour. Morning: blue hour, sunrise, golden hour.
    const morning = vm.kind === "sunrise";
    const first = morning ? w.blueStart.getTime() : w.goldenStart.getTime();
    const last = morning ? w.goldenEnd.getTime() : w.blueEnd.getTime();
    const eventAt = morning ? w.goldenStart.getTime() : w.blueStart.getTime();
    const start = first - 30 * 60_000;
    const end = last + 15 * 60_000;
    const pos = (t: number) => `${(((t - start) / (end - start)) * 100).toFixed(2)}%`;
    const width = (a: number, b: number) => `${(((b - a) / (end - start)) * 100).toFixed(2)}%`;
    const now = this._now;
    const showNow = now >= start && now <= end;
    const goldenText = `${formatTime(w.goldenStart, vm.time)}–${formatTime(w.goldenEnd, vm.time)}`;
    const blueText = `${formatTime(w.blueStart, vm.time)}–${formatTime(w.blueEnd, vm.time)}`;

    const golden = html`<span class="phase ${vm.phase === "golden" ? "active" : ""}">
      <span class="dot golden"></span>${this._t("golden_hour")} <span class="tn">${goldenText}</span>
    </span>`;
    const blue = html`<span class="phase ${vm.phase === "blue" ? "active" : ""}">
      <span class="dot blue"></span>${this._t("blue_hour")} <span class="tn">${blueText}</span>
    </span>`;

    return html`
      <div class="timeline ${morning ? "morning" : ""}">
        <div class="track" aria-hidden="true">
          <span class="band golden" style="inset-inline-start:${pos(w.goldenStart.getTime())};width:${width(w.goldenStart.getTime(), w.goldenEnd.getTime())}"></span>
          <span class="band blue" style="inset-inline-start:${pos(w.blueStart.getTime())};width:${width(w.blueStart.getTime(), w.blueEnd.getTime())}"></span>
          <span class="sun" style="inset-inline-start:${pos(eventAt)}"></span>
          ${showNow ? html`<span class="now" style="inset-inline-start:${pos(now)}"></span>` : nothing}
        </div>
        <div class="phases">${morning ? html`${blue}${golden}` : html`${golden}${blue}`}</div>
      </div>
    `;
  }

  private _chips(vm: ViewModel): TemplateResult | typeof nothing {
    const imperial = shouldUseImperial(this.hass, this._config?.units);
    // Coerce: attributes from templates or older integrations can arrive as strings.
    const raw = (key: WeatherItemKey): number | null => {
      const value = vm.attrs[WEATHER_ATTRIBUTE[key]];
      if (value === null || value === undefined || value === "") return null;
      const n = Number(value);
      return Number.isFinite(n) ? n : null;
    };
    const items = resolveWeatherItems(this._config?.weather_items).filter((key) => raw(key) !== null);
    if (!items.length) return nothing;
    return html`
      <div class="chips">
        ${items.map((key: WeatherItemKey) => {
          const label = this._t(key);
          const value = formatWeatherValue(key, raw(key), imperial);
          return html`<span class="chip" title=${label}>
            <ha-icon icon=${WEATHER_ICON[key]}></ha-icon>
            <span class="visually-hidden">${label}</span>
            <span class="tn">${value}</span>
          </span>`;
        })}
      </div>
    `;
  }

  /* ---------- layouts ---------- */

  private _renderFull(vm: ViewModel): TemplateResult {
    const c = this._config as CardConfig;
    return html`
      <div class="head">
        <div class="head-text">
          <span class="name">${vm.title}</span>
          ${vm.day ? html`<span class="secondary">${vm.day}</span>` : nothing}
        </div>
        ${vm.confidence ? html`<span class="pill">${vm.confidence}</span>` : nothing}
      </div>
      <div class="hero">
        ${this._ring(vm, 84, 11)}
        <div class="hero-text">
          <span class="label">${vm.label}</span>
          ${this._eventLine(vm)}
        </div>
      </div>
      ${c.show_explanation !== false && vm.explanation
        ? html`<p class="explanation" title=${vm.explanation}>${vm.explanation}</p>`
        : nothing}
      ${c.show_timeline !== false ? this._timeline(vm) : nothing}
      ${c.show_weather_details !== false ? this._chips(vm) : nothing}
    `;
  }

  private _renderCompact(vm: ViewModel): TemplateResult {
    // Narrow by design (6 of 12 columns): the countdown gets its own line,
    // and the day only shows when there's no countdown to imply "today".
    const meta = [vm.countdown || vm.day, vm.title].filter(Boolean).join(" · ");
    return html`
      <div class="compact-row">
        ${this._ring(vm, 64, 12)}
        <div class="compact-text">
          <span class="label ellipsis">${vm.label}</span>
          ${this._compactEventLine(vm)}
          <span class="secondary ellipsis">${meta}</span>
        </div>
      </div>
    `;
  }

  private _renderTile(vm: ViewModel): TemplateResult {
    return html`
      <div class="tile-row">
        <span class="badge" role="img" aria-label="${vm.label}, ${vm.score}/100">${vm.score}</span>
        <div class="tile-text">
          <span class="name ellipsis">${vm.title}</span>
          ${this._tileLine(vm)}
        </div>
      </div>
    `;
  }

  /**
   * The tile has no room for a "Sunset" / "Sunrise" label, and a translated one would
   * push the time out of view in most languages: the icon marks the event instead.
   * When the line is too long the countdown shortens first and goes once only a stub
   * would be left, then the label shortens; the time is never cut. Each piece carries
   * its own separator (white-space: pre), so no stray dot is left behind.
   */
  private _tileLine(vm: ViewModel): TemplateResult {
    return html`<span class="secondary tile-line"
      >${vm.label ? html`<span class="tile-label">${vm.label}</span>` : nothing}<span class="tile-event"
        >${vm.label ? " · " : ""}${eventIcon(vm.kind)}<span class="visually-hidden">${this._t(vm.kind)} </span
        >${vm.eventText}</span
      >${vm.countdown
        ? html`<span class="tile-countdown-slot"><span class="tile-countdown"> · ${vm.countdown}</span></span>`
        : nothing}</span
    >`;
  }
}

customElements.define("sunset-predictor-card", SunsetPredictorCard);

declare global {
  interface Window {
    customCards?: Array<Record<string, unknown>>;
  }
}

window.customCards = window.customCards || [];
window.customCards.push({
  type: "sunset-predictor-card",
  name: "Sunset Predictor",
  description: "Sunset or next sunrise quality score, countdown and golden hour from sunset-predictor.com",
  preview: true,
  documentationURL: "https://github.com/mishasyrbu/sunset-predictor-card",
});
