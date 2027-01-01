# MoneyLens

MoneyLens is a Firefox extension that detects currency amounts on webpages and shows an instant conversion when you hover directly over a price.

## Features

- Converts fiat currencies and popular cryptocurrencies to a configurable target currency.
- Recognizes ISO currency codes, common symbols, selected currency names, and crypto tickers.
- Supports NBP, Frankfurter, ECB rates via Frankfurter, and Coinbase crypto rates.
- Provides full, compact, and result-only tooltip layouts.
- Includes configurable rate caching and a per-domain exclusion list.
- Supports English and Polish, with automatic browser-language detection or manual selection.
- Supports a custom currency or unit with a user-defined code, symbol, and rate.
- Keeps detection local and includes no analytics, advertising, telemetry, or tracking.

## Requirements

- Firefox 140 or later.
- Internet access for exchange-rate requests.

## Install for development

1. Download or clone this repository.
2. Open `about:debugging` in Firefox.
3. Select **This Firefox**.
4. Click **Load Temporary Add-on…**.
5. Select `manifest.json` from the repository root.

The temporary extension remains installed until you remove it or restart Firefox.

## Usage

1. Open the MoneyLens toolbar popup and choose a target currency and rate source.
2. Visit a webpage containing an amount such as `65 USD`, `€100`, `1200 CZK`, or `0.01 BTC`.
3. Hover directly over the amount to see its converted value.
4. Use the settings page to change tooltip style, cache duration, language, custom units, or excluded domains.

## Privacy

MoneyLens analyzes webpage text locally. It does not send page content, visited URLs, browsing history, or personal data anywhere.

For conversion, it sends only the currency identifier or pair required by the selected exchange-rate provider. Settings and cached rates are stored locally with `browser.storage.local`.

See [PRIVACY.md](PRIVACY.md) for the complete privacy statement.

## Rate providers

- [National Bank of Poland (NBP)](https://api.nbp.pl/)
- [Frankfurter](https://frankfurter.dev/)
- [Coinbase Exchange Rates](https://api.coinbase.com/v2/exchange-rates)

MoneyLens is not affiliated with these providers.

## Project structure

- `manifest.json` — Firefox Manifest V3 configuration.
- `background.js` — rate retrieval, caching, and conversion logic.
- `content/` — webpage currency detection and tooltip rendering.
- `popup/` — toolbar popup.
- `options/` — extension settings page.
- `shared/` — shared settings, localization, currency aliases, and crypto data.
- `_locales/` — localized manifest strings.

## Release package

Version `1.1.7` contains readable, unminified source code with no third-party JavaScript libraries or remote executable code. Mozilla signing and distribution are handled separately through the Firefox Add-ons Developer Hub.

## License

MoneyLens is available under the [MIT License](LICENSE).

Copyright (c) 2026 artllex - Arkadiusz Pajda

**artllex - Arkadiusz Pajda** · [GitHub](https://github.com/artllex) · [LinkedIn](https://www.linkedin.com/in/arkadiusz-pajda)
