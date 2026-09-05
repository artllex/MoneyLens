'use strict';

const $ = id => document.getElementById(id);
const I18N = globalThis.MoneyLensI18n;
let settings = null;
let catalog = [];

function t(key, substitutions = []) {
  return I18N.t(key, settings?.language || 'auto', substitutions);
}

function localizeUi() {
  I18N.localizeDocument(document, settings?.language || 'auto');
  const providerKeys = {
    nbp: 'providerNbp',
    frankfurter: 'providerFrankfurter',
    ecb: 'providerEcb',
    coinbase: 'providerCoinbase'
  };
  for (const option of document.querySelectorAll('[data-provider]')) {
    option.textContent = t(providerKeys[option.dataset.provider]);
  }
  const version = browser.runtime.getManifest().version;
  $('versionValue').textContent = version;
}

async function loadCatalog() {
  const c = await browser.runtime.sendMessage({ type: 'getCatalog' });
  catalog = c.catalog || [];
  fillCatalogs();
}

async function load() {
  const s = await browser.runtime.sendMessage({ type: 'getSettings' });
  settings = s.settings;
  localizeUi();
  await loadCatalog();
  if (!catalog.some(item => item.code === settings.targetCurrency)) {
    const fallback = catalog.some(item => item.code === 'PLN') ? 'PLN' : (catalog.find(item => !item.crypto)?.code || 'EUR');
    const response = await browser.runtime.sendMessage({
      type: 'saveSettings',
      settings: { ...settings, targetCurrency: fallback }
    });
    if (response.ok) settings = response.settings;
  }
  fillCryptoList();
  render();
}

function fillCatalogs() {
  const all = $('currencies');
  const fiat = $('fiatCurrencies');
  all.replaceChildren();
  fiat.replaceChildren();

  for (const item of catalog) {
    const option = document.createElement('option');
    option.value = item.code;
    option.label = `${item.code} — ${item.name}${item.crypto ? ` • ${t('cryptoTag')}` : ''}`;
    all.appendChild(option);

    if (!item.crypto && !item.custom) {
      const f = document.createElement('option');
      f.value = item.code;
      f.label = `${item.code} — ${item.name}`;
      fiat.appendChild(f);
    }
  }
}

function fillCryptoList() {
  const root = $('cryptoList');
  root.replaceChildren();

  for (const [code, meta] of Object.entries(globalThis.MoneyLensCrypto)) {
    const chip = document.createElement('span');
    chip.className = 'chip';
    chip.textContent = `${meta.symbol || code} ${code} — ${meta.name}`;
    root.appendChild(chip);
  }
}

function render() {
  $('enabled').checked = settings.enabled;
  $('language').value = settings.language || 'auto';
  $('target').value = settings.targetCurrency;
  $('provider').value = settings.provider;
  $('decimals').value = settings.decimals;
  $('tooltipMode').value = settings.tooltipMode;
  $('fiatCacheHours').value = settings.fiatCacheHours;
  $('cryptoCacheSeconds').value = settings.cryptoCacheSeconds;
  $('excludedHosts').value = (settings.excludedHosts || []).join('\n');

  const c = settings.customCurrency;
  $('customEnabled').checked = c.enabled;
  $('customCode').value = c.code;
  $('customName').value = c.name;
  $('customSymbol').value = c.symbol;
  $('customRate').value = c.ratePerUnit;
  $('customReference').value = c.referenceCurrency;
  updateCustomPreview();
}

function updateCustomPreview() {
  const code = $('customCode').value.trim().toUpperCase() || 'UNIT';
  $('customCodePreview').textContent = code;
}

function collect() {
  return {
    ...settings,
    enabled: $('enabled').checked,
    language: $('language').value,
    targetCurrency: $('target').value.trim().toUpperCase(),
    provider: $('provider').value,
    decimals: Number($('decimals').value),
    tooltipMode: $('tooltipMode').value,
    fiatCacheHours: Number($('fiatCacheHours').value),
    cryptoCacheSeconds: Number($('cryptoCacheSeconds').value),
    excludedHosts: $('excludedHosts').value
      .split(/\r?\n/)
      .map(x => x.trim())
      .filter(Boolean),
    customCurrency: {
      enabled: $('customEnabled').checked,
      code: $('customCode').value.trim().toUpperCase(),
      name: $('customName').value.trim(),
      symbol: $('customSymbol').value.trim(),
      referenceCurrency: $('customReference').value.trim().toUpperCase(),
      ratePerUnit: Number($('customRate').value)
    }
  };
}

$('customCode').addEventListener('input', updateCustomPreview);

$('language').addEventListener('change', async () => {
  const response = await browser.runtime.sendMessage({
    type: 'saveSettings',
    settings: { ...collect(), language: $('language').value }
  });
  if (response.ok) {
    settings = response.settings;
    localizeUi();
    await loadCatalog();
    fillCryptoList();
    render();
  }
});

$('save').addEventListener('click', async () => {
  const draft = collect();
  if (!catalog.some(item => item.code === draft.targetCurrency)) {
    $('status').textContent = t('unsupportedCurrency', [draft.targetCurrency || '?']);
    return;
  }
  $('status').textContent = t('saving');
  const response = await browser.runtime.sendMessage({
    type: 'saveSettings',
    settings: draft
  });

  if (response.ok) {
    settings = response.settings;
    localizeUi();
    await loadCatalog();
    render();
    $('status').textContent = t('saved');
    setTimeout(() => {
      if ($('status').textContent === t('saved')) $('status').textContent = '';
    }, 1800);
  } else {
    $('status').textContent = response.error || t('saveError');
  }
});

$('refresh').addEventListener('click', async () => {
  $('status').textContent = t('clearingCache');
  const response = await browser.runtime.sendMessage({ type: 'refreshRates' });
  $('status').textContent = response.ok ? t('cacheCleared') : t('refreshFailed');
  if (response.ok) await loadCatalog();
});

load().catch(error => {
  $('status').textContent = `MoneyLens: ${error.message}`;
});
