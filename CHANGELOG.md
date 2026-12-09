# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.10.0] - 2026-11-28

### Added

- Native ISO 4217 `currency` prop to derive currency affixes and default precision via `Intl.NumberFormat` (overridable by `prefix`, `suffix`, and `precision`).
- Opt-in `allowEmpty` prop (with `value` accepting `null`) to allow clearing the input to `""` and showing `placeholder`.
- `entryMode` prop (`'atm'` default or `'direct'`) for explicit decimal separator input.
- `formValueMode` prop (`'masked'` default or `'numeric'`) to submit unformatted numeric values via a hidden `<input>` when `name` is set.
- Smart `onPaste` handling for formatted currency and spreadsheet numbers across locales.

### Fixed

- Respect the locale's decimal separator in `parsePastedNumber` for 3-digit fractional values (e.g. `1,234` in `pt-BR`).
- Stabilize `useImperativeHandle` dependencies so callback refs are not re-invoked on every render.

### Security & Maintenance

- Add `overrides` for `glob` and `minimatch` in `package.json` to eliminate transitive `devDependency` vulnerabilities (`npm audit`: 0 vulnerabilities).
- Update `gh-pages` to `^6.3.0` and remove generated `example/dist` artifacts from Git tracking.

## [0.9.1] - 2026-11-06

### Fixed

- Keep custom controls synchronized with input state when operating in controlled mode.
- Pass optional OTP argument securely to npm publish during release.

### Documentation

- Document publication workflow via GitHub Actions with provenance and local CLI release script.

## [0.9.0] - 2026-10-13

### Added

- Opt-in `controlled` mode that keeps the parent's `value` authoritative when edits are rejected. The default preserves historical optimistic editing.
- Optional `readOnly` information for custom controls and formatted `aria-valuetext`.
- Regression tests, library/demo type checking, installed npm tarball checks for CJS, ESM, types, SSR and DOM interactions, and a React 16.8–19 CI compatibility matrix.

### Fixed

- Keep numeric state, formatted text, custom controls and accessibility attributes synchronized when values, bounds, locale or precision change.
- Avoid rescaling existing numeric state on blur after a precision change.
- Parse Han decimal and supplementary-plane digits and preserve localized caret positions.
- Preserve amounts when editing numeric prefixes or suffixes.
- Enforce `readOnly` for built-in and custom controls.
- Avoid decimal stepping accumulation within JavaScript's safe integer range.
- Supply actual input elements and consistent event methods in programmatic change callbacks.
- Build artifacts during `prepack` and validate the package before publication.
- Correct README examples, Node.js requirements and the demo's currency hint and accessible input names.

### Changed

- Extract pure numeric helpers while retaining public callback signatures, scaled step units, implied-decimal string values, zero-on-clear behavior and existing element layout.
- Use `gh-pages` 6.1.1 to avoid the development-only `braces` vulnerability in the newer dependency chain; the demo deployment command is unchanged.
- Add `npm run release` and a GitHub Actions workflow that publishes with provenance.

## [0.8.7] - 2026-10-01

### Fixed

- Initialize the internal numeric value within `minValue` and `maxValue` bounds so the displayed value, accessibility attributes, and custom controls agree on the first render.
- Ignore digits in configured prefixes and suffixes when parsing edits.
- Parse locale-specific digits such as Arabic-Indic numerals.
- Prevent custom `setValue` controls from changing disabled inputs or accepting non-finite values.

### Added

- Keyboard stepping with Arrow Up and Arrow Down; hold Shift to adjust by ten steps.

## [0.8.6] - 2026-09-23

This is a maintainer/toolchain release. The published component API is unchanged.

### Security

- Bumped transitive `js-yaml` override to `4.3.2` ([GHSA-2883-xcg3-v3hh](https://github.com/advisories/GHSA-2883-xcg3-v3hh))

### Changed

- Updated development dependencies: React `19.3.0`, Jest `30.5.2`, `@testing-library/react` `16.3.3`, `@types/react` `19.3.0`
- Allowed install scripts for `esbuild` and `unrs-resolver` via `allowScripts`

## [0.8.5] - 2026-09-03

### Fixed

- Finalized demo and build scripts migration to TypeScript.
- Corrected package entry points for better ESM compatibility.

## [0.8.4] - 2026-09-03

### Fixed

- Attempted publish (version skipped due to registry timeout).

## [0.8.3] - 2026-09-03

### Added

- Dual build support: the package now ships both CommonJS (`dist/index.js`) and ESM (`dist/esm/index.js`) versions.
- Sourcemaps with inline sources included in the package for better debugging experience.
- `CHANGELOG.md` and `CONTRIBUTING.md` are now included in the npm package.
- `engines` field added to `package.json` specifying Node.js >= 20.
- Proper accessibility support: the input now has `role="spinbutton"` and relevant `aria-valuenow`, `aria-valuemin`, and `aria-valuemax` attributes.
- Full `forwardRef` support: `ref` now correctly points to the underlying `<input>` element and supports imperative methods via `useImperativeHandle`.
- Demo and build scripts migrated to TypeScript and modern ES modules.

### Changed

- Improved cursor management: typing within the masked input now correctly preserves the cursor position instead of jumping to the end.
- Enhanced synthetic events: `onChange` events triggered by step buttons or `setValue` now include more standard event properties (`currentTarget`, `persist`, etc.) for better compatibility.
- Build process updated to use multiple `tsc` configurations for CJS and ESM.
- `package.json` `exports` updated to support modern ESM resolution while maintaining CJS compatibility.

## [0.8.2] - 2026-08-15

This is a maintainer/toolchain release. The published component API, peer dependency (`react >=16.8.0 <20`), and CommonJS entry are unchanged.

### Security

- Pinned transitive `js-yaml` to `4.3.1` ([GHSA-5p4m-2wfm-xmqj](https://github.com/advisories/GHSA-5p4m-2wfm-xmqj))

### Changed

- Replaced the Babel + Webpack toolchain with TypeScript (`tsc`) for the library and esbuild for the demo
- Dropped the `fast-uri` override (it only existed for webpack-dev-server)
- Contributor Node.js requirement is now 20+ (no longer tied to Babel 8)

## [0.8.1] - 2026-08-13

### Changed

- Updated development dependencies: React `19.2.8`, webpack `5.109.2`, webpack-cli `7.2.2`, html-webpack-plugin `5.6.8`, `@types/react` `19.2.18`
- Upgraded `@testing-library/jest-dom` from `6.9.1` to `7.0.1`

## [0.8.0] - 2026-07-27

### Added

- `renderControls` render prop with exported `ControlsRenderProps` for custom stepper UI (`increment`, `decrement`, `setValue`, bounds, and formatted value)

### Changed

- Step increments now use display units: `step={1}` with `precision={2}` adds `0.01` (previously added `100` to the numeric value)
- `renderControls` renders the input and controls as siblings without an opinionated wrapper — layout is controlled by the consumer
- When both `renderControls` and `showStepButtons` are set, `renderControls` takes precedence
- Development toolchain upgraded: Babel 8, TypeScript 7, Webpack 5.108, webpack-cli 7.2, webpack-dev-server 6
- Babel config updated for Babel 8 defaults (`modules: "commonjs"`, classic JSX runtime) so the published CJS build remains compatible with React 16.8+
- Contributor Node.js requirement updated to `^22.18.0 || >=24.11.0` (Babel 8)

### Fixed

- Step buttons and custom controls now read the numeric value from an internal ref instead of re-parsing the masked string (fixes incorrect steps with prefix/suffix or locale formatting)
- Controlled `value` prop updates now apply `minValue`/`maxValue` clamping before formatting
- Resolved transitive security advisories in the dev dependency tree (`npm audit` clean)

## [0.7.0] - 2026-06-20

### Added

- TypeScript source and published type declarations (`IntlNumberInputProps`)
- `forwardRef` support for the underlying `<input>`
- Standard HTML input attribute passthrough (`onFocus`, `aria-*`, `data-*`, `autoComplete`, etc.)
- Step buttons (`showStepButtons`, `step`)
- `minValue` / `maxValue` constraints
- `onBlur` callback
- `inputMode` prop
- Prefix/suffix HTML sanitization
- Redesigned interactive demo page with labeled examples and independent state
- `CONTRIBUTING.md` and `CHANGELOG.md` documentation

### Changed

- Migrated from JSX to TypeScript
- Removed runtime `prop-types` dependency (TypeScript types are the source of truth)
- `onBlur` now returns clamped numeric values consistent with `onChange`
- Prefix/suffix sanitization is SSR-safe (no `document` access)
- `peerDependencies` now require only `react` (not `react-dom`)
- Split consumer and maintainer documentation (`README.md`, `CONTRIBUTING.md`)

### Fixed

- SSR crash when rendering on the server
- `onBlur` returning unclamped values while display was clamped

## [0.6.0] - 2025

### Changed

- Updated build toolchain to Babel 7 and Webpack 5
- Added Jest test suite
- Updated demo to React 19
- Security updates for vulnerable dependencies

## [0.5.0] and earlier

See [git history](https://github.com/nandorip/react-intl-number-input/commits/master) for changes prior to 0.6.0.

[Unreleased]: https://github.com/nandorip/react-intl-number-input/compare/v0.9.1...HEAD
[0.9.1]: https://github.com/nandorip/react-intl-number-input/compare/v0.9.0...v0.9.1
[0.9.0]: https://github.com/nandorip/react-intl-number-input/compare/v0.8.2...v0.9.0
[0.8.2]: https://github.com/nandorip/react-intl-number-input/compare/v0.8.1...v0.8.2
[0.8.1]: https://github.com/nandorip/react-intl-number-input/compare/v0.8.0...v0.8.1
[0.8.0]: https://github.com/nandorip/react-intl-number-input/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/nandorip/react-intl-number-input/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/nandorip/react-intl-number-input/releases/tag/v0.6.0
