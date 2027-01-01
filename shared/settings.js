// artllex - Arkadiusz Pajda
'use strict';

globalThis.MoneyLensDefaults = Object.freeze({
  enabled: true,
  language: 'auto',
  targetCurrency: 'PLN',
  provider: 'nbp',
  decimals: 2,
  tooltipMode: 'full',
  fiatCacheHours: 6,
  cryptoCacheSeconds: 60,
  excludedHosts: [],
  customCurrency: {
    enabled: false,
    code: 'UNIT',
    name: 'Custom unit',
    symbol: 'u.',
    referenceCurrency: 'PLN',
    ratePerUnit: 1
  }
});

globalThis.MoneyLensProviderLabels = Object.freeze({
  nbp: 'NBP',
  frankfurter: 'Frankfurter',
  ecb: 'ECB',
  coinbase: 'Coinbase'
});
