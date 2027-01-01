// artllex – Arkadiusz Pajda
'use strict';

(() => {
  const BASE_ALIASES = globalThis.MoneyLensAliases || {};
  const CRYPTO = globalThis.MoneyLensCrypto || {};
  const DEFAULTS = globalThis.MoneyLensDefaults;
  const I18N = globalThis.MoneyLensI18n;

  let settings = DEFAULTS;
  let supportedCodes = new Set();
  let aliasToCode = new Map();
  let aliasRegexSource = '';
  let strictAliasForms = new Map();

  // Short alphabetic currency symbols are case-sensitive on purpose.
  // This prevents ordinary text (e.g. '2 ft') and URL fragments
  // (e.g. '.../2RmQXZ5') from becoming false currency matches.
  const STRICT_CASE_ALIASES = new Set([
    'SFr', 'Kc', 'Ft', 'TL', 'NIS', 'RMB', 'Rp', 'RM',
    'KSh', 'TSh', 'USh', 'ZK'
  ]);
  let lastMove = 0;
  let requestSerial = 0;

  const tooltip = document.createElement('div');
  tooltip.id = 'moneylens-tooltip';
  tooltip.style.cssText = `
    position:fixed;
    z-index:2147483647;
    display:none;
    pointer-events:none;
    padding:8px 11px;
    background:rgba(25,25,25,.97);
    color:#fff;
    border:1px solid rgba(255,255,255,.18);
    border-radius:8px;
    box-shadow:0 3px 12px rgba(0,0,0,.35);
    font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif;
    font-size:13px;
    line-height:1.35;
    white-space:nowrap;
    max-width:min(480px,calc(100vw - 24px));
  `;
  document.documentElement.appendChild(tooltip);

  const normalizeAlias = s => String(s || '').trim().toLocaleLowerCase();
  const escapeRegex = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  function hostExcluded() {
    const host = location.hostname.toLowerCase();
    return (settings.excludedHosts || []).some(rule => {
      const r = String(rule).trim().toLowerCase().replace(/^\*\./, '');
      return r && (host === r || host.endsWith('.' + r));
    });
  }

  async function refreshState() {
    try {
      const [settingsResponse, catalogResponse] = await Promise.all([
        browser.runtime.sendMessage({ type: 'getSettings' }),
        browser.runtime.sendMessage({ type: 'getCatalog' })
      ]);

      if (settingsResponse?.ok) {
        settings = settingsResponse.settings;
      }

      const catalog = catalogResponse?.ok ? catalogResponse.catalog : [];
      supportedCodes = new Set(catalog.map(x => x.code));

      aliasToCode = new Map();
      strictAliasForms = new Map();

      const addAlias = (alias, code) => {
        if (!alias || !code) return;

        const rawAlias = String(alias).trim();
        const normalized = normalizeAlias(rawAlias);
        aliasToCode.set(normalized, String(code).toUpperCase());

        if (STRICT_CASE_ALIASES.has(rawAlias)) {
          if (!strictAliasForms.has(normalized)) {
            strictAliasForms.set(normalized, new Set());
          }
          strictAliasForms.get(normalized).add(rawAlias);
        }
      };

      for (const [code, aliases] of Object.entries(BASE_ALIASES)) {
        supportedCodes.add(code);
        for (const alias of aliases) addAlias(alias, code);
      }

      for (const [code, meta] of Object.entries(CRYPTO)) {
        supportedCodes.add(code);
        for (const alias of meta.aliases || []) addAlias(alias, code);
      }

      for (const item of catalog) {
        if (item.name && item.name !== item.code) addAlias(item.name, item.code);
      }

      if (settings.customCurrency?.enabled) {
        const c = settings.customCurrency;
        supportedCodes.add(c.code);
        addAlias(c.name, c.code);
        addAlias(c.symbol, c.code);
      }

      aliasRegexSource = [...aliasToCode.keys()]
        .filter(Boolean)
        .sort((a, b) => b.length - a.length)
        .map(escapeRegex)
        .join('|');

      if (!settings.enabled || hostExcluded()) {
        hide();
      }
    } catch (error) {
      console.warn('MoneyLens: could not refresh settings', error);
    }
  }

  function parseNumber(text) {
    let s = String(text || '')
      .trim()
      .replace(/[\s\u00A0\u202F]/g, '')
      .replace(/[’']/g, '');

    if (!s) return null;

    const commas = (s.match(/,/g) || []).length;
    const dots = (s.match(/\./g) || []).length;

    if (commas && dots) {
      if (s.lastIndexOf(',') > s.lastIndexOf('.')) {
        s = s.replace(/\./g, '').replace(',', '.');
      } else {
        s = s.replace(/,/g, '');
      }
    } else if (commas) {
      const p = s.split(',');
      if (commas > 1 && p.slice(1).every(x => x.length === 3)) {
        s = p.join('');
      } else if (commas === 1) {
        const [a, b] = p;
        s = (b.length === 3 && a !== '0') ? a + b : a + '.' + b;
      } else {
        const dec = p.pop();
        s = p.join('') + '.' + dec;
      }
    } else if (dots) {
      const p = s.split('.');
      if (dots > 1 && p.slice(1).every(x => x.length === 3)) {
        s = p.join('');
      } else if (dots === 1) {
        const [a, b] = p;
        if (b.length === 3 && a !== '0') s = a + b;
      } else {
        const dec = p.pop();
        s = p.join('') + '.' + dec;
      }
    }

    const n = Number(s);
    return Number.isFinite(n) ? n : null;
  }

  const NUMBER = String.raw`\d(?:[\d\s\u00A0\u202F.,'’]*\d)?`;

  function aliasCaseAllowed(rawAlias) {
    const normalized = normalizeAlias(rawAlias);
    const allowedForms = strictAliasForms.get(normalized);
    return !allowedForms || allowedForms.has(String(rawAlias || '').trim());
  }

  function collectUrlLikeRanges(text) {
    const value = String(text || '');
    const ranges = [];

    // Skip only the URL/email spans, not whole links. A price may legitimately
    // be rendered inside an <a>, while a URL slug must never be parsed.
    const patterns = [
      /(?:https?|ftp):\/\/[^\s<>"'`]+/giu,
      /\bwww\.[^\s<>"'`]+/giu,
      /\b(?:[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?\.)+[a-z]{2,63}(?:\/[^\s<>"'`]*)?/giu,
      /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,63}\b/giu
    ];

    for (const pattern of patterns) {
      let match;
      while ((match = pattern.exec(value)) !== null) {
        ranges.push({ start: match.index, end: match.index + match[0].length });
      }
    }

    return ranges;
  }

  function overlapsRanges(start, end, ranges) {
    return ranges.some(range => start < range.end && end > range.start);
  }

  function pushMatch(out, match, amountText, code, excludedRanges = [], rawAlias = '') {
    code = String(code || '').toUpperCase();
    if (!supportedCodes.has(code)) return;

    const start = match.index;
    const end = match.index + match[0].length;

    if (overlapsRanges(start, end, excludedRanges)) return;
    if (rawAlias && !aliasCaseAllowed(rawAlias)) return;

    const amount = parseNumber(amountText);
    if (amount === null) return;

    out.push({
      start,
      end,
      amount,
      currency: code,
      original: match[0].trim()
    });
  }

  function extractMatches(text) {
    const out = [];
    let match;
    const excludedRanges = collectUrlLikeRanges(text);

    // Real Unicode token boundaries stop a currency token from being cut out
    // of an ordinary word, model number, identifier or URL slug.
    const LEFT_BOUNDARY = String.raw`(?<![\p{L}\p{N}_])`;
    const RIGHT_BOUNDARY = String.raw`(?![\p{L}\p{N}_])`;

    // ISO / crypto tickers: USD, BTC, USDT, AVAX...
    const codePattern = '[A-Z][A-Z0-9]{1,7}';
    const amountCode = new RegExp(`${LEFT_BOUNDARY}(${NUMBER})\\s*(${codePattern})${RIGHT_BOUNDARY}`, 'gu');
    const codeAmount = new RegExp(`${LEFT_BOUNDARY}(${codePattern})\\s*(${NUMBER})${RIGHT_BOUNDARY}`, 'gu');

    while ((match = amountCode.exec(text)) !== null) {
      pushMatch(out, match, match[1], match[2], excludedRanges);
    }

    while ((match = codeAmount.exec(text)) !== null) {
      pushMatch(out, match, match[2], match[1], excludedRanges);
    }

    if (aliasRegexSource) {
      const amountAlias = new RegExp(`${LEFT_BOUNDARY}(${NUMBER})\\s*(${aliasRegexSource})${RIGHT_BOUNDARY}`, 'giu');
      const aliasAmount = new RegExp(`${LEFT_BOUNDARY}(${aliasRegexSource})\\s*(${NUMBER})${RIGHT_BOUNDARY}`, 'giu');

      while ((match = amountAlias.exec(text)) !== null) {
        const code = aliasToCode.get(normalizeAlias(match[2]));
        if (code) pushMatch(out, match, match[1], code, excludedRanges, match[2]);
      }

      while ((match = aliasAmount.exec(text)) !== null) {
        const code = aliasToCode.get(normalizeAlias(match[1]));
        if (code) pushMatch(out, match, match[2], code, excludedRanges, match[1]);
      }
    }

    const seen = new Set();
    return out.filter(x => {
      const key = `${x.start}|${x.end}|${x.currency}|${x.amount}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  function findAtOffset(text, offset) {
    return extractMatches(text).find(x => offset >= x.start && offset < x.end) || null;
  }

  function pointInsideRange(range, x, y) {
    for (const rect of range.getClientRects()) {
      if (rect.width <= 0 || rect.height <= 0) continue;
      if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
        return true;
      }
    }
    return false;
  }

  function textNodeMatchContainsPoint(node, found, x, y) {
    if (!node || node.nodeType !== Node.TEXT_NODE || !found) return false;

    try {
      const range = document.createRange();
      range.setStart(node, found.start);
      range.setEnd(node, found.end);
      return pointInsideRange(range, x, y);
    } catch {
      return false;
    }
  }

  function textPositionFromPoint(x, y) {
    if (document.caretPositionFromPoint) {
      const p = document.caretPositionFromPoint(x, y);
      if (p?.offsetNode?.nodeType === Node.TEXT_NODE) {
        return { node: p.offsetNode, offset: p.offset };
      }
    }

    if (document.caretRangeFromPoint) {
      const r = document.caretRangeFromPoint(x, y);
      if (r?.startContainer?.nodeType === Node.TEXT_NODE) {
        return { node: r.startContainer, offset: r.startOffset };
      }
    }

    return null;
  }

  function buildTextMap(el, limit = 220) {
    const entries = [];
    let text = '';

    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let node;

    while ((node = walker.nextNode())) {
      const value = node.nodeValue || '';
      if (!value) continue;

      const start = text.length;
      text += value;
      entries.push({ node, start, end: text.length });

      if (text.length > limit) return null;
    }

    return text ? { text, entries } : null;
  }

  function domPointForIndex(entries, index, isEnd) {
    if (isEnd) {
      for (const entry of entries) {
        if (index > entry.start && index <= entry.end) {
          return { node: entry.node, offset: index - entry.start };
        }
      }
    } else {
      for (const entry of entries) {
        if (index >= entry.start && index < entry.end) {
          return { node: entry.node, offset: index - entry.start };
        }
      }
    }

    return null;
  }

  function mappedMatchContainsPoint(entries, found, x, y) {
    const start = domPointForIndex(entries, found.start, false);
    const end = domPointForIndex(entries, found.end, true);
    if (!start || !end) return false;

    try {
      const range = document.createRange();
      range.setStart(start.node, start.offset);
      range.setEnd(end.node, end.offset);
      return pointInsideRange(range, x, y);
    } catch {
      return false;
    }
  }

  function findInNearbyElement(x, y) {
    let el = document.elementFromPoint(x, y);

    for (let level = 0; level < 4 && el; level++, el = el.parentElement) {
      const mapped = buildTextMap(el);
      if (!mapped) continue;

      for (const found of extractMatches(mapped.text)) {
        if (mappedMatchContainsPoint(mapped.entries, found, x, y)) {
          return found;
        }
      }
    }

    return null;
  }

  function hide() {
    tooltip.style.display = 'none';
  }

  function show(main, detail = '', footer = '') {
    tooltip.replaceChildren();

    const a = document.createElement('div');
    a.textContent = main;
    a.style.cssText = 'font-size:15px;font-weight:650';
    tooltip.appendChild(a);

    if (detail) {
      const b = document.createElement('div');
      b.textContent = detail;
      b.style.cssText = 'margin-top:3px;opacity:.76;font-size:11px';
      tooltip.appendChild(b);
    }

    if (footer) {
      const c = document.createElement('div');
      c.textContent = footer;
      c.style.cssText = 'margin-top:2px;opacity:.52;font-size:10px';
      tooltip.appendChild(c);
    }

    tooltip.style.display = 'block';
  }

  function place(x, y) {
    const margin = 12;
    let left = x + 14;
    let top = y - 58;

    const width = tooltip.offsetWidth;
    const height = tooltip.offsetHeight;

    if (left + width > innerWidth - margin) left = x - width - 14;
    if (top < margin) top = y + 20;
    if (top + height > innerHeight - margin) {
      top = innerHeight - height - margin;
    }

    tooltip.style.left = `${Math.max(margin, left)}px`;
    tooltip.style.top = `${Math.max(margin, top)}px`;
  }

  function isCrypto(code) {
    return Boolean(CRYPTO[code]);
  }

  function formatPlain(value, maxDigits) {
    return new Intl.NumberFormat(I18N.locale(settings.language), {
      minimumFractionDigits: 0,
      maximumFractionDigits: maxDigits
    }).format(value);
  }

  function formatTarget(value, code) {
    const custom = settings.customCurrency;

    if (custom?.enabled && code === custom.code) {
      return `${formatPlain(value, settings.decimals)} ${custom.symbol || custom.code}`;
    }

    if (isCrypto(code)) {
      const digits = Math.abs(value) > 0 && Math.abs(value) < 1
        ? Math.max(settings.decimals, 8)
        : Math.max(settings.decimals, 4);
      const formatted = formatPlain(value, Math.min(8, digits));
      const symbol = CRYPTO[code].symbol;
      return symbol && symbol !== code
        ? `${symbol}${formatted}`
        : `${formatted} ${code}`;
    }

    try {
      return new Intl.NumberFormat(I18N.locale(settings.language), {
        style: 'currency',
        currency: code,
        minimumFractionDigits: settings.decimals,
        maximumFractionDigits: settings.decimals
      }).format(value);
    } catch {
      return `${formatPlain(value, settings.decimals)} ${code}`;
    }
  }

  function formatSourceAmount(amount, code) {
    const digits = isCrypto(code) ? 8 : 4;
    return `${formatPlain(amount, digits)} ${code}`;
  }

  function formatRate(rate) {
    const digits = Math.abs(rate) < 0.01 ? 8 : 6;
    return formatPlain(rate, digits);
  }

  function formatProvider(result) {
    if (result.providerKey) {
      return I18N.t(result.providerKey, settings.language);
    }
    return result.provider || '';
  }

  function formatSource(result) {
    let source = result.source || '';
    if (result.sourceKey) {
      source = I18N.t(result.sourceKey, settings.language, result.sourceArgs || []);
    }
    if (result.fallbackFrom) {
      const prefix = I18N.t('sourceFallback', settings.language, [result.fallbackFrom]);
      source = [prefix, source].filter(Boolean).join(' • ');
    }
    if (result.customSource) {
      source = [I18N.t('sourceCustomRate', settings.language), source].filter(Boolean).join(' → ');
    }
    if (result.customTarget) {
      source = [source, I18N.t('sourceCustomRate', settings.language)].filter(Boolean).join(' → ');
    }
    return source;
  }

  function formatDate(value) {
    if (!value) return '';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return String(value);
    return new Intl.DateTimeFormat(I18N.locale(settings.language), {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: String(value).includes('T') ? '2-digit' : undefined,
      minute: String(value).includes('T') ? '2-digit' : undefined
    }).format(d);
  }

  async function handleMove(event) {
    if (!settings.enabled || hostExcluded()) {
      hide();
      return;
    }

    const now = performance.now();
    if (now - lastMove < 35) return;
    lastMove = now;

    let found = null;
    const position = textPositionFromPoint(event.clientX, event.clientY);

    if (position?.node?.nodeValue) {
      const candidate = findAtOffset(position.node.nodeValue, position.offset);
      if (candidate && textNodeMatchContainsPoint(
        position.node,
        candidate,
        event.clientX,
        event.clientY
      )) {
        found = candidate;
      }
    }

    if (!found) {
      found = findInNearbyElement(event.clientX, event.clientY);
    }

    if (!found) {
      hide();
      return;
    }

    const serial = ++requestSerial;
    const x = event.clientX;
    const y = event.clientY;

    try {
      const response = await browser.runtime.sendMessage({
        type: 'convert',
        amount: found.amount,
        from: found.currency,
        to: settings.targetCurrency
      });

      if (serial !== requestSerial) return;

      if (!response?.ok) {
        hide();
        return;
      }

      settings = response.settings || settings;
      const result = response.result;
      const target = settings.targetCurrency;

      const main = `≈ ${formatTarget(result.value, target)}`;

      let detail = '';
      let footer = '';

      if (settings.tooltipMode === 'full') {
        detail = `${formatSourceAmount(found.amount, found.currency)} × ${formatRate(result.rate)}`;
        const date = formatDate(result.date);
        footer = [formatProvider(result), formatSource(result), date].filter(Boolean).join(' • ');
      } else if (settings.tooltipMode === 'compact') {
        detail = `${formatSourceAmount(found.amount, found.currency)} × ${formatRate(result.rate)}`;
      }

      show(main, detail, footer);
      place(x, y);
    } catch {
      hide();
    }
  }

  document.addEventListener('mousemove', handleMove, { passive: true });

  browser.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.settings) {
      refreshState();
    }
  });

  refreshState();
})();
