// artllex - Arkadiusz Pajda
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
}

async function loadCatalog() {
  const c = await browser.runtime.sendMessage({ type: 'getCatalog' });
  catalog = c.catalog || [];
  renderCatalog();
}

async function load() {
  const s = await browser.runtime.sendMessage({ type: 'getSettings' });
  settings = s.settings;
  localizeUi();
  await loadCatalog();
  if (!catalog.some(item => item.code === settings.targetCurrency)) {
    const fallback = catalog.some(item => item.code === 'PLN') ? 'PLN' : (catalog.find(item => !item.crypto)?.code || 'EUR');
    await savePartial({ targetCurrency: fallback });
  }

  $('enabled').checked = settings.enabled;
  $('language').value = settings.language || 'auto';
  $('target').value = settings.targetCurrency;
  $('provider').value = settings.provider;
  $('decimals').value = settings.decimals;
  $('tooltipMode').value = settings.tooltipMode;

  renderCustomBadge();
}

function renderCustomBadge() {
  const badge = $('customBadge');
  if (settings.customCurrency?.enabled) {
    const c = settings.customCurrency;
    badge.hidden = false;
    badge.textContent = t('customBadge', [c.code, c.symbol, c.ratePerUnit, c.referenceCurrency]);
  } else {
    badge.hidden = true;
    badge.textContent = '';
  }
}

function renderCatalog() {
  const list = $('currencies');
  list.replaceChildren();

  const preferred = [
    'PLN','EUR','USD','GBP','CHF','CZK','SEK','NOK','DKK','HUF',
    'JPY','CNY','CAD','AUD','BTC','ETH','SOL','DOGE','LTC','XRP','ADA','USDT','USDC'
  ];

  const rank = new Map(preferred.map((x, i) => [x, i]));
  const sorted = [...catalog].sort((a, b) => {
    const ra = rank.has(a.code) ? rank.get(a.code) : 9999;
    const rb = rank.has(b.code) ? rank.get(b.code) : 9999;
    return ra - rb || a.code.localeCompare(b.code);
  });

  for (const item of sorted) {
    const option = document.createElement('option');
    option.value = item.code;
    option.label = `${item.code} — ${item.name}${item.crypto ? ` • ${t('cryptoTag')}` : ''}`;
    list.appendChild(option);
  }
}

async function savePartial(patch) {
  settings = {
    ...settings,
    ...patch,
    customCurrency: {
      ...settings.customCurrency,
      ...(patch.customCurrency || {})
    }
  };
  const response = await browser.runtime.sendMessage({
    type: 'saveSettings',
    settings
  });
  if (response.ok) settings = response.settings;
}

$('enabled').addEventListener('change', () =>
  savePartial({ enabled: $('enabled').checked })
);

$('language').addEventListener('change', async () => {
  await savePartial({ language: $('language').value });
  localizeUi();
  await loadCatalog();
  renderCustomBadge();
  $('language').value = settings.language;
});

$('target').addEventListener('change', async () => {
  const code = $('target').value.trim().toUpperCase();
  $('target').value = code;
  if (!catalog.some(item => item.code === code)) {
    $('status').textContent = t('unsupportedCurrency', [code || '?']);
    $('target').value = settings.targetCurrency;
    return;
  }
  await savePartial({ targetCurrency: code });
  $('status').textContent = t('targetChanged', [code]);
});

$('provider').addEventListener('change', async () => {
  await savePartial({ provider: $('provider').value });
  $('status').textContent = t('providerChanged');
});

$('decimals').addEventListener('change', () =>
  savePartial({ decimals: Number($('decimals').value) })
);

$('tooltipMode').addEventListener('change', () =>
  savePartial({ tooltipMode: $('tooltipMode').value })
);

$('refresh').addEventListener('click', async () => {
  $('status').textContent = t('clearingCache');
  const response = await browser.runtime.sendMessage({ type: 'refreshRates' });
  $('status').textContent = response.ok ? t('refreshDone') : t('refreshFailed');
  if (response.ok) await loadCatalog();
});

$('options').addEventListener('click', () => browser.runtime.openOptionsPage());

load().catch(error => {
  $('status').textContent = `MoneyLens: ${error.message}`;
});
