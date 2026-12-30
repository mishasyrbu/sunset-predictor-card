# Sunset Predictor Card

[![hacs_badge](https://img.shields.io/badge/HACS-Custom-41BDF5.svg)](https://github.com/hacs/integration)

A custom Lovelace card for Home Assistant that displays sunset and sunrise quality predictions from [sunset-predictor.com](https://sunset-predictor.com/).

| | Full | Compact and tile |
|---|:---:|:---:|
| **Dark** | ![Full layout, dark theme](images/card-full-dark.png) | ![Compact and tile layouts, dark theme](images/card-compact-tile-dark.png) |
| **Light** | ![Full layout, light theme](images/card-full-light.png) | ![Compact and tile layouts, light theme](images/card-compact-tile-light.png) |

## Prerequisites

This card requires the **Sunset Predictor integration** to be installed first: [ha-sunset-predictor](https://github.com/mishasyrbu/ha-sunset-predictor)

Showing the sunrise forecast needs integration **1.3.0 or newer**. With an older integration the card works as before and shows the sunset.

## Features

- **Three layouts**: `full` (score ring, countdown, golden/blue hour timeline, weather chips), `compact` (two-row summary) and `tile` (one row, sits next to Home Assistant tile cards). Each layout sizes itself in the Sections view.
- **Sunset quality score** (0–100) with a colour-coded ring and the prediction label (Low, Moderate, High, Very High)
- **Sunrise after sunset**: on the integration's "Next sun event" sensor the card shows the sunset forecast during the day and switches to the next sunrise once the sunset is over
- **Sunset or sunrise at a glance**: an icon before the time, with the arrow pointing down at the sun for a sunset and up for a sunrise
- **Countdown to the sunset or sunrise** and whether the prediction is for today or tomorrow
- **Golden hour and blue hour** windows, computed the same way as on sunset-predictor.com (evening: sun at +6° to civil dusk; morning: civil dawn to sun at +6°)
- **Weather chips**: choose from clouds, humidity, rain probability, temperature, wind, visibility, pressure and AQI
- **Follows your Home Assistant profile**: language (14 languages, including right-to-left Arabic and Hebrew), units and 12/24-hour time
- **Tap, hold and double-tap actions** like built-in cards (tap opens the sensor's details by default)
- **Readable in light and dark themes**; score colours can be overridden with CSS variables
- **Visual config editor**

## Installation

### HACS (Recommended)

1. Install the [Sunset Predictor integration](https://github.com/mishasyrbu/ha-sunset-predictor) first
2. Open HACS in Home Assistant
3. Go to **Frontend** → click the three dots menu → **Custom repositories**
4. Add this repository URL and select **Dashboard** as the category
5. Search for "Sunset Predictor Card" and install
6. Restart Home Assistant

### Manual

1. Download `sunset-predictor-card.js` from the [latest release](https://github.com/mishasyrbu/sunset-predictor-card/releases/latest)
2. Copy it to your Home Assistant `config/www/` folder
3. Add the card as a Lovelace resource:
   - Go to **Settings → Dashboards → Resources** (or three-dot menu → Resources)
   - Add resource: `/local/sunset-predictor-card.js` with type **JavaScript Module**

## Configuration

### Minimal

```yaml
type: custom:sunset-predictor-card
entity: sensor.sunset_prediction
```

### Full

```yaml
type: custom:sunset-predictor-card
entity: sensor.sunset_prediction
layout: full
title: Sunset tonight
show_explanation: true
show_timeline: true
show_weather_details: true
weather_items: [clouds, humidity, rain, temperature]
units: auto
time_format: auto
tap_action:
  action: more-info
```

### Sunset only, or sunset and sunrise

The integration (1.3.0 or newer) has two sensors, and the card works with either. Entity ids can differ on your system; pick the sensor by name in the card editor.

| Sensor | What the card shows |
|--------|---------------------|
| **Next sun event** (`sensor.sunset_predictor_next_sun_event`) | The sunset forecast until 30 minutes after sunset, then the forecast for the next sunrise, and the sunset again 30 minutes after sunrise |
| **Sunset Prediction** (`sensor.sunset_predictor_sunset_prediction`) | Always the sunset forecast |

```yaml
type: custom:sunset-predictor-card
entity: sensor.sunset_predictor_next_sun_event
```

The card follows the sensor's `prediction_type` attribute. For a sunrise it shows the sunrise time, counts down to it, and draws the morning timeline: blue hour before sunrise, golden hour after it.

An icon before the time shows which of the two the card is showing: the arrow above the sun points down for a sunset and up for a sunrise. The `full` and `compact` layouts also name it ("Sunset" / "Sunrise"). The `tile` layout has no room for the word, and neither has a `compact` card narrower than about 225 px, so there the icon stands alone; screen readers still get the word.

### Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `entity` | string | **required** | Sunset Predictor sensor: "Sunset Prediction" or "Next sun event" (see above) |
| `layout` | string | `full` | `full`, `compact` or `tile` |
| `title` | string | location from the sensor | Card title |
| `show_explanation` | boolean | `true` | Show the explanation text (`full` only) |
| `show_timeline` | boolean | `true` | Show the golden and blue hour timeline (`full` only) |
| `show_weather_details` | boolean | `true` | Show weather chips (`full` only) |
| `weather_items` | list | `[clouds, humidity, rain, temperature]` | Any of `clouds`, `humidity`, `rain`, `temperature`, `wind`, `visibility`, `pressure`, `aqi` |
| `units` | string | `auto` | `auto` (your HA profile), `metric` or `imperial` |
| `time_format` | string | `auto` | `auto` (your HA profile), `12h` or `24h` |
| `tap_action` | action | `more-info` | [Standard HA action](https://www.home-assistant.io/dashboards/actions/) |
| `hold_action` | action | `none` | Standard HA action |
| `double_tap_action` | action | `none` | Standard HA action |

The v1 object form of `weather_items` (`clouds: true`, `visibility: false`, ...) still works.

#### Golden and blue hour

The timeline is computed from your Home Assistant home location. If the integration is set up for a different place (its sunset or sunrise time is more than 15 minutes away from the one computed at home), the timeline is hidden rather than showing wrong times.

For a sunset the timeline runs golden hour, sunset, blue hour. For a sunrise it runs blue hour, sunrise, golden hour.

#### Theme variables

| Variable | Used for |
|----------|----------|
| `--sp-color-epic`, `--sp-color-good`, `--sp-color-fair`, `--sp-color-poor` | Score ring, number and label for each score band (≥90, ≥70, ≥40, below 40) |
| `--sp-color-golden-hour`, `--sp-color-blue-hour` | Timeline bands |

All options can also be configured through the visual editor in the HA UI.

## Development

```bash
npm install
npm run build       # Build once
npm run watch       # Watch mode for development
```

The bundled card is output to `dist/sunset-predictor-card.js`.

### Testing on a local Home Assistant

1. Build the card:
   ```bash
   npm run build
   ```

2. Copy the built file to your HA server via SCP:
   ```bash
   scp dist/sunset-predictor-card.js user@your-ha-server:/path/to/homeassistant/config/www/sunset-predictor-card.js
   ```

3. Register the resource in HA (first time only):
   - Go to **Settings → Dashboards → Resources** (or three-dot menu → Resources)
   - Add resource: `/local/sunset-predictor-card.js` with type **JavaScript Module**

4. Add the card to a dashboard:
   - Edit a dashboard → **Add Card** → **Manual** → paste your card YAML config

5. After rebuilding, **hard-refresh** the browser (`Ctrl+Shift+R` / `Cmd+Shift+R`) — HA aggressively caches JS resources. If caching is stubborn, append a query string to the resource URL: `/local/sunset-predictor-card.js?v=2`

## License

MIT

## Credits

- Sunset predictions by [sunset-predictor.com](https://sunset-predictor.com/)

## Support

If you find this card useful, consider buying me a coffee ☕

[![Buy Me A Coffee](https://img.shields.io/badge/Buy%20Me%20A%20Coffee-support-yellow?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/mishasyrbu)
