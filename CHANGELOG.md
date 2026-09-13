## [1.1.7] - 2026-09-13

### Changed
- Updated the settings page with a collapsible author section matching DownloadLens.
- Added links to the author's GitHub and LinkedIn profiles.

## [1.1.6] - 2026-08-31

### Fixed
- Tooltip hover detection now requires the pointer to be over the rendered text range of the detected amount and currency.
- Removed false tooltip activation over empty padding/whitespace inside a surrounding element while preserving detection across nested inline text nodes.

## [1.1.5] - 2026-08-31

### Fixed
- Prevented currency detection inside URLs, URL slugs and email addresses.
- Added Unicode token-boundary checks so currency aliases are not extracted from ordinary words, identifiers or model numbers.
- Short ambiguous alphabetic currency symbols such as `RM`, `Ft`, `Rp` and `RMB` are now case-sensitive, reducing false positives such as `2RmQXZ5` or `2 ft`.

## [1.1.4] - 2026-08-29

### Changed
- Added an “About MoneyLens” section to extension settings.
- The settings page now shows the extension version, author Arkadiusz Pajda, contact email, and MIT license.
- Added direct links for reporting a problem, opening the privacy policy, and viewing the license.

## [1.1.3] - 2026-08-29

### Changed
- Added `Arkadiusz Pajda` as the extension author/developer in `manifest.json`.
- Added the public contact address `arkadiusz.pajda.97@onet.pl` to release documentation and the privacy policy.
- Updated the MIT license copyright holder.

## [1.1.2] - 2026-08-29

### Changed
- Full tooltip now uses the classic multiplication line, e.g. `319,99 USD × 3,7209`.
- Compact tooltip now uses the same multiplication line as its second line.
- Full mode keeps provider/source/date information as the third line.

## [1.1.1] - 2026-08-29

### Changed
- Replaced the extension icon set with the approved centered dollar magnifier icon.
- Regenerated all bundled icon sizes and store assets.

# Changelog

## 1.1.0 — 2026-08-29

- Added full English/Polish interface support with automatic browser-language detection and manual override.
- Removed obsolete/historical ISO currencies from target-currency suggestions by building the fiat catalog from currently available live rate data.
- Added validation that prevents saving unsupported target currencies.
- Replaced the toolbar/store icon with a modern magnifying-glass + dollar-sign design.
- Added Firefox public-release metadata and `data_collection_permissions` declaration.
- Added privacy policy, MIT license, AMO reviewer/submission notes, and public-release documentation.
- Localized tooltip number/date formatting and rate-source metadata.

## 1.0.0

- Initial MoneyLens Firefox extension.
- Fiat and cryptocurrency hover conversion.
- NBP, Frankfurter, ECB-via-Frankfurter and Coinbase sources.
- Custom currency/unit, caching, exclusions and tooltip modes.
