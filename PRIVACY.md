# MoneyLens Privacy Policy

Last updated: 2026-08-29

MoneyLens is designed to perform webpage currency detection locally in the browser.

## Data MoneyLens does not collect or transmit

MoneyLens does not collect, store remotely, sell, or transmit:

- visited URLs or browsing history;
- webpage text, images, forms, cookies, or other page content;
- search terms;
- names, email addresses, account identifiers, or other personally identifying information;
- payment-card or transaction information;
- mouse/keyboard activity for analytics;
- crash reports, telemetry, advertising identifiers, or analytics data.

## Exchange-rate requests

To provide current conversion rates, MoneyLens contacts the rate provider selected by the user. A request contains only the currency code or currency pair necessary to retrieve an exchange rate. MoneyLens does not include the webpage URL or the text that caused the conversion request.

The current providers are:

- National Bank of Poland (NBP): https://api.nbp.pl/
- Frankfurter: https://frankfurter.dev/
- Coinbase: https://api.coinbase.com/

Like any internet request, the selected provider may receive ordinary network metadata such as the user's IP address and user-agent according to that provider's own infrastructure and privacy practices.

## Local storage

MoneyLens stores the following locally in Firefox using `browser.storage.local`:

- extension settings;
- target currency and rate-source preferences;
- custom conversion settings;
- excluded-domain list;
- cached exchange-rate responses and timestamps.

These data are not synchronized to a MoneyLens server because MoneyLens does not operate a server.

## Accounts, analytics and advertising

MoneyLens has no account system, telemetry, analytics, advertising, tracking pixels, or user profiling.

## Contact

Developer: artllex - Arkadiusz Pajda

Email: arkadiusz.pajda.97@onet.pl
