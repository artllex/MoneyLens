'use strict';

(() => {
  const STRINGS = {
    en: {
      extensionSubtitle: 'Hover currency converter',
      settingsTitle: 'Extension settings',
      language: 'Language',
      languageAuto: 'Automatic',
      languageEnglish: 'English',
      languagePolish: 'Polski',
      targetCurrency: 'Target currency',
      rateProvider: 'Rate source',
      cryptoProviderHint: 'Cryptocurrencies use Coinbase when the selected fiat source does not support them.',
      decimals: 'Decimal places',
      tooltip: 'Tooltip',
      tooltipFull: 'Full',
      tooltipCompact: 'Compact',
      tooltipResult: 'Result only',
      refreshRates: 'Refresh rates',
      settings: 'Settings',
      basic: 'Basic',
      enableMoneyLens: 'Enable MoneyLens',
      customCurrencyTitle: 'Custom currency / unit',
      customCurrencyEnable: 'Enable custom conversion rate',
      code: 'Code',
      name: 'Name',
      symbol: 'Symbol',
      customUnitPlaceholder: 'Custom unit',
      customUnitNote: 'Example: if 1 PNT = 0.25 PLN, enter PNT as the code, “pt” as the symbol, PLN as the reference currency and 0.25 as the rate. The custom unit can then be used as a conversion target and its code or symbol can also be detected on webpages.',
      cache: 'Cache',
      fiatHours: 'Fiat rates — hours',
      cryptoSeconds: 'Crypto — seconds',
      clearRateCache: 'Clear rate cache',
      excludedSites: 'Excluded websites',
      oneDomainPerLine: 'One domain per line',
      excludedSitesNote: 'Entering example.com also disables MoneyLens on its subdomains.',
      supportedCrypto: 'Supported cryptocurrencies',
      supportedCryptoNote: 'Tickers also work without a symbol, e.g. “0.05 BTC”, “ETH 2”, or “150 USDT”. MoneyLens also recognizes selected symbols and names.',
      privacyTitle: 'Privacy & data',
      privacyNote: 'MoneyLens analyzes page text locally. Page content and visited URLs are not sent to exchange-rate providers. Only the currency code needed to request a rate is sent. Settings and cache are stored locally in Firefox.',
      aboutTitle: 'About MoneyLens',
      aboutVersion: 'Version',
      aboutAuthor: 'Author',
      aboutContact: 'Contact',
      aboutLicense: 'License',
      aboutNote: 'MoneyLens is developed by Arkadiusz Pajda.',
      reportProblem: 'Report a problem',
      privacyPolicyLink: 'Privacy policy',
      licenseLink: 'MIT license',
      saveSettings: 'Save settings',
      saving: 'Saving…',
      saved: 'Saved.',
      saveError: 'Could not save settings.',
      clearingCache: 'Clearing cache…',
      cacheCleared: 'Rate cache cleared.',
      refreshDone: 'Rate cache cleared. A fresh rate will be fetched on next use.',
      refreshFailed: 'Could not refresh rates.',
      targetChanged: 'Target: $1',
      providerChanged: 'Rate source changed.',
      customBadge: 'Custom unit: $1 ($2) • 1 $1 = $3 $4',
      cryptoTag: 'crypto',
      sourceNbpTables: 'NBP tables $1',
      sourceDailyRate: 'daily rate',
      sourceEcb: 'Frankfurter • ECB',
      sourceExchangeRates: 'exchange rates',
      sourceIdentity: '1:1 rate',
      sourceCustomRate: 'custom rate',
      sourceFallback: 'fallback after $1',
      providerCustom: 'Custom rate',
      providerIdentity: '1:1',
      providerNbp: 'NBP (tables A+B)',
      providerFrankfurter: 'Frankfurter',
      providerEcb: 'ECB via Frankfurter',
      providerCoinbase: 'Coinbase',
      noHistoricalCurrencies: 'Only currencies with a currently available exchange rate are shown.',
      versionLabel: 'Version $1',
      unsupportedCurrency: '$1 is not available from the current rate sources.'
    },
    pl: {
      extensionSubtitle: 'Konwerter walut po najechaniu',
      settingsTitle: 'Ustawienia rozszerzenia',
      language: 'Język',
      languageAuto: 'Automatycznie',
      languageEnglish: 'English',
      languagePolish: 'Polski',
      targetCurrency: 'Waluta docelowa',
      rateProvider: 'Źródło kursów',
      cryptoProviderHint: 'Kryptowaluty korzystają z Coinbase, jeśli wybrane źródło fiat ich nie obsługuje.',
      decimals: 'Miejsca po przecinku',
      tooltip: 'Tooltip',
      tooltipFull: 'Pełny',
      tooltipCompact: 'Kompaktowy',
      tooltipResult: 'Tylko wynik',
      refreshRates: 'Odśwież kursy',
      settings: 'Ustawienia',
      basic: 'Podstawowe',
      enableMoneyLens: 'Włącz MoneyLens',
      customCurrencyTitle: 'Własna waluta / jednostka',
      customCurrencyEnable: 'Włącz własny przelicznik',
      code: 'Kod',
      name: 'Nazwa',
      symbol: 'Symbol',
      customUnitPlaceholder: 'Własna jednostka',
      customUnitNote: 'Przykład: jeśli 1 PNT = 0,25 PLN, wpisz kod PNT, symbol „pkt”, walutę odniesienia PLN i kurs 0,25. Własnej jednostki można potem używać jako celu konwersji, a jej kod lub symbol może być także wykrywany na stronach.',
      cache: 'Cache',
      fiatHours: 'Kursy fiat — godziny',
      cryptoSeconds: 'Krypto — sekundy',
      clearRateCache: 'Wyczyść cache kursów',
      excludedSites: 'Wykluczone strony',
      oneDomainPerLine: 'Jedna domena w wierszu',
      excludedSitesNote: 'Wpisanie example.com wyłącza MoneyLens również na jego subdomenach.',
      supportedCrypto: 'Obsługiwane kryptowaluty',
      supportedCryptoNote: 'Tickery działają także bez symbolu, np. „0.05 BTC”, „ETH 2” albo „150 USDT”. MoneyLens obsługuje również wybrane symbole i nazwy.',
      privacyTitle: 'Prywatność i dane',
      privacyNote: 'MoneyLens analizuje tekst strony lokalnie. Treść stron i odwiedzane adresy URL nie są wysyłane do dostawców kursów. Wysyłany jest tylko kod waluty potrzebny do pobrania kursu. Ustawienia i cache są przechowywane lokalnie w Firefoxie.',
      aboutTitle: 'O rozszerzeniu',
      aboutVersion: 'Wersja',
      aboutAuthor: 'Autor',
      aboutContact: 'Kontakt',
      aboutLicense: 'Licencja',
      aboutNote: 'MoneyLens jest rozwijany przez Arkadiusza Pajdę.',
      reportProblem: 'Zgłoś problem',
      privacyPolicyLink: 'Polityka prywatności',
      licenseLink: 'Licencja MIT',
      saveSettings: 'Zapisz ustawienia',
      saving: 'Zapisuję…',
      saved: 'Zapisano.',
      saveError: 'Nie udało się zapisać ustawień.',
      clearingCache: 'Czyszczę cache…',
      cacheCleared: 'Cache kursów wyczyszczony.',
      refreshDone: 'Cache kursów wyczyszczony. Nowy kurs pobierze się przy następnym użyciu.',
      refreshFailed: 'Nie udało się odświeżyć kursów.',
      targetChanged: 'Cel: $1',
      providerChanged: 'Źródło kursów zmienione.',
      customBadge: 'Własna jednostka: $1 ($2) • 1 $1 = $3 $4',
      cryptoTag: 'krypto',
      sourceNbpTables: 'tabele NBP $1',
      sourceDailyRate: 'kurs dzienny',
      sourceEcb: 'Frankfurter • ECB',
      sourceExchangeRates: 'kursy wymiany',
      sourceIdentity: 'kurs 1:1',
      sourceCustomRate: 'własny kurs',
      sourceFallback: 'fallback po $1',
      providerCustom: 'Własny kurs',
      providerIdentity: '1:1',
      providerNbp: 'NBP (tabele A+B)',
      providerFrankfurter: 'Frankfurter',
      providerEcb: 'ECB przez Frankfurter',
      providerCoinbase: 'Coinbase',
      noHistoricalCurrencies: 'Wyświetlane są tylko waluty, dla których aktualnie dostępny jest kurs.',
      versionLabel: 'Wersja $1',
      unsupportedCurrency: '$1 nie jest dostępne w aktualnych źródłach kursów.'
    }
  };

  function resolveLanguage(setting = 'auto') {
    const explicit = String(setting || 'auto').toLowerCase();
    if (explicit === 'en' || explicit === 'pl') return explicit;

    let ui = '';
    try {
      ui = browser?.i18n?.getUILanguage?.() || '';
    } catch {}
    if (!ui && typeof navigator !== 'undefined') ui = navigator.language || '';
    return String(ui).toLowerCase().startsWith('pl') ? 'pl' : 'en';
  }

  function locale(setting = 'auto') {
    return resolveLanguage(setting) === 'pl' ? 'pl-PL' : 'en-US';
  }

  function t(key, setting = 'auto', substitutions = []) {
    const lang = resolveLanguage(setting);
    let value = STRINGS[lang]?.[key] ?? STRINGS.en[key] ?? key;
    const values = Array.isArray(substitutions) ? substitutions : [substitutions];
    values.forEach((item, index) => {
      value = value.replaceAll(`$${index + 1}`, String(item));
    });
    return value;
  }

  function localizeDocument(root = document, setting = 'auto') {
    const lang = resolveLanguage(setting);
    if (root?.documentElement) root.documentElement.lang = lang;

    for (const el of root.querySelectorAll?.('[data-i18n]') || []) {
      el.textContent = t(el.dataset.i18n, setting);
    }
    for (const el of root.querySelectorAll?.('[data-i18n-placeholder]') || []) {
      el.setAttribute('placeholder', t(el.dataset.i18nPlaceholder, setting));
    }
    for (const el of root.querySelectorAll?.('[data-i18n-title]') || []) {
      el.setAttribute('title', t(el.dataset.i18nTitle, setting));
    }
  }

  globalThis.MoneyLensI18n = Object.freeze({ STRINGS, resolveLanguage, locale, t, localizeDocument });
})();
