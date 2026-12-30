# Changelog

All notable changes to the Sunset Predictor Card are documented here.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [2.2.0] - 2026-12-30

A cleaner score ring and a sunset / sunrise icon. No configuration changes.

### Changed
- The score ring of the `full` layout shows the number alone; the `/100` under it is gone. Screen readers still hear the score as "72/100".
- A sunset or sunrise icon leads the event line in all three layouts: before "Sunset" / "Sunrise" in `full` and `compact`, before the time in `tile`. The arrow above the sun points down for a sunset and up for a sunrise.
- The card draws this icon pair itself. Home Assistant's `mdi:weather-sunset-down` and `mdi:weather-sunset-up` differ only by a small chevron under the sun, which is hard to see at 14–16 px.
- `tile`: the icon now marks a sunset too. 2.1.0 marked only the sunrise, with Home Assistant's icon.
- `tile`: the icon takes about 17 px of the line, so a long label and the countdown fit whole in fewer cases than before. When the line is too long the countdown shortens first and is left out once only a stub of it would show, then the label shortens.

### Fixed
- `compact`: the time is no longer cut off on a narrow card or after a long word (for example "Sonnenuntergang 17:…" in German). The word shortens first; on a card narrower than about 225 px the icon stands in for it.
- `tile`: the time is no longer cut off after a long label on a narrow card.

## [2.1.0] - 2026-12-30

Sunrise mode. Needs the Sunset Predictor integration 1.3.0 or newer; with an older integration, and on the "Sunset Prediction" sensor, the card looks exactly as in 2.0.

### Added
- The card follows the sensor's `prediction_type` attribute. On the integration's new "Next sun event" sensor it shows the sunset forecast during the day and the next sunrise once the sunset is over: the sunrise time, a countdown to it, and "Today" / "Tomorrow" for its date.
- Morning timeline for a sunrise: blue hour (civil dawn to sunrise), then golden hour (sunrise to sun at +6°), computed with the same SunCalc formulas as the evening one and hidden under the same rule when the sensor is set up for a different place.
- In the `tile` layout a sunrise icon marks the time, since the tile has no "Sunset" / "Sunrise" label.
- The editor's entity field explains the difference between the two sensors.

### Changed
- The card picker description mentions the sunrise.

## [2.0.1] - 2026-11-28

### Documentation
- New README screenshots for the redesigned card, in dark and light themes.

## [2.0.0] - 2026-11-28

Redesign. Existing configs keep working; see "Changed" for defaults that differ.

### Added
- `layout` option with three layouts: `full` (redesigned), `compact` and `tile`. Each reports its size to the Sections view through `getGridOptions()`.
- Countdown to sunset, and "Today" / "Tomorrow" (or the date) for the prediction's target day.
- Golden hour and blue hour timeline (`show_timeline`), computed from Home Assistant's home location with the same SunCalc formulas as sunset-predictor.com. Hidden when the sensor is set up for a different place.
- Forecast confidence shown in the full layout.
- Card text in all 14 languages the integration supports, following the user's HA language. The API's English score labels are translated too. Arabic and Hebrew render right to left.
- `tap_action`, `hold_action` and `double_tap_action`. Tapping opens the sensor's more-info dialog by default.
- `--sp-color-*` CSS variables to override the score and timeline colours.

### Changed
- Weather details are now a row of chips. `weather_items` accepts a list and defaults to clouds, humidity, rain and temperature. The v1 object form still works; configs without `weather_items` now show 4 items instead of 8.
- `units` and `time_format` default to `auto`, which follows the user's HA profile (previously metric and browser defaults).
- Temperatures are shown as whole degrees.
- The card title defaults to the sensor's location instead of "Sunset Prediction".
- The editor uses Home Assistant's native form with collapsible sections, a multi-select for weather items and action pickers. The entity picker only lists Sunset Predictor sensors.
- Sunrise time is no longer on the card; it remains in the sensor's more-info dialog.

### Fixed
- Rain probability was shown 100× too small ("0.03%" instead of "3%"). The API sends it as 0–1.
- The card picker preview showed "Entity is required". The stub config now picks the first Sunset Predictor sensor.
- Score colours were unreadable on light themes (about 1.4:1 contrast). Light themes now use darker shades with at least 4.5:1.
- 12-hour times had a leading zero ("06:47 am").
- The card rendered empty until Home Assistant connected, making the dashboard jump. It now reserves its space.
- Screen readers now hear the score and label; the ring animation respects reduced motion.

## [1.1.5] - 2026-05-24

### Removed
- `dist/sunset-predictor-card.js` is no longer tracked in git. The release workflow builds it fresh and attaches it as a release asset, which is what HACS installs. Local builds still write to `dist/`; the file is now gitignored.
- `.gitattributes` (only entry was the `linguist-generated` marker for the now-untracked dist file).

### Fixed
- `hacs.json` `filename` is now the basename `sunset-predictor-card.js` (was `dist/sunset-predictor-card.js`). HACS rejects path separators in plugin filenames (`<Plugin ...> have defined an invalid file name` at `repositories/plugin.py:166`), so the v1.1.4 release was being flagged as invalid even though the asset attached to it was correct. Basename form makes both HACS and `hacs/action` resolve the file via the latest release's asset.
- Two README links pointed at a `sunset-predictor/...` GitHub org that doesn't exist. Both now point at `mishasyrbu/...`: the integration prerequisite link and the manual-install "download from latest release" link.

## [1.1.4] - 2026-05-23

Project-hygiene release — no user-facing changes to the card itself. The
bundled `dist/sunset-predictor-card.js` is byte-identical to v1.1.3.

### Added
- `.nvmrc` pinning the Node version used to build releases.
- `build.yml` workflow that runs lint + tests + `npm run build` on every push and pull request across Node 20 and 22, so regressions are caught before tagging.
- `.gitattributes` marks `dist/sunset-predictor-card.js` as generated so it doesn't skew GitHub's repository language stats.
- ESLint (`.eslintrc.cjs`) and Prettier (`.prettierrc.cjs`) configs with `npm run lint`, `npm run format`, and `npm run format:check` scripts.
- Vitest test suite (`tests/`) covering the score-to-palette mapping and the unit-conversion formatting for every weather item.
- `docker-compose.yml` + `.dev/configuration.yaml.example` and `ha:up`/`ha:down`/`ha:logs`/`ha:reset` npm scripts for a local Home Assistant testbed with the built bundle live-mounted into `/config/www/community/`.

### Changed
- `tsconfig.json` no longer pins `rootDir` and now includes `tests/**/*.ts`, so editors and `tsc --noEmit` type-check tests alongside source.
- `package.json` version now tracks the release tag, in line with the upstream practice we're modelling on (previously frozen at 1.0.0).

## [1.1.3] - 2026-05-23

### Fixed
- Release workflow now creates the GitHub release with the JS asset attached atomically, instead of creating the release first and uploading in a second step. The previous two-step flow opened a window where HACS could cache "no asset" metadata for a new release and refuse to download it afterward.

## [1.1.2] - 2026-05-23

### Added
- `release.yml` workflow that builds the bundle and attaches `dist/sunset-predictor-card.js` to the GitHub release whenever a `v*` tag is pushed. Removes the previous need to remember to upload the asset manually (the cause of the v1.1.1 HACS install failure).

### Changed
- README link to the Sunset Predictor integration repository updated (community contribution, [#1](https://github.com/mishasyrbu/sunset-predictor-card/pull/1)).

## [1.1.1] - 2026-03-27

### Fixed
- HACS configuration and packaging adjustments so the card installs cleanly from HACS.

## [1.1.0] - 2026-03-27

### Added
- Configuration options for unit system and time format.
- HACS validation workflow (`validate.yaml`).

### Changed
- Refactored weather-data formatting for stronger TypeScript typing.

### Documentation
- Added local-testing instructions to the README.

## [1.0.0] - 2026-03-10

### Added
- Initial release of the Sunset Predictor Card: shows the sunset quality score, label, explanation, sunrise/sunset times, and weather factor breakdown from sunset-predictor.com.
- LovelaceCard editor for entity selection and configuration.
- HACS plugin packaging (`hacs.json`).

[Unreleased]: https://github.com/mishasyrbu/sunset-predictor-card/compare/v2.2.0...HEAD
[2.2.0]: https://github.com/mishasyrbu/sunset-predictor-card/compare/v2.1.0...v2.2.0
[2.1.0]: https://github.com/mishasyrbu/sunset-predictor-card/compare/v2.0.1...v2.1.0
[2.0.1]: https://github.com/mishasyrbu/sunset-predictor-card/compare/v2.0.0...v2.0.1
[2.0.0]: https://github.com/mishasyrbu/sunset-predictor-card/compare/v1.1.6...v2.0.0
[1.1.5]: https://github.com/mishasyrbu/sunset-predictor-card/compare/v1.1.4...v1.1.5
[1.1.4]: https://github.com/mishasyrbu/sunset-predictor-card/compare/v1.1.3...v1.1.4
[1.1.3]: https://github.com/mishasyrbu/sunset-predictor-card/compare/v1.1.2...v1.1.3
[1.1.2]: https://github.com/mishasyrbu/sunset-predictor-card/compare/v1.1.1...v1.1.2
[1.1.1]: https://github.com/mishasyrbu/sunset-predictor-card/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/mishasyrbu/sunset-predictor-card/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/mishasyrbu/sunset-predictor-card/releases/tag/v1.0.0
