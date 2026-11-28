import type { ActionConfig, CardConfig } from "./types";

export type ActionKind = "tap" | "hold" | "double_tap";

const HOLD_MS = 500;
const DOUBLE_TAP_MS = 250;
const MOVE_TOLERANCE_PX = 10;

export function hasAction(config: ActionConfig | undefined): boolean {
  return config !== undefined && config.action !== "none";
}

/**
 * Ask Home Assistant to run one of the card's actions. The frontend listens for
 * `hass-action` on any element and handles more-info, navigate, url,
 * perform-action, assist and the confirmation dialog, exactly like core cards.
 */
export function fireAction(node: HTMLElement, config: CardConfig, action: ActionKind): void {
  node.dispatchEvent(
    new CustomEvent("hass-action", {
      bubbles: true,
      composed: true,
      detail: {
        config: {
          entity: config.entity,
          tap_action: config.tap_action,
          hold_action: config.hold_action,
          double_tap_action: config.double_tap_action,
        },
        action,
      },
    })
  );
}

/**
 * Small pointer/keyboard gesture recogniser. Double tap is only detected when a
 * double_tap_action is configured, so a plain tap isn't delayed otherwise.
 */
export class GestureController {
  private holdTimer?: ReturnType<typeof setTimeout>;
  private tapTimer?: ReturnType<typeof setTimeout>;
  private held = false;
  private startX = 0;
  private startY = 0;
  private pending = false;

  constructor(
    private readonly getConfig: () => CardConfig,
    private readonly onAction: (kind: ActionKind) => void
  ) {}

  onPointerDown = (ev: PointerEvent): void => {
    if (ev.button !== 0) return;
    this.held = false;
    this.startX = ev.clientX;
    this.startY = ev.clientY;
    this.clearHold();
    if (hasAction(this.getConfig().hold_action)) {
      this.holdTimer = setTimeout(() => {
        this.held = true;
        this.onAction("hold");
      }, HOLD_MS);
    }
  };

  onPointerMove = (ev: PointerEvent): void => {
    if (Math.hypot(ev.clientX - this.startX, ev.clientY - this.startY) > MOVE_TOLERANCE_PX) {
      this.clearHold();
    }
  };

  onPointerCancel = (): void => this.clearHold();

  onClick = (ev: MouseEvent): void => {
    this.clearHold();
    if (this.held) {
      this.held = false;
      ev.preventDefault();
      return;
    }
    this.tap();
  };

  onKeyDown = (ev: KeyboardEvent): void => {
    if (ev.key !== "Enter" && ev.key !== " ") return;
    ev.preventDefault();
    this.onAction("tap");
  };

  dispose(): void {
    this.clearHold();
    if (this.tapTimer) clearTimeout(this.tapTimer);
  }

  private tap(): void {
    if (!hasAction(this.getConfig().double_tap_action)) {
      this.onAction("tap");
      return;
    }
    if (this.pending) {
      this.pending = false;
      if (this.tapTimer) clearTimeout(this.tapTimer);
      this.onAction("double_tap");
      return;
    }
    this.pending = true;
    this.tapTimer = setTimeout(() => {
      this.pending = false;
      this.onAction("tap");
    }, DOUBLE_TAP_MS);
  }

  private clearHold(): void {
    if (this.holdTimer) clearTimeout(this.holdTimer);
    this.holdTimer = undefined;
  }
}
