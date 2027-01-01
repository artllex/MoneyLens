// artllex – Arkadiusz Pajda
'use strict';

const DEFAULTS = globalThis.MoneyLensDefaults;
const PROVIDER_LABELS = globalThis.MoneyLensProviderLabels;
const CRYPTO = globalThis.MoneyLensCrypto;
const CRYPTO_CODES = globalThis.MoneyLensCryptoCodes;

const CACHE_PREFIX = 'moneylens.cache.';

async function getSettings() {
  const stored = await browser.storage.local.get('settings');
  return deepMerge(DEFAULTS, stored.settings || {});
}

function deepMerge(base, extra) {
  const out = { ...base, ...extra };
  out.customCurrency = {
    ...base.customCurrency,
    ...(extra.customCurrency || {})
  };
  out.excludedHosts = Array.isArray(extra.excludedHosts)
    ? extra.excludedHosts
    : [...base.excludedHosts];
  return out;
}

async function saveSettings(settings) {
  const normalized = normalizeSettings(settings);
  await browser.storage.local.set({ settings: normalized });
  return normalized;
}

function normalizeSettings(input) {
  const merged = deepMerge(DEFAULTS, input || {});
  merged.enabled = Boolean(merged.enabled);
  merged.language = ['auto', 'en', 'pl'].includes(String(merged.language || 'auto').toLowerCase())
    ? String(merged.language || 'auto').toLowerCase()
    : 'auto';
  merged.targetCurrency = String(merged.targetCurrency || 'PLN').trim().toUpperCase();
  merged.provider = ['nbp', 'frankfurter', 'ecb', 'coinbase'].includes(merged.provider)
    ? merged.provider
    : 'nbp';
  merged.decimals = Math.max(0, Math.min(8, Number(merged.decimals) || 0));
  merged.tooltipMode = ['full', 'compact', 'result'].includes(merged.tooltipMode)
    ? merged.tooltipMode
    : 'full';
  merged.fiatCacheHours = Math.max(0.1, Math.min(168, Number(merged.fiatCacheHours) || 6));
  merged.cryptoCacheSeconds = Math.max(10, Math.min(86400, Number(merged.cryptoCacheSeconds) || 60));
  merged.excludedHosts = Array.isArray(merged.excludedHosts)
    ? merged.excludedHosts.map(x => String(x).trim().toLowerCase()).filter(Boolean)
    : [];

  const c = merged.customCurrency;
  c.enabled = Boolean(c.enabled);
  c.code = String(c.code || 'UNIT').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || 'UNIT';
  c.name = String(c.name || 'Własna jednostka').trim().slice(0, 80);
  c.symbol = String(c.symbol || c.code).trim().slice(0, 12);
  c.referenceCurrency = String(c.referenceCurrency || 'PLN').trim().toUpperCase();
  c.ratePerUnit = Number(c.ratePerUnit);
  if (!Number.isFinite(c.ratePerUnit) || c.ratePerUnit <= 0) {
    c.ratePerUnit = 1;
  }
  return merged;
}

async function cached(key, ttlMs, loader) {
  const storageKey = CACHE_PREFIX + key;
  const stored = await browser.storage.local.get(storageKey);
  const entry = stored[storageKey];
  if (entry && Date.now() - entry.at < ttlMs) {
    return entry.data;
  }
  const data = await loader();
  await browser.storage.local.set({
    [storageKey]: {
      at: Date.now(),
      data
    }
  });
  return data;
}

async function clearRateCache() {
  const all = await browser.storage.local.get(null);
  const keys = Object.keys(all).filter(k => k.startsWith(CACHE_PREFIX));
  if (keys.length) {
    await browser.storage.local.remove(keys);
  }
}

async function fetchJson(url) {
  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    cache: 'no-store'
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} dla ${new URL(url).host}`);
  }
  return response.json();
}

async function getNbpTable(settings) {
  const ttl = settings.fiatCacheHours * 60 * 60 * 1000;
  return cached('nbp.tables', ttl, async () => {
    const [a, b] = await Promise.all([
      fetchJson('https://api.nbp.pl/api/exchangerates/tables/a/?format=json'),
      fetchJson('https://api.nbp.pl/api/exchangerates/tables/b/?format=json')
    ]);

    const rates = { PLN: 1 };
    const names = { PLN: 'złoty polski' };
    const tables = [];
    const dates = [];

    for (const tableData of [a[0], b[0]]) {
      tables.push(tableData.table);
      dates.push(tableData.effectiveDate);
      for (const r of tableData.rates) {
        const code = r.code.toUpperCase();
        rates[code] = Number(r.mid);
        names[code] = r.currency;
      }
    }

    return {
      rates,
      names,
      table: tables.join(' + '),
      date: dates.sort().at(-1)
    };
  });
}

async function convertNbp(amount, from, to, settings) {
  const data = await getNbpTable(settings);
  if (!(from in data.rates) || !(to in data.rates)) {
    throw new Error(`NBP nie udostępnia pary ${from}/${to}`);
  }
  const rate = data.rates[from] / data.rates[to];
  return {
    value: amount * rate,
    rate,
    provider: 'NBP',
    source: `tables ${data.table}`,
    sourceKey: 'sourceNbpTables',
    sourceArgs: [data.table],
    date: data.date
  };
}

async function getFrankfurterLatest(settings) {
  const ttl = settings.fiatCacheHours * 60 * 60 * 1000;
  return cached('frankfurter.v1.latest.EUR', ttl, async () => {
    const data = await fetchJson('https://api.frankfurter.dev/v1/latest?base=EUR');
    return {
      base: data.base,
      date: data.date,
      rates: { EUR: 1, ...data.rates }
    };
  });
}

async function convertFrankfurter(amount, from, to, settings) {
  const data = await getFrankfurterLatest(settings);
  if (!(from in data.rates) || !(to in data.rates)) {
    throw new Error(`Frankfurter nie udostępnia pary ${from}/${to}`);
  }
  const rate = data.rates[to] / data.rates[from];
  return {
    value: amount * rate,
    rate,
    provider: 'Frankfurter',
    source: 'daily rate',
    sourceKey: 'sourceDailyRate',
    date: data.date
  };
}

async function convertEcb(amount, from, to, settings) {
  if (from === to) {
    return {
      value: amount,
      rate: 1,
      provider: 'ECB',
      source: 'Frankfurter/ECB',
      sourceKey: 'sourceEcb',
      date: null
    };
  }

  const ttl = settings.fiatCacheHours * 60 * 60 * 1000;
  const key = `ecb.${from}.${to}`;
  const data = await cached(key, ttl, async () => {
    const url = `https://api.frankfurter.dev/v2/rate/${encodeURIComponent(from)}/${encodeURIComponent(to)}?providers=ECB`;
    const d = await fetchJson(url);
    if (!Number.isFinite(Number(d.rate))) {
      throw new Error(`ECB nie udostępnia pary ${from}/${to}`);
    }
    return {
      rate: Number(d.rate),
      date: d.date || d.effective_date || null
    };
  });

  return {
    value: amount * data.rate,
    rate: data.rate,
    provider: 'ECB',
    source: 'Frankfurter • ECB',
    sourceKey: 'sourceEcb',
    date: data.date
  };
}

async function getCoinbaseRates(base, settings) {
  const ttl = settings.cryptoCacheSeconds * 1000;
  const key = `coinbase.${base}`;
  return cached(key, ttl, async () => {
    const d = await fetchJson(
      `https://api.coinbase.com/v2/exchange-rates?currency=${encodeURIComponent(base)}`
    );
    if (!d?.data?.rates) {
      throw new Error(`Coinbase nie zwrócił kursów dla ${base}`);
    }
    return {
      base: String(d.data.currency || base).toUpperCase(),
      rates: d.data.rates,
      fetchedAt: new Date().toISOString()
    };
  });
}

async function convertCoinbase(amount, from, to, settings) {
  if (from === to) {
    return {
      value: amount,
      rate: 1,
      provider: 'Coinbase',
      source: 'exchange rates',
      sourceKey: 'sourceExchangeRates',
      date: new Date().toISOString()
    };
  }

  const data = await getCoinbaseRates(from, settings);
  const raw = data.rates[to];
  const rate = Number(raw);
  if (!Number.isFinite(rate)) {
    throw new Error(`Coinbase nie udostępnia pary ${from}/${to}`);
  }

  return {
    value: amount * rate,
    rate,
    provider: 'Coinbase',
    source: 'exchange rates',
    sourceKey: 'sourceExchangeRates',
    date: data.fetchedAt
  };
}

function isCrypto(code) {
  return CRYPTO_CODES.has(code);
}

async function convertMarket(amount, from, to, settings) {
  if (from === to) {
    return {
      value: amount,
      rate: 1,
      provider: PROVIDER_LABELS[settings.provider] || settings.provider,
      source: '1:1 rate',
      sourceKey: 'sourceIdentity',
      date: null
    };
  }

  if (isCrypto(from) || isCrypto(to) || settings.provider === 'coinbase') {
    return convertCoinbase(amount, from, to, settings);
  }

  if (settings.provider === 'frankfurter') {
    return convertFrankfurter(amount, from, to, settings);
  }

  if (settings.provider === 'ecb') {
    try {
      return await convertEcb(amount, from, to, settings);
    } catch (error) {
      const fallback = await convertFrankfurter(amount, from, to, settings);
      fallback.fallbackFrom = 'ECB';
      return fallback;
    }
  }

  try {
    return await convertNbp(amount, from, to, settings);
  } catch (error) {
    const fallback = await convertFrankfurter(amount, from, to, settings);
    fallback.fallbackFrom = 'NBP';
    return fallback;
  }
}

async function convert(amount, from, to, settings) {
  from = String(from).toUpperCase();
  to = String(to).toUpperCase();
  amount = Number(amount);

  if (!Number.isFinite(amount)) {
    throw new Error('Nieprawidłowa kwota');
  }

  const custom = settings.customCurrency;
  const customEnabled = custom.enabled && custom.code;

  if (from === to) {
    return {
      value: amount,
      rate: 1,
      provider: '1:1',
      providerKey: 'providerIdentity',
      source: '',
      sourceKey: 'sourceIdentity',
      date: null
    };
  }

  if (customEnabled && from === custom.code) {
    const amountInReference = amount * custom.ratePerUnit;
    if (to === custom.referenceCurrency) {
      return {
        value: amountInReference,
        rate: custom.ratePerUnit,
        provider: 'Custom rate',
        providerKey: 'providerCustom',
        source: `1 ${custom.code} = ${custom.ratePerUnit} ${custom.referenceCurrency}`,
        sourceKey: 'sourceCustomRate',
        sourceArgs: [`1 ${custom.code} = ${custom.ratePerUnit} ${custom.referenceCurrency}`],
        date: null
      };
    }
    const market = await convertMarket(
      amountInReference,
      custom.referenceCurrency,
      to,
      settings
    );
    return {
      ...market,
      rate: market.value / amount,
      source: `custom rate → ${market.source}`,
      customSource: true
    };
  }

  if (customEnabled && to === custom.code) {
    let referenceAmount;
    let marketMeta = null;

    if (from === custom.referenceCurrency) {
      referenceAmount = amount;
    } else {
      marketMeta = await convertMarket(
        amount,
        from,
        custom.referenceCurrency,
        settings
      );
      referenceAmount = marketMeta.value;
    }

    const value = referenceAmount / custom.ratePerUnit;
    return {
      value,
      rate: value / amount,
      provider: marketMeta?.provider || 'Custom rate',
      providerKey: marketMeta?.providerKey || (!marketMeta ? 'providerCustom' : undefined),
      source: marketMeta
        ? `${marketMeta.source} → custom rate`
        : `1 ${custom.code} = ${custom.ratePerUnit} ${custom.referenceCurrency}`,
      sourceKey: marketMeta?.sourceKey || 'sourceCustomRate',
      sourceArgs: marketMeta?.sourceArgs || [`1 ${custom.code} = ${custom.ratePerUnit} ${custom.referenceCurrency}`],
      customTarget: true,
      date: marketMeta?.date || null
    };
  }

  return convertMarket(amount, from, to, settings);
}

async function buildCatalog(settings) {
  /*
    Do not use Intl.supportedValuesOf('currency') here. It contains obsolete
    ISO-4217 codes as well as current ones, which made historical currencies
    appear selectable even though no live provider could convert them.

    The public catalog is now built from currencies that are currently
    available from at least one live fiat provider, plus our crypto list and
    the optional custom unit.
  */
  const codes = new Set();
  const fallbackCodes = [
    'PLN','EUR','USD','GBP','CHF','CZK','SEK','NOK','DKK','HUF','JPY','CNY',
    'CAD','AUD','NZD','BRL','MXN','INR','KRW','SGD','HKD','TRY','RON','UAH',
    'ISK','ILS','ZAR','THB','MYR','IDR','PHP','AED','SAR','QAR'
  ];

  await Promise.allSettled([
    getNbpTable(settings).then(data => {
      Object.keys(data.rates || {}).forEach(code => codes.add(code.toUpperCase()));
    }),
    getFrankfurterLatest(settings).then(data => {
      Object.keys(data.rates || {}).forEach(code => codes.add(code.toUpperCase()));
    })
  ]);

  /* Offline/startup fallback: only used if neither live provider returned data. */
  if (!codes.size) fallbackCodes.forEach(code => codes.add(code));

  const names = {};
  const lang = globalThis.MoneyLensI18n?.resolveLanguage(settings.language) || 'en';
  let display = null;
  try {
    display = new Intl.DisplayNames([lang], { type: 'currency' });
  } catch {}

  for (const code of codes) {
    try {
      names[code] = display?.of(code) || code;
    } catch {
      names[code] = code;
    }
  }

  for (const [code, meta] of Object.entries(CRYPTO)) {
    codes.add(code);
    names[code] = meta.name;
  }

  if (settings.customCurrency.enabled) {
    codes.add(settings.customCurrency.code);
    names[settings.customCurrency.code] = settings.customCurrency.name;
  }

  return [...codes]
    .sort()
    .map(code => ({
      code,
      name: names[code] || code,
      crypto: isCrypto(code),
      custom: settings.customCurrency.enabled && code === settings.customCurrency.code
    }));
}

browser.runtime.onInstalled.addListener(async () => {
  const stored = await browser.storage.local.get('settings');
  if (!stored.settings) {
    await browser.storage.local.set({ settings: normalizeSettings(DEFAULTS) });
  }
});

browser.runtime.onMessage.addListener(async message => {
  switch (message?.type) {
    case 'getSettings':
      return { ok: true, settings: await getSettings() };

    case 'saveSettings':
      return { ok: true, settings: await saveSettings(message.settings) };

    case 'getCatalog': {
      const settings = await getSettings();
      return { ok: true, catalog: await buildCatalog(settings) };
    }

    case 'convert': {
      try {
        const settings = await getSettings();
        const result = await convert(
          message.amount,
          message.from,
          message.to || settings.targetCurrency,
          settings
        );
        return { ok: true, result, settings };
      } catch (error) {
        return { ok: false, error: error?.message || String(error) };
      }
    }

    case 'refreshRates':
      await clearRateCache();
      return { ok: true };

    default:
      return { ok: false, error: 'Nieznana wiadomość' };
  }
});
