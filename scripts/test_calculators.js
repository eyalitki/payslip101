const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const constants = require('../docs/assets/data/tax_constants.json');
const Tax = require('../docs/assets/js/tax_calc');
const { calculateRSU } = require('../docs/assets/js/rsu_calculator');
const { calculateESPP } = require('../docs/assets/js/espp_calculator');
const { calculateSalaryAndRaise } = require('../docs/assets/js/salary_calculator');

const REPO_ROOT = path.resolve(__dirname, '..');

function assertAmount(actual, expected) {
  assert.equal(Tax.excelRound(actual, 2), expected);
}

function normalizeBidi(text) {
  return String(text).replace(/[\u200e\u200f]/g, '');
}

function parseAttributes(attrText) {
  const attrs = {};
  const re = /([a-zA-Z0-9_-]+)(?:\s*=\s*"([^"]*)")?/g;
  let match;
  while ((match = re.exec(attrText)) !== null) {
    attrs[match[1]] = match[2] !== undefined ? match[2] : true;
  }
  return attrs;
}

async function mountCalculatorPage(markdownRelPath, calcScriptRelPath, opts = {}) {
  const md = fs.readFileSync(path.join(REPO_ROOT, markdownRelPath), 'utf8');
  const cardStart = md.indexOf('<div class="calc-card">');
  assert.ok(cardStart !== -1, `Missing .calc-card in ${markdownRelPath}`);
  const ctaStart = md.indexOf('<div class="calc-sheets-cta">', cardStart);
  const cardHtml = ctaStart !== -1 ? md.slice(cardStart, ctaStart) : md.slice(cardStart);

  const elementsById = new Map();
  const controls = [];
  const warningElements = [];
  const resElements = [];
  const staticResDefaults = {};
  const listeners = { input: [], change: [] };
  const buttonListeners = new Map();
  const historyCalls = [];
  const copiedTexts = [];

  const formMatch = cardHtml.match(/<form\b([^>]*)>([\s\S]*?)<\/form>/);
  assert.ok(formMatch, `Missing <form> in ${markdownRelPath}`);
  const formAttrs = parseAttributes(formMatch[1]);
  const formHtml = formMatch[2];

  for (const m of formHtml.matchAll(/<input\b([^>]*)>/g)) {
    const attrs = parseAttributes(m[1]);
    const el = {
      tagName: 'INPUT',
      id: attrs.id,
      type: attrs.type || 'text',
      value: attrs.value !== undefined ? String(attrs.value) : '',
      min: attrs.min !== undefined ? Number(attrs.min) : null,
      max: attrs.max !== undefined ? Number(attrs.max) : null,
      step: attrs.step !== undefined ? String(attrs.step) : null,
      required: Boolean(attrs.required),
      disabled: Boolean(attrs.disabled),
      checked: Boolean(attrs.checked)
    };
    controls.push(el);
    if (el.id) elementsById.set(el.id, el);
  }

  for (const m of formHtml.matchAll(/<select\b([^>]*)>([\s\S]*?)<\/select>/g)) {
    const attrs = parseAttributes(m[1]);
    const options = [];
    for (const om of m[2].matchAll(/<option\b([^>]*)>/g)) {
      const oAttrs = parseAttributes(om[1]);
      options.push({
        value: oAttrs.value !== undefined ? String(oAttrs.value) : '',
        selected: Boolean(oAttrs.selected)
      });
    }
    const chosen = options.find((opt) => opt.selected) || options[0] || { value: '' };
    const el = {
      tagName: 'SELECT',
      id: attrs.id,
      options,
      value: chosen.value,
      disabled: Boolean(attrs.disabled)
    };
    controls.push(el);
    if (el.id) elementsById.set(el.id, el);
  }

  for (const m of cardHtml.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)) {
    const attrs = parseAttributes(m[1]);
    if (!attrs.id) continue;
    const btnListeners = [];
    buttonListeners.set(attrs.id, btnListeners);
    elementsById.set(attrs.id, {
      tagName: 'BUTTON',
      id: attrs.id,
      textContent: m[2],
      addEventListener(eventName, handler) {
        if (eventName === 'click') btnListeners.push(handler);
      },
      dispatchClick() {
        for (const handler of btnListeners) handler();
      }
    });
  }

  const shareStatusMatch = cardHtml.match(/<span\b([^>]*\bid="calc-share-status"[^>]*)>([^<]*)<\/span>/);
  if (shareStatusMatch) {
    const attrs = parseAttributes(shareStatusMatch[1]);
    elementsById.set('calc-share-status', {
      tagName: 'SPAN',
      id: 'calc-share-status',
      hidden: Boolean(attrs.hidden),
      textContent: shareStatusMatch[2]
    });
  }

  for (const m of cardHtml.matchAll(/<div\b([^>]*)>/g)) {
    const attrs = parseAttributes(m[1]);
    const classes = attrs.class ? String(attrs.class).split(/\s+/).filter(Boolean) : [];
    const el = {
      tagName: 'DIV',
      id: attrs.id || null,
      classes,
      hidden: Boolean(attrs.hidden),
      textContent: ''
    };
    if (el.id) elementsById.set(el.id, el);
    if (classes.includes('calc-warning')) warningElements.push(el);
  }

  const taxNoteMatch = cardHtml.match(/<span\b([^>]*\bid="salary-tax-note"[^>]*)>([^<]*)<\/span>/);
  if (taxNoteMatch) {
    const attrs = parseAttributes(taxNoteMatch[1]);
    elementsById.set('salary-tax-note', {
      tagName: 'SPAN',
      id: 'salary-tax-note',
      hidden: Boolean(attrs.hidden),
      textContent: taxNoteMatch[2]
    });
  }

  for (const m of cardHtml.matchAll(/<(span|strong)\b([^>]*\bid="(res-[^"]+)"[^>]*)>([^<]*)<\/\1>/g)) {
    const attrs = parseAttributes(m[2]);
    const el = {
      tagName: m[1].toUpperCase(),
      id: m[3],
      hidden: Boolean(attrs.hidden),
      textContent: m[4]
    };
    resElements.push(el);
    elementsById.set(el.id, el);
    staticResDefaults[el.id] = m[4];
  }

  const card = {
    querySelector(selector) {
      if (selector === '.calc-input-error') {
        return warningElements.find((el) => el.classes.includes('calc-input-error')) || null;
      }
      throw new Error(`Unsupported querySelector in mock DOM: ${selector}`);
    },
    querySelectorAll(selector) {
      if (selector === '[id^="res-"]') {
        return resElements;
      }
      if (selector === '.calc-warning:not(.calc-input-error)') {
        return warningElements.filter((el) => !el.classes.includes('calc-input-error'));
      }
      throw new Error(`Unsupported querySelectorAll in mock DOM: ${selector}`);
    }
  };

  const form = {
    tagName: 'FORM',
    id: formAttrs.id,
    parentElement: card,
    addEventListener(eventName, handler) {
      if (!listeners[eventName]) listeners[eventName] = [];
      listeners[eventName].push(handler);
    },
    dispatchEvent(eventName) {
      for (const handler of listeners[eventName] || []) {
        handler();
      }
    },
    checkValidity() {
      for (const el of controls) {
        if (el.disabled) continue;
        if (el.tagName === 'INPUT' && el.type === 'number') {
          const raw = String(el.value ?? '').trim();
          if (el.required && raw === '') return false;
          if (raw === '') continue;
          const num = Number(raw);
          if (!Number.isFinite(num)) return false;
          if (el.min !== null && num < el.min) return false;
          if (el.max !== null && num > el.max) return false;
          if (el.step !== null && el.step !== 'any') {
            const step = Number(el.step);
            const base = el.min !== null ? el.min : 0;
            const steps = (num - base) / step;
            if (Math.abs(steps - Math.round(steps)) > 1e-7) return false;
          }
        }
      }
      return true;
    }
  };
  elementsById.set(form.id, form);

  const mockDocument = {
    readyState: 'complete',
    getElementById(id) {
      return elementsById.get(id) || null;
    },
    addEventListener() {}
  };

  const locationObj = {
    origin: opts.origin || 'https://www.payslip101.info',
    pathname: opts.pathname || '/calculators/test/',
    search: opts.search || '',
    hash: opts.hash || ''
  };
  const sandbox = {
    document: mockDocument,
    console,
    URLSearchParams,
    location: locationObj,
    history: {
      replaceState(_state, _title, nextUrl) {
        historyCalls.push(nextUrl);
        const parsed = new URL(String(nextUrl), locationObj.origin);
        locationObj.search = parsed.search;
        locationObj.hash = parsed.hash;
      }
    },
    navigator: {
      clipboard: {
        writeText(txt) {
          copiedTexts.push(txt);
          return Promise.resolve();
        }
      }
    },
    setTimeout() { return 1; },
    clearTimeout() {}
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);

  const taxSrc = fs.readFileSync(path.join(REPO_ROOT, 'docs/assets/js/tax_calc.js'), 'utf8');
  const calcSrc = fs.readFileSync(path.join(REPO_ROOT, calcScriptRelPath), 'utf8');
  vm.runInContext(taxSrc, sandbox, { filename: 'tax_calc.js' });
  vm.runInContext(calcSrc, sandbox, { filename: path.basename(calcScriptRelPath) });
  await new Promise((resolve) => setImmediate(resolve));

  return {
    form,
    sandbox,
    historyCalls,
    copiedTexts,
    elementsById,
    resElements,
    staticResDefaults,
    errorBanner: card.querySelector('.calc-input-error'),
    get(id) {
      return elementsById.get(id);
    },
    click(id) {
      this.get(id).dispatchClick();
    },
    setValue(id, value) {
      this.get(id).value = String(value);
      form.dispatchEvent('input');
    },
    setSelect(id, value) {
      this.get(id).value = String(value);
      form.dispatchEvent('change');
    },
    setChecked(id, checked) {
      this.get(id).checked = Boolean(checked);
      form.dispatchEvent('change');
    }
  };
}

test('RSU walks across the annual employment brackets and into general surtax', () => {
  const result = calculateRSU({
    grossMonthly: 30000, shares: 1000, salePrice: 400 / 3.25, usdIls: 3.25,
    holding24m: false, includeBituachLeumi: false
  }, constants);
  assertAmount(result.ordinaryTaxILS, 167048.48);
  assert.equal(result.capitalGainTaxILS, 0);
});

test('RSU and ESPP insurance is limited to the remaining room in 12 months', () => {
  const rsu = calculateRSU({
    grossMonthly: 48000, shares: 100, grantPrice: 100, salePrice: 100,
    usdIls: 3.25, holding24m: true
  }, constants);
  const espp = calculateESPP({
    grossMonthly: 48000, contribPct: 15, periodMonths: 6, discountPct: 15,
    hasLookback: true, startPrice: 100, purchasePrice: 120, salePrice: 120,
    usdIls: 3.25, track: 'no_trustee'
  }, constants);
  const statutoryCapRoom = (51910 - 51159.87) * 12 * 0.1217;
  assertAmount(rsu.insuranceILS, Tax.excelRound(statutoryCapRoom, 2));
  assertAmount(espp.insuranceILS, Tax.excelRound(statutoryCapRoom, 2));
});

test('capital surtaxes use combined income and capital-only thresholds in auto mode', () => {
  const mixed = Tax.calculateEquityTaxes(30000, 200000, 250000, constants, 'auto', false);
  const capitalOnly = Tax.calculateEquityTaxes(0, 0, 800000, constants, 'auto', false);
  const forced = Tax.calculateEquityTaxes(0, 0, 1000, constants, '5pct_cg', false);

  assertAmount(mixed.capitalTax, 65538.98);
  assertAmount(capitalOnly.capitalTax, 203922);
  assertAmount(forced.capitalTax, 300);
});

test('equity calculation uses unused default credits and supports explicit surtax overrides', () => {
  assertAmount(Tax.calculateEquityTaxes(0, 1000, 0, constants, 'auto', false).ordinaryTax, 0);
  assertAmount(Tax.calculateEquityTaxes(65000, 1000, 1000, constants, 'none', false).ordinaryTax, 470);
  assertAmount(Tax.calculateEquityTaxes(65000, 1000, 1000, constants, '3pct', false).capitalTax, 280);
  assert.deepEqual(
    Tax.calculateEquityTaxes(30000, 400000, 800000, undefined, 'auto', true),
    Tax.calculateEquityTaxes(30000, 400000, 800000, constants, 'auto', true)
  );
});

test('ESPP buys all affordable whole shares at an exact decimal boundary', () => {
  const inputs = {
    grossMonthly: 6448, contribPct: 15, periodMonths: 6, discountPct: 0,
    purchasePrice: 29.76, salePrice: 29.76, usdIls: 3.25
  };
  const exact = calculateESPP(inputs, constants);
  assert.equal(exact.shares, 60);
  assertAmount(exact.leftoverUSD, 0);
  assert.equal(calculateESPP({ ...inputs, grossMonthly: 6447.99 }, constants).shares, 59);
});

test('salary reaches the severance threshold at ₪45,600 and preserves rounded small raises', () => {
  assertAmount(Tax.calculatePayslip(45600, constants).sevTaxable, 0);
  assertAmount(Tax.calculatePayslip(45601, constants).sevTaxable, 0.08);
  const raise = calculateSalaryAndRaise({ grossMonthly: 6517, raiseAmount: 1, khMode: 'none' }, constants);
  assertAmount(raise.raiseNetGain, -0.06);
  assert.equal(raise.marginalAgorot, 89.7);
});

test('the revised credit point examples use their stated entitlements', () => {
  assert.equal(Tax.calculatePayslip(30000, constants, { creditPoints: 3.25 }).incomeTax, 5873);
  assert.equal(Tax.calculatePayslip(10000, constants, { creditPoints: 4.75 }).incomeTax, 0);
  assertAmount(Tax.calculatePayslip(20000, constants, { creditPoints: 2.75, roundTaxes: false }).incomeTax, 2422.55);
});

test('rendered calculator defaults match static markdown values on load', async () => {
  const pages = [
    ['docs/calculators/salary.markdown', 'docs/assets/js/salary_calculator.js'],
    ['docs/calculators/rsu.markdown', 'docs/assets/js/rsu_calculator.js'],
    ['docs/calculators/espp.markdown', 'docs/assets/js/espp_calculator.js']
  ];
  for (const [mdPath, jsPath] of pages) {
    const page = await mountCalculatorPage(mdPath, jsPath);
    assert.equal(page.errorBanner.hidden, true, `Expected no error banner on ${mdPath}`);
    for (const el of page.resElements) {
      assert.equal(el.textContent, page.staticResDefaults[el.id], `Static mismatch for ${el.id} in ${mdPath}`);
    }
  }
});

test('RSU form validates inputs, disables inactive grant price, and restores valid results', async () => {
  const page = await mountCalculatorPage('docs/calculators/rsu.markdown', 'docs/assets/js/rsu_calculator.js');

  page.setValue('rsu-grant-price', '');
  assert.equal(page.errorBanner.hidden, false);
  assert.equal(page.get('rsu-loss-warning').hidden, true);
  for (const el of page.resElements) assert.equal(el.textContent, 'לא זמין');

  page.setValue('rsu-grant-price', '100');
  assert.equal(page.errorBanner.hidden, true);
  for (const el of page.resElements) assert.equal(el.textContent, page.staticResDefaults[el.id]);

  page.setValue('rsu-shares', '10.5');
  assert.equal(page.errorBanner.hidden, false);
  for (const el of page.resElements) assert.equal(el.textContent, 'לא זמין');

  page.setValue('rsu-shares', '100');
  assert.equal(page.errorBanner.hidden, true);

  page.setChecked('rsu-holding-24m', false);
  assert.equal(page.get('rsu-grant-price').disabled, true);
  page.setValue('rsu-grant-price', '');
  assert.equal(page.errorBanner.hidden, true);
  assert.equal(page.get('res-rsu-cg-rate').textContent, 'לא חל');

  page.setChecked('rsu-holding-24m', true);
  assert.equal(page.get('rsu-grant-price').disabled, false);
  assert.equal(page.errorBanner.hidden, false);
  for (const el of page.resElements) assert.equal(el.textContent, 'לא זמין');

  page.setValue('rsu-grant-price', '99.95');
  page.setValue('rsu-sale-price', '130.25');
  assert.equal(page.errorBanner.hidden, true);
  assert.notEqual(page.get('res-rsu-net-ils').textContent, 'לא זמין');
});

test('ESPP form validates bounds, disables inactive start price, and handles decimal boundaries', async () => {
  const page = await mountCalculatorPage('docs/calculators/espp.markdown', 'docs/assets/js/espp_calculator.js');

  page.setValue('espp-contrib-pct', '100');
  assert.equal(page.errorBanner.hidden, false);
  assert.equal(page.get('espp-irs-warning').hidden, true);
  assert.equal(page.get('espp-loss-warning').hidden, true);
  for (const el of page.resElements) assert.equal(el.textContent, 'לא זמין');

  page.setValue('espp-contrib-pct', '15');
  assert.equal(page.errorBanner.hidden, true);
  for (const el of page.resElements) assert.equal(el.textContent, page.staticResDefaults[el.id]);

  page.setChecked('espp-lookback', false);
  assert.equal(page.get('espp-start-price').disabled, true);
  page.setValue('espp-start-price', '');
  assert.equal(page.errorBanner.hidden, true);
  assert.notEqual(page.get('res-espp-shares').textContent, 'לא זמין');

  page.setChecked('espp-lookback', true);
  assert.equal(page.get('espp-start-price').disabled, false);
  assert.equal(page.errorBanner.hidden, false);
  for (const el of page.resElements) assert.equal(el.textContent, 'לא זמין');

  page.setValue('espp-start-price', '100');
  page.setChecked('espp-lookback', false);
  page.setValue('espp-gross', '6448');
  page.setValue('espp-discount-pct', '0');
  page.setValue('espp-purchase-price', '29.76');
  page.setValue('espp-sale-price', '29.76');
  assert.equal(page.errorBanner.hidden, true);
  assert.equal(page.get('res-espp-shares').textContent, '60 מניות שלמות');
});

test('Salary form toggles custom KH field, validates blank inputs, and formats small raises', async () => {
  const page = await mountCalculatorPage('docs/calculators/salary.markdown', 'docs/assets/js/salary_calculator.js');

  page.setValue('salary-gross', '');
  assert.equal(page.errorBanner.hidden, false);
  assert.equal(page.get('salary-tax-note').textContent, '');
  assert.equal(page.get('salary-surtax-warning').hidden, true);
  for (const el of page.resElements) assert.equal(el.textContent, 'לא זמין');

  page.setValue('salary-gross', '25000');
  assert.equal(page.errorBanner.hidden, true);
  for (const el of page.resElements) assert.equal(el.textContent, page.staticResDefaults[el.id]);

  page.setSelect('salary-kh-mode', 'custom');
  assert.equal(page.get('salary-kh-custom-wrap').hidden, false);
  assert.equal(page.get('salary-kh-custom-pct').disabled, false);

  page.setValue('salary-kh-custom-pct', '');
  assert.equal(page.errorBanner.hidden, false);
  for (const el of page.resElements) assert.equal(el.textContent, 'לא זמין');

  page.setSelect('salary-kh-mode', 'full');
  assert.equal(page.get('salary-kh-custom-wrap').hidden, true);
  assert.equal(page.get('salary-kh-custom-pct').disabled, true);
  assert.equal(page.errorBanner.hidden, true);
  for (const el of page.resElements) assert.equal(el.textContent, page.staticResDefaults[el.id]);

  page.setValue('salary-gross', '6517');
  page.setValue('salary-raise', '1');
  page.setSelect('salary-kh-mode', 'none');
  assert.equal(page.errorBanner.hidden, true);
  assert.equal(normalizeBidi(page.get('res-sal-raise-gain').textContent), '-0.06 ש"ח');
  assert.equal(page.get('res-sal-marginal-agorot').textContent, "89.7 אג' נטו מכל שקל העלאה");
});

test('calculators hydrate from URL query parameters and ignore invalid non-numeric or unknown select values', async () => {
  const sal = await mountCalculatorPage('docs/calculators/salary.markdown', 'docs/assets/js/salary_calculator.js', {
    pathname: '/calculators/salary/',
    search: '?gross=48000&raise=2000&kh=custom&kh_pct=80&dis_scope=bogus'
  });
  assert.equal(sal.errorBanner.hidden, true);
  assert.equal(sal.get('salary-gross').value, '48000');
  assert.equal(sal.get('salary-kh-mode').value, 'custom');
  assert.equal(sal.get('salary-kh-custom-wrap').hidden, false);
  assert.equal(sal.get('salary-kh-custom-pct').disabled, false);
  assert.equal(sal.get('salary-disability-scope').value, 'executive');

  const espp = await mountCalculatorPage('docs/calculators/espp.markdown', 'docs/assets/js/espp_calculator.js', {
    pathname: '/calculators/espp/',
    search: '?gross=36000&pct=15&start=100&purchase=120&sale=120&lookback=0&surtax=not_an_option'
  });
  assert.equal(espp.errorBanner.hidden, true);
  assert.equal(espp.get('espp-gross').value, '36000');
  assert.equal(espp.get('espp-lookback').checked, false);
  assert.equal(espp.get('espp-start-price').disabled, true);
  assert.equal(espp.get('espp-surtax').value, 'auto');

  const rsu = await mountCalculatorPage('docs/calculators/rsu.markdown', 'docs/assets/js/rsu_calculator.js', {
    pathname: '/calculators/rsu/',
    search: '?gross=45000&shares=600&grant=100&sale=160&hold24=1&bl=false'
  });
  assert.equal(rsu.errorBanner.hidden, true);
  assert.equal(rsu.get('rsu-gross').value, '45000');
  assert.equal(rsu.get('rsu-shares').value, '600');
  assert.equal(rsu.get('rsu-include-bl').checked, false);
  assert.equal(rsu.get('res-rsu-insurance-ils').textContent, 'לא נכלל');

  const badNum = await mountCalculatorPage('docs/calculators/rsu.markdown', 'docs/assets/js/rsu_calculator.js', {
    pathname: '/calculators/rsu/',
    search: '?shares=-5'
  });
  assert.equal(badNum.errorBanner.hidden, false);
  assert.equal(badNum.get('res-rsu-net-ils').textContent, 'לא זמין');
});

test('share URL omits defaults, tracks modified fields, copies link, and reset restores defaults', async () => {
  const page = await mountCalculatorPage('docs/calculators/espp.markdown', 'docs/assets/js/espp_calculator.js', {
    pathname: '/calculators/espp/'
  });
  page.click('calc-share-btn');
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(page.copiedTexts[0], 'https://www.payslip101.info/calculators/espp/');
  assert.equal(page.get('calc-share-status').textContent, 'הקישור הועתק!');

  page.setValue('espp-gross', '36000');
  page.setChecked('espp-include-bl', false);
  assert.equal(page.historyCalls.at(-1), '/calculators/espp/#gross=36000&bl=0');

  page.click('calc-share-btn');
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(page.copiedTexts[1], 'https://www.payslip101.info/calculators/espp/#gross=36000&bl=0');

  page.click('calc-reset-btn');
  assert.equal(page.historyCalls.at(-1), '/calculators/espp/');
  assert.equal(page.get('calc-share-status').textContent, '');
  assert.equal(page.get('espp-gross').value, '30000');
  assert.equal(page.get('espp-include-bl').checked, true);
  for (const el of page.resElements) {
    assert.equal(el.textContent, page.staticResDefaults[el.id]);
  }
});

test('tax_calc exposes supported years and resolves historical 2025 constants with fallback', () => {
  assert.deepEqual(Tax.getSupportedYears(constants), [2026, 2025]);
  const c2025 = Tax.getConstantsForYear(constants, 2025);
  assert.equal(c2025.year, 2025);
  assert.equal(c2025.bituach_leumi_brackets[1].max, 50695);
  assert.equal(Tax.getConstantsForYear(constants, 2026).year, 2026);
  assert.equal(Tax.getConstantsForYear(constants, 1999).year, 2026);

  const sal2025 = calculateSalaryAndRaise({ grossMonthly: 25000, raiseAmount: 2000 }, c2025);
  assert.equal(sal2025.current.incomeTax, 4654);
  assert.equal(sal2025.current.bituachLeumi, 1350);
  assert.equal(sal2025.current.healthTax, 1183);
  assert.equal(sal2025.current.net, 15688);
  assert.equal(sal2025.aboveBlCeiling, false);

  const atCeil = calculateSalaryAndRaise({ grossMonthly: 50000, khMode: 'none' }, c2025);
  assert.equal(atCeil.aboveBlCeiling, true);
});

test('Salary calculator switches tax years, syncs URL #year=, and resets to default year', async () => {
  const page = await mountCalculatorPage('docs/calculators/salary.markdown', 'docs/assets/js/salary_calculator.js', {
    pathname: '/calculators/salary/'
  });
  assert.equal(page.get('salary-tax-year').value, '2026');
  assert.equal(page.get('salary-year-note').hidden, true);
  for (const el of page.resElements) {
    assert.equal(el.textContent, page.staticResDefaults[el.id]);
  }

  page.setSelect('salary-tax-year', '2025');
  assert.equal(normalizeBidi(page.get('res-sal-net').textContent), '15,688.00 ש"ח');
  assert.equal(normalizeBidi(page.get('res-sal-income-tax').textContent), '4,654 ש"ח');
  assert.equal(page.get('salary-year-note').hidden, false);
  assert.equal(page.historyCalls.at(-1), '/calculators/salary/#year=2025');

  page.setSelect('salary-tax-year', '2026');
  assert.equal(page.get('salary-year-note').hidden, true);
  for (const el of page.resElements) {
    assert.equal(el.textContent, page.staticResDefaults[el.id]);
  }
  assert.equal(page.historyCalls.at(-1), '/calculators/salary/');

  const hydrated2025 = await mountCalculatorPage('docs/calculators/salary.markdown', 'docs/assets/js/salary_calculator.js', {
    pathname: '/calculators/salary/',
    search: '?year=2025&gross=25000'
  });
  assert.equal(hydrated2025.get('salary-tax-year').value, '2025');
  assert.equal(hydrated2025.get('salary-year-note').hidden, false);
  assert.equal(normalizeBidi(hydrated2025.get('res-sal-net').textContent), '15,688.00 ש"ח');

  const invalidYear = await mountCalculatorPage('docs/calculators/salary.markdown', 'docs/assets/js/salary_calculator.js', {
    pathname: '/calculators/salary/',
    search: '?year=1999'
  });
  assert.equal(invalidYear.get('salary-tax-year').value, '2026');
  assert.equal(invalidYear.get('salary-year-note').hidden, true);

  hydrated2025.click('calc-reset-btn');
  assert.equal(hydrated2025.get('salary-tax-year').value, '2026');
  assert.equal(hydrated2025.get('salary-year-note').hidden, true);
  for (const el of hydrated2025.resElements) {
    assert.equal(el.textContent, hydrated2025.staticResDefaults[el.id]);
  }
});

test('calculators hydrate from URL hash fragments and prioritize hash over legacy query params', async () => {
  const sal = await mountCalculatorPage('docs/calculators/salary.markdown', 'docs/assets/js/salary_calculator.js', {
    pathname: '/calculators/salary/',
    search: '?gross=30000&raise=1000',
    hash: '#gross=50000&kh=custom&kh_pct=80'
  });
  assert.equal(sal.errorBanner.hidden, true);
  assert.equal(sal.get('salary-gross').value, '50000');
  assert.equal(sal.get('salary-raise').value, '1000');
  assert.equal(sal.get('salary-kh-mode').value, 'custom');
  assert.equal(sal.get('salary-kh-custom-pct').value, '80');

  const espp = await mountCalculatorPage('docs/calculators/espp.markdown', 'docs/assets/js/espp_calculator.js', {
    pathname: '/calculators/espp/',
    hash: '#gross=36000&pct=15&lookback=0'
  });
  assert.equal(espp.errorBanner.hidden, true);
  assert.equal(espp.get('espp-gross').value, '36000');
  assert.equal(espp.get('espp-contrib-pct').value, '15');
  assert.equal(espp.get('espp-lookback').checked, false);

  const rsu = await mountCalculatorPage('docs/calculators/rsu.markdown', 'docs/assets/js/rsu_calculator.js', {
    pathname: '/calculators/rsu/',
    hash: '#gross=45000&shares=600&bl=0'
  });
  assert.equal(rsu.errorBanner.hidden, true);
  assert.equal(rsu.get('rsu-gross').value, '45000');
  assert.equal(rsu.get('rsu-shares').value, '600');
  assert.equal(rsu.get('rsu-include-bl').checked, false);
  assert.equal(rsu.get('res-rsu-insurance-ils').textContent, 'לא נכלל');
});

test('analytics_events.js tracks targeted links, middle-clicks, and nested elements while sanitizing calculator page_location', () => {
  const analyticsSrc = fs.readFileSync(path.join(REPO_ROOT, 'docs/assets/js/analytics_events.js'), 'utf8');

  function mountAnalytics(loc) {
    const gtagCalls = [];
    const handlers = {};
    const sandbox = {
      URL,
      document: {
        readyState: 'complete',
        addEventListener(eventName, handler) {
          handlers[eventName] = handler;
        }
      },
      location: loc,
      gtag(...args) {
        gtagCalls.push(args);
      }
    };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;
    vm.createContext(sandbox);
    vm.runInContext(analyticsSrc, sandbox, { filename: 'analytics_events.js' });

    function makeAnchor(href) {
      return {
        tagName: 'A',
        getAttribute(attr) {
          return attr === 'href' ? href : null;
        }
      };
    }

    return {
      api: sandbox.Payslip101Analytics,
      gtagCalls,
      clickHref(href, nested) {
        const anchor = makeAnchor(href);
        const target = nested ? { tagName: 'IMG', parentElement: anchor } : anchor;
        handlers.click({ target });
      },
      auxClickHref(href, button, nested) {
        const anchor = makeAnchor(href);
        const target = nested ? { tagName: 'IMG', parentElement: anchor } : anchor;
        handlers.auxclick({ target, button });
      }
    };
  }

  const onCalc = mountAnalytics({
    origin: 'https://www.payslip101.info',
    pathname: '/calculators/salary/',
    search: '?gross=48000&raise=2000',
    hash: '#gross=48000'
  });
  onCalc.api.track('calculator_interact', { calculator: 'salary' });
  assert.deepEqual(JSON.parse(JSON.stringify(onCalc.gtagCalls[0])), [
    'event',
    'calculator_interact',
    {
      calculator: 'salary',
      page_location: 'https://www.payslip101.info/calculators/salary/'
    }
  ]);

  // Outbound click from a calculator page still sanitizes page_location
  onCalc.clickHref('https://docs.google.com/spreadsheets/d/1eLogjGp_J_lCY8TWdk6whWNCb-JdGE8FUvhvFUmmhX4/copy');
  assert.deepEqual(JSON.parse(JSON.stringify(onCalc.gtagCalls[1])), [
    'event',
    'sheets_copy_click',
    {
      link_type: 'copy',
      page_path: '/calculators/salary/',
      transport_type: 'beacon',
      page_location: 'https://www.payslip101.info/calculators/salary/'
    }
  ]);

  const onPost = mountAnalytics({
    origin: 'https://www.payslip101.info',
    pathname: '/post/example/',
    search: '?utm_source=telegram',
    hash: ''
  });
  onPost.clickHref('https://docs.google.com/spreadsheets/d/1eLogjGp_J_lCY8TWdk6whWNCb-JdGE8FUvhvFUmmhX4/copy');
  onPost.clickHref('https://drive.google.com/drive/folders/1JZmJg2pkD97mQ_fJOBcbuyMOiO_fFsCr?usp=sharing');
  onPost.clickHref('https://www.linkedin.com/in/eyal-itkin-22387014a/');
  onPost.clickHref('https://github.com/eyalitki', true);
  onPost.clickHref('https://github.com/eyalitki/payslip101');
  onPost.clickHref('https://github.com/eyalitki/payslip101/blob/main/docs/assets/data/tax_constants.json');
  onPost.clickHref('https://t.me/payslip101', true);
  onPost.clickHref('https://t.me/payslip101/123');
  onPost.auxClickHref('https://t.me/payslip101/456', 1);
  onPost.auxClickHref('https://t.me/payslip101/789', 2); // right-click ignored
  onPost.clickHref('/calculators/espp/#gross=36000&pct=15');
  onPost.clickHref('/calculators/salary/?gross=48000&raise=2000');

  // External reference links and non-project GitHub/Telegram targets emit nothing
  onPost.clickHref('https://www.gov.il/he/service/tax-simulator');
  onPost.clickHref('https://www.btl.gov.il/');
  onPost.clickHref('https://github.com/other/repo');
  onPost.clickHref('https://t.me/otherchannel');

  assert.deepEqual(JSON.parse(JSON.stringify(onPost.gtagCalls)), [
    ['event', 'sheets_copy_click', { link_type: 'copy', page_path: '/post/example/', transport_type: 'beacon' }],
    ['event', 'sheets_folder_click', { link_type: 'folder', page_path: '/post/example/', transport_type: 'beacon' }],
    ['event', 'linkedin_click', { page_path: '/post/example/', transport_type: 'beacon' }],
    ['event', 'github_click', { link_type: 'profile', page_path: '/post/example/', transport_type: 'beacon' }],
    ['event', 'github_click', { link_type: 'repo', page_path: '/post/example/', transport_type: 'beacon' }],
    ['event', 'github_click', { link_type: 'source_file', page_path: '/post/example/', transport_type: 'beacon' }],
    ['event', 'telegram_click', { link_type: 'group', page_path: '/post/example/', transport_type: 'beacon' }],
    ['event', 'telegram_click', { link_type: 'message', page_path: '/post/example/', transport_type: 'beacon' }],
    ['event', 'telegram_click', { link_type: 'message', page_path: '/post/example/', transport_type: 'beacon' }],
    ['event', 'calculator_cta_click', { target_calculator: '/calculators/espp/', from_path: '/post/example/' }],
    ['event', 'calculator_cta_click', { target_calculator: '/calculators/salary/', from_path: '/post/example/' }]
  ]);
});

test('default.html GA4 config script redacts calculator query/hash from page_location and page_referrer', () => {
  const layoutHtml = fs.readFileSync(path.join(REPO_ROOT, 'docs/_layouts/default.html'), 'utf8');
  const scriptMatch = layoutHtml.match(/<script>\s*(window\.dataLayer[\s\S]*?gtag\('config',\s*'G-V55687XNVG'[\s\S]*?)<\/script>/);
  assert.ok(scriptMatch, 'Expected inline GA4 config script in docs/_layouts/default.html');
  const scriptSrc = scriptMatch[1];

  function runGaConfig(loc, referrer) {
    const configCalls = [];
    const sandbox = {
      URL,
      window: null,
      document: { referrer },
      location: loc
    };
    sandbox.window = sandbox;
    vm.createContext(sandbox);
    vm.runInContext(scriptSrc, sandbox, { filename: 'default.html#ga4' });
    const realGtag = sandbox.gtag;
    assert.equal(typeof realGtag, 'function');
    for (const entry of sandbox.dataLayer) {
      if (entry[0] === 'config') {
        configCalls.push({ id: entry[1], config: entry[2] });
      }
    }
    return configCalls;
  }

  const calcVisit = runGaConfig({
    origin: 'https://www.payslip101.info',
    pathname: '/calculators/salary/',
    search: '?gross=48000&raise=2000',
    hash: '#foo=bar'
  }, '');
  assert.equal(calcVisit.length, 1);
  assert.equal(calcVisit[0].id, 'G-V55687XNVG');
  assert.deepEqual(JSON.parse(JSON.stringify(calcVisit[0].config)), {
    page_location: 'https://www.payslip101.info/calculators/salary/'
  });

  const postFromCalc = runGaConfig({
    origin: 'https://www.payslip101.info',
    pathname: '/post/example/',
    search: '',
    hash: ''
  }, 'https://www.payslip101.info/calculators/salary/?gross=48000');
  assert.deepEqual(JSON.parse(JSON.stringify(postFromCalc[0].config)), {
    page_referrer: 'https://www.payslip101.info/calculators/salary/'
  });

  const postFromExternal = runGaConfig({
    origin: 'https://www.payslip101.info',
    pathname: '/post/example/',
    search: '?utm_source=telegram',
    hash: ''
  }, 'https://www.google.com/search?q=payslip101');
  assert.deepEqual(JSON.parse(JSON.stringify(postFromExternal[0].config)), {});
});
