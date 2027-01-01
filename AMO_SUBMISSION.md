# MoneyLens — AMO submission notes

## Developer

- Name: artllex – Arkadiusz Pajda
- Contact email: arkadiusz.pajda.97@onet.pl

## Suggested listing name
MoneyLens — Currency Hover Converter

## Suggested short description (EN)
Instantly convert fiat currencies and popular cryptocurrencies by hovering over prices on webpages.

## Suggested short description (PL)
Przeliczaj waluty i popularne kryptowaluty po najechaniu na ceny na stronach internetowych.

## Reviewer notes

MoneyLens's primary function requires reading visible webpage text on HTTP/HTTPS pages to identify currency amounts under the pointer. The detection and parsing take place entirely in the content script and are not transmitted outside the browser.

The extension requests broad webpage access because the hover-conversion feature is intended to work on arbitrary websites. Users can disable MoneyLens entirely or exclude individual domains in the options page.

The only network requests made by the extension are exchange-rate requests to the hosts declared in `host_permissions`:

- `api.nbp.pl`
- `api.frankfurter.dev`
- `api.coinbase.com`

Only currency identifiers required for a rate lookup are included. Page text and page URLs are never sent to those services.

The extension uses no third-party JavaScript libraries, no remote executable code, no eval-generated code, no analytics, no advertising and no telemetry. All JavaScript is human-readable and unminified.

## Basic functional test

1. Install the extension.
2. Open a normal webpage containing text such as `65 USD`, `€100`, `1200 CZK`, or `0.01 BTC`.
3. Hover directly over the amount.
4. A MoneyLens tooltip should show the converted value.
5. Open the toolbar popup and change the target currency to EUR or PLN.
6. Hover the amount again and verify that the target changes.
7. Open settings, change Language to English or Polish, save, and verify the UI changes.
8. Verify that an obsolete currency such as `BYR`/`BYB` is not offered in the target-currency suggestions.

## Permissions justification

### `storage`
Stores user settings and exchange-rate cache locally.

### HTTP/HTTPS content-script access
Required to detect currency amounts in visible webpage text. No page content is transmitted.

### Host permissions for rate providers
Required only for exchange-rate API requests.

## Data collection declaration

`browser_specific_settings.gecko.data_collection_permissions.required` is set to `none`. MoneyLens does not collect or transmit any Mozilla data-taxonomy category. Exchange-rate requests contain only the currency identifiers needed for the extension's primary function; the extension does not send page content, browsing activity, website activity, search terms, financial records, identifiers, telemetry, or settings to the developer.

## Before publication

- Use `arkadiusz.pajda.97@onet.pl` as the support/contact address in the AMO listing.
- Confirm the final add-on name is available on AMO.
- Upload the release ZIP in the AMO Developer Hub.
- Complete the AMO privacy/data form consistently with `PRIVACY.md` and the manifest declaration.
- Add at least one clean screenshot of the popup and one of the tooltip in use.
