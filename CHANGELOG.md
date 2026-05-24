# Changelog

All notable changes to the Sunset Predictor Card are documented here.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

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

[Unreleased]: https://github.com/mishasyrbu/sunset-predictor-card/compare/v1.1.5...HEAD
[1.1.5]: https://github.com/mishasyrbu/sunset-predictor-card/compare/v1.1.4...v1.1.5
[1.1.4]: https://github.com/mishasyrbu/sunset-predictor-card/compare/v1.1.3...v1.1.4
[1.1.3]: https://github.com/mishasyrbu/sunset-predictor-card/compare/v1.1.2...v1.1.3
[1.1.2]: https://github.com/mishasyrbu/sunset-predictor-card/compare/v1.1.1...v1.1.2
[1.1.1]: https://github.com/mishasyrbu/sunset-predictor-card/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/mishasyrbu/sunset-predictor-card/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/mishasyrbu/sunset-predictor-card/releases/tag/v1.0.0
