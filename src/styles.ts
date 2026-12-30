import { css } from "lit";

/*
 * Surfaces, text and dividers come from the active HA theme. The only colour the
 * card adds is --sp-score (set per score band, overridable with
 * --sp-color-epic / -good / -fair / -poor in a theme or card-mod).
 */
export const cardStyles = css`
  :host {
    display: block;
    height: 100%;
    --sp-fill: rgba(var(--rgb-primary-text-color, 127, 127, 127), 0.06);
    --sp-golden: var(--sp-color-golden-hour, #f59e0b);
    --sp-blue: var(--sp-color-blue-hour, #6366f1);
  }

  ha-card {
    height: 100%;
    box-sizing: border-box;
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 14px;
    position: relative;
    overflow: hidden;
  }

  ha-card.actionable {
    cursor: pointer;
  }

  ha-card:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: -2px;
  }

  .name {
    font-size: 16px;
    font-weight: 500;
    color: var(--primary-text-color);
    line-height: 1.3;
  }

  .secondary {
    font-size: 12px;
    color: var(--secondary-text-color);
    line-height: 1.4;
  }

  .ellipsis {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .tn {
    font-variant-numeric: tabular-nums;
  }

  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }

  /* ---------- placeholder / messages ---------- */

  ha-card.placeholder.full {
    min-height: 280px;
  }
  ha-card.placeholder.compact {
    min-height: 96px;
  }
  ha-card.placeholder.tile {
    min-height: 56px;
  }

  ha-card.message {
    justify-content: center;
    gap: 4px;
  }

  ha-card.warning {
    color: var(--warning-color, #ffa600);
    font-size: 14px;
  }

  /* ---------- ring ---------- */

  .ring {
    position: relative;
    flex: none;
  }

  .ring svg {
    width: 100%;
    height: 100%;
    transform: rotate(-90deg);
    display: block;
  }

  .ring-track {
    fill: none;
    stroke: var(--sp-fill);
  }

  .ring-fill {
    fill: none;
    stroke: var(--sp-score);
    stroke-linecap: round;
    transition: stroke-dashoffset 0.8s ease-out;
  }

  .ring-value {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    line-height: 1;
  }

  .ring-value .score {
    font-size: 28px;
    font-weight: 700;
    color: var(--sp-score);
    font-variant-numeric: tabular-nums;
  }

  .compact .ring-value .score {
    font-size: 20px;
  }

  .label {
    font-size: 22px;
    font-weight: 600;
    line-height: 1.15;
    color: var(--sp-score);
  }

  .sunset-line {
    font-size: 14px;
    color: var(--primary-text-color);
    font-variant-numeric: tabular-nums;
  }

  .sunset-line strong {
    font-weight: 600;
  }

  .countdown {
    color: var(--secondary-text-color);
  }

  /* ---------- sunset / sunrise mark ---------- */

  .event-icon {
    flex: none;
    width: 16px;
    height: 16px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
    vertical-align: -3px;
    margin-inline-end: 4px;
  }

  /* ---------- full ---------- */

  .head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 8px;
  }

  .head-text {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .pill {
    flex: none;
    font-size: 11px;
    font-weight: 500;
    padding: 3px 8px;
    border-radius: 999px;
    background: var(--sp-fill);
    color: var(--secondary-text-color);
    white-space: nowrap;
  }

  .hero {
    display: flex;
    align-items: center;
    gap: 16px;
  }

  .hero-text {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
  }

  .explanation {
    margin: 0;
    font-size: 13px;
    line-height: 1.5;
    color: var(--secondary-text-color);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  /* ---------- timeline ---------- */

  .timeline {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .track {
    position: relative;
    height: 8px;
    border-radius: 4px;
    background: var(--sp-fill);
  }

  .band {
    position: absolute;
    top: 0;
    bottom: 0;
  }

  .band.golden {
    border-start-start-radius: 4px;
    border-end-start-radius: 4px;
    background: linear-gradient(to right, transparent, var(--sp-golden));
  }

  .band.blue {
    border-start-end-radius: 4px;
    border-end-end-radius: 4px;
    background: linear-gradient(to right, var(--sp-blue), transparent);
  }

  .rtl .band.golden {
    background: linear-gradient(to left, transparent, var(--sp-golden));
  }

  .rtl .band.blue {
    background: linear-gradient(to left, var(--sp-blue), transparent);
  }

  /* Morning: blue hour leads up to the sunrise, golden hour follows it. */
  .morning .band.blue {
    border-radius: 0;
    border-start-start-radius: 4px;
    border-end-start-radius: 4px;
    background: linear-gradient(to right, transparent, var(--sp-blue));
  }

  .morning .band.golden {
    border-radius: 0;
    border-start-end-radius: 4px;
    border-end-end-radius: 4px;
    background: linear-gradient(to right, var(--sp-golden), transparent);
  }

  .rtl .morning .band.blue {
    background: linear-gradient(to left, transparent, var(--sp-blue));
  }

  .rtl .morning .band.golden {
    background: linear-gradient(to left, var(--sp-golden), transparent);
  }

  .sun {
    position: absolute;
    top: 50%;
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: var(--sp-golden);
    border: 2px solid var(--card-background-color, var(--ha-card-background, #fff));
    margin-top: -8px;
    margin-inline-start: -8px;
  }

  .now {
    position: absolute;
    top: -4px;
    bottom: -4px;
    width: 2px;
    border-radius: 1px;
    background: var(--primary-text-color);
    margin-inline-start: -1px;
  }

  .phases {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 4px 12px;
    font-size: 12px;
    color: var(--secondary-text-color);
  }

  .phase {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  .phase.active {
    color: var(--primary-text-color);
    font-weight: 500;
  }

  .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
  }

  .dot.golden {
    background: var(--sp-golden);
  }

  .dot.blue {
    background: var(--sp-blue);
  }

  .phase.active .dot {
    box-shadow: 0 0 0 3px rgba(var(--rgb-primary-text-color, 127, 127, 127), 0.12);
  }

  /* ---------- chips ---------- */

  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 10px;
    border-radius: 999px;
    background: var(--sp-fill);
    font-size: 13px;
    font-weight: 500;
    color: var(--primary-text-color);
  }

  .chip ha-icon {
    --mdc-icon-size: 16px;
    color: var(--secondary-text-color);
  }

  /* ---------- compact ---------- */

  ha-card.compact {
    justify-content: center;
  }

  .compact-row {
    display: flex;
    align-items: center;
    gap: 14px;
    min-width: 0;
  }

  .compact-text {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .compact .label {
    font-size: 17px;
  }

  /*
   * The event line: icon, word, time. It stays on one line and the time is never cut:
   * the word shortens first, and below the width where only a stub of it would be left
   * it is kept for screen readers only. The text column is the query container, so the
   * rule does not depend on the ring's size or the card's padding.
   */
  .compact-text {
    flex: 1 1 0;
    container-type: inline-size;
  }

  .event-row {
    display: flex;
    align-items: center;
    min-width: 0;
    overflow: hidden; /* a card too narrow even for icon and time: clip, do not spill */
    white-space: nowrap;
  }

  .event-word {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    margin-inline-end: 4px;
  }

  .event-row strong {
    flex: none;
  }

  @container (max-width: 111px) {
    .event-word {
      position: absolute;
      width: 1px;
      height: 1px;
      margin: 0;
      clip: rect(0 0 0 0);
    }
  }

  /* ---------- tile ---------- */

  ha-card.tile {
    padding: 10px;
    justify-content: center;
  }

  .tile-row {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }

  .badge {
    flex: none;
    width: 36px;
    height: 36px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    font-size: 14px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    color: var(--sp-score);
    position: relative;
    isolation: isolate;
  }

  .badge::before {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: 50%;
    background: var(--sp-score);
    opacity: 0.18;
    z-index: -1;
  }

  .tile-text {
    display: flex;
    flex-direction: column;
    flex: 1 1 0;
    min-width: 0;
  }

  /*
   * One line: label, icon and time, countdown. The time is never cut. When the line is
   * too long the countdown shortens first, then the label.
   */
  .tile-line {
    display: flex;
    align-items: center;
    min-width: 0;
    overflow: hidden; /* a tile too narrow even for icon and time: clip, do not spill */
    white-space: pre;
  }

  .tile-label {
    flex: 0 1 auto;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .tile-event {
    flex: none;
    display: inline-flex;
    align-items: center;
  }

  /*
   * Takes what the label and the time leave. The countdown shortens with an ellipsis
   * down to its flex-basis; with less room than that only a stub or a lone separator
   * would be left, so it wraps to a second line, which this one-line box clips. The
   * empty ::before is the first item of the line: without it nothing could wrap.
   */
  .tile-countdown-slot {
    flex: 1 1 0;
    min-width: 0;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    height: 1.4em; /* .secondary's line-height */
    height: 1lh;
    overflow: hidden;
  }

  .tile-countdown-slot::before {
    content: "";
    height: 100%;
  }

  .tile-countdown {
    flex: 1 0 4em;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .tile .event-icon {
    width: 14px;
    height: 14px;
    margin-inline-end: 3px;
  }

  .tile .name {
    font-size: 14px;
  }

  @media (prefers-reduced-motion: reduce) {
    .ring-fill {
      transition: none;
    }
  }
`;
