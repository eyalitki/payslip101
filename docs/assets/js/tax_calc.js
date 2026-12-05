(function (root) {
  'use strict';

  var FALLBACK_CONSTANTS = {
    year: 2026,
    credit_point_monthly: 242,
    pension_credit_income_cap: 9700,
    pension_credit_employee_cap: 679,
    pension_credit_rate: 0.35,
    pension_salary_cap: 27102,
    pension_employer_tax_cap_salary: 34423,
    pension_employer_max_rate_for_cap: 0.075,
    keren_hishtalmut_cap: 15712,
    severance_monthly_cap: 45600,
    employee_pension_rate: 0.06,
    employer_pension_rate: 0.065,
    employer_severance_rate: 0.08333333333333333,
    employee_kh_rate: 0.025,
    employer_kh_rate: 0.075,
    surtax_annual_threshold: 721560,
    surtax_monthly_threshold: 60130,
    surtax_rate: 0.03,
    surtax_capital_extra_rate: 0.02,
    capital_gains_rate: 0.25,
    income_tax_brackets: [
      { min: 0, max: 7010, rate: 0.10, prior_tax: 0 },
      { min: 7010, max: 10060, rate: 0.14, prior_tax: 701 },
      { min: 10060, max: 19000, rate: 0.20, prior_tax: 1128 },
      { min: 19000, max: 25100, rate: 0.31, prior_tax: 2916 },
      { min: 25100, max: 46690, rate: 0.35, prior_tax: 4807 },
      { min: 46690, max: 60130, rate: 0.47, prior_tax: 12363.5 },
      { min: 60130, max: null, rate: 0.50, prior_tax: 18680.3 }
    ],
    bituach_leumi_brackets: [
      { min: 0, max: 7703, bl_rate: 0.0104, bl_prior: 0.0, health_rate: 0.0323, health_prior: 0.0 },
      { min: 7703, max: 51910, bl_rate: 0.07, bl_prior: 80.1112, health_rate: 0.0517, health_prior: 248.8069 },
      { min: 51910, max: null, bl_rate: 0.0, bl_prior: 3174.6012, health_rate: 0.0, health_prior: 2534.3088 }
    ],
    historical_years: {
      "2025": {
        year: 2025,
        credit_point_monthly: 242,
        pension_credit_income_cap: 9700,
        pension_credit_employee_cap: 679,
        pension_credit_rate: 0.35,
        pension_salary_cap: 26210,
        pension_employer_tax_cap_salary: 33290,
        pension_employer_max_rate_for_cap: 0.075,
        keren_hishtalmut_cap: 15712,
        severance_monthly_cap: 44100,
        employee_pension_rate: 0.06,
        employer_pension_rate: 0.065,
        employer_severance_rate: 0.08333333333333333,
        employee_kh_rate: 0.025,
        employer_kh_rate: 0.075,
        surtax_annual_threshold: 721560,
        surtax_monthly_threshold: 60130,
        surtax_rate: 0.03,
        surtax_capital_extra_rate: 0.02,
        capital_gains_rate: 0.25,
        income_tax_brackets: [
          { min: 0, max: 7010, rate: 0.10, prior_tax: 0 },
          { min: 7010, max: 10060, rate: 0.14, prior_tax: 701 },
          { min: 10060, max: 16150, rate: 0.20, prior_tax: 1128 },
          { min: 16150, max: 22440, rate: 0.31, prior_tax: 2346 },
          { min: 22440, max: 46690, rate: 0.35, prior_tax: 4295.9 },
          { min: 46690, max: 60130, rate: 0.47, prior_tax: 12783.4 },
          { min: 60130, max: null, rate: 0.50, prior_tax: 19100.2 }
        ],
        bituach_leumi_brackets: [
          { min: 0, max: 7522, bl_rate: 0.0104, bl_prior: 0.0, health_rate: 0.0323, health_prior: 0.0 },
          { min: 7522, max: 50695, bl_rate: 0.07, bl_prior: 78.2288, health_rate: 0.0517, health_prior: 242.9606 },
          { min: 50695, max: null, bl_rate: 0.0, bl_prior: 3100.3388, health_rate: 0.0, health_prior: 2475.0047 }
        ]
      }
    }
  };

  function excelRound(value, digits) {
    var d = digits || 0;
    var scale = Math.pow(10, d);
    if (value >= 0) {
      return Math.floor(value * scale + 0.5 + 1e-12) / scale;
    }
    return -Math.floor(-value * scale + 0.5 + 1e-12) / scale;
  }

  function lookupBracket(value, brackets) {
    var chosen = brackets[0];
    for (var i = 0; i < brackets.length; i++) {
      if (value >= brackets[i].min) {
        chosen = brackets[i];
      } else {
        break;
      }
    }
    return chosen;
  }

  function resolveKhSalary(g, khCap, khModeOrBool, khCustomPct) {
    if (khModeOrBool === 'none') return 0;
    if (khModeOrBool === false || khModeOrBool === 'capped') return Math.min(g, khCap);
    if (khModeOrBool === 'custom') {
      var pct = Math.max(0, Math.min(100, Number(khCustomPct) || 0));
      return g * (pct / 100);
    }
    return g;
  }

  function computeTaxableComponents(gross, constants, optsOrKhMode, additionalTaxable) {
    var c = constants || FALLBACK_CONSTANTS;
    var o = (optsOrKhMode && typeof optsOrKhMode === 'object')
      ? optsOrKhMode
      : { khMode: optsOrKhMode, additionalTaxable: additionalTaxable };
    var g = Math.max(0, Number(gross) || 0);
    var unsocial = Math.max(0, Number(o.unsocialIncome) || 0);
    var extra = Math.max(0, Number(o.additionalTaxable) || 0);
    var khMode = o.khMode !== undefined ? o.khMode : (o.fullKh === false ? 'capped' : 'full');
    var khSalary = resolveKhSalary(g, c.keren_hishtalmut_cap, khMode, o.khCustomPct);
    var khTaxable = Math.max(0, khSalary - c.keren_hishtalmut_cap) * c.employer_kh_rate;

    var pensionCap = c.pension_salary_cap;
    var dRate = Math.max(0, Math.min(0.025, (Number(o.disabilityRatePct) || 0) / 100));
    var erPensionReg = Math.min(g, pensionCap) * c.employer_pension_rate;
    var erPensionExec = Math.max(0, g - pensionCap) * Math.max(0, c.employer_pension_rate - dRate);
    var disabilityBase = (o.disabilityScope === 'all' && g > pensionCap) ? g : Math.max(0, g - pensionCap);
    var erDisability = disabilityBase * dRate;
    var erPensionTotal = erPensionReg + erPensionExec + erDisability;
    var erPensionLimit = excelRound(c.pension_employer_tax_cap_salary * c.pension_employer_max_rate_for_cap, 2);
    var pensionTaxable = Math.max(0, erPensionTotal - erPensionLimit);

    var erSev = g * c.employer_severance_rate;
    var sevTaxable = Math.max(0, erSev - c.severance_monthly_cap / 12);

    return {
      gross: g,
      unsocialIncome: unsocial,
      khSalary: khSalary,
      khTaxable: khTaxable,
      pensionTaxable: pensionTaxable,
      sevTaxable: sevTaxable,
      additionalTaxable: extra,
      erPension: erPensionReg + erPensionExec,
      erDisability: erDisability,
      erPensionTotal: erPensionTotal,
      taxableIncome: g + unsocial + extra + khTaxable + pensionTaxable + sevTaxable
    };
  }

  function calculateTaxableIncome(gross, constants, fullKh) {
    return computeTaxableComponents(gross, constants, fullKh, 0).taxableIncome;
  }

  function calculatePayslip(gross, constants, opts) {
    var c = constants || FALLBACK_CONSTANTS;
    var o = opts || {};
    var creditPoints = o.creditPoints === undefined ? 2.25 : Math.max(0, Number(o.creditPoints) || 0);
    var roundTaxes = o.roundTaxes !== false;

    var comp = computeTaxableComponents(gross, c, o);
    var g = comp.gross;
    var it = lookupBracket(comp.taxableIncome, c.income_tax_brackets);
    var bl = lookupBracket(comp.taxableIncome, c.bituach_leumi_brackets);

    var employeePension = g * c.employee_pension_rate;
    var employeeKh = comp.khSalary * c.employee_kh_rate;
    var employerPension = comp.erPension;
    var employerDisability = comp.erDisability;
    var employerSeverance = g * c.employer_severance_rate;
    var employerKh = comp.khSalary * c.employer_kh_rate;

    var grossIncomeTax = it.rate * (comp.taxableIncome - it.min) + it.prior_tax;
    var creditsShield = creditPoints * c.credit_point_monthly;
    var pensionCredit = Math.min(c.pension_credit_employee_cap, employeePension) * c.pension_credit_rate;
    var incomeTaxRaw = Math.max(0, grossIncomeTax - creditsShield - pensionCredit);
    var blRaw = bl.bl_rate * (comp.taxableIncome - bl.min) + bl.bl_prior;
    var healthRaw = bl.health_rate * (comp.taxableIncome - bl.min) + bl.health_prior;

    var incomeTax = roundTaxes ? excelRound(incomeTaxRaw, 0) : incomeTaxRaw;
    var bituachLeumi = roundTaxes ? excelRound(blRaw, 0) : blRaw;
    var healthTax = roundTaxes ? excelRound(healthRaw, 0) : healthRaw;
    var totalTaxes = incomeTax + bituachLeumi + healthTax;
    var employeeDeductions = employeePension + employeeKh;
    var totalGrossCash = g + comp.unsocialIncome;
    var net = totalGrossCash - employeeDeductions - totalTaxes;

    return {
      gross: g,
      unsocialIncome: comp.unsocialIncome,
      totalGrossCash: totalGrossCash,
      taxableIncome: comp.taxableIncome,
      zkifaTotal: comp.khTaxable + comp.pensionTaxable + comp.sevTaxable,
      khTaxable: comp.khTaxable,
      pensionTaxable: comp.pensionTaxable,
      sevTaxable: comp.sevTaxable,
      additionalTaxable: comp.additionalTaxable,
      grossIncomeTax: grossIncomeTax,
      creditsShield: creditsShield,
      pensionCredit: pensionCredit,
      incomeTax: incomeTax,
      bituachLeumi: bituachLeumi,
      healthTax: healthTax,
      totalTaxes: totalTaxes,
      employeePension: employeePension,
      employeeKh: employeeKh,
      employeeDeductions: employeeDeductions,
      employerPension: employerPension,
      employerDisability: employerDisability,
      employerSeverance: employerSeverance,
      employerKh: employerKh,
      employerDepositsTotal: comp.erPensionTotal + employerSeverance + employerKh,
      net: net,
      netRatio: totalGrossCash > 0 ? net / totalGrossCash : 0,
      marginalItRate: it.rate,
      marginalBlCombinedRate: bl.bl_rate + bl.health_rate
    };
  }

  function marginalNetAgorot(gross, constants, opts) {
    var o = opts || {};
    var unrounded = {
      creditPoints: o.creditPoints,
      khMode: o.khMode,
      khCustomPct: o.khCustomPct,
      fullKh: o.fullKh,
      unsocialIncome: o.unsocialIncome,
      additionalTaxable: o.additionalTaxable,
      disabilityRatePct: o.disabilityRatePct,
      disabilityScope: o.disabilityScope,
      roundTaxes: false
    };
    var g = Math.max(0, Number(gross) || 0);
    var p0 = calculatePayslip(g, constants, unrounded);
    var p1 = calculatePayslip(g + 1, constants, unrounded);
    return excelRound((p1.net - p0.net) * 100, 1);
  }

  function getMarginalRates(gross, constants, fullKh) {
    var c = constants || FALLBACK_CONSTANTS;
    var taxableIncome = calculateTaxableIncome(gross, c, fullKh !== false);
    var it = lookupBracket(taxableIncome, c.income_tax_brackets);
    var bl = lookupBracket(taxableIncome, c.bituach_leumi_brackets);
    var incomeTaxRate = it.rate;
    var bituachLeumiRate = bl.bl_rate;
    var healthTaxRate = bl.health_rate;
    var blCombinedRate = bituachLeumiRate + healthTaxRate;
    var blCeiling = c.bituach_leumi_brackets[1].max;
    var aboveBlCeiling = taxableIncome >= blCeiling;
    var inSurtax = taxableIncome >= c.surtax_monthly_threshold;

    return {
      taxableIncome: taxableIncome,
      incomeTaxRate: incomeTaxRate,
      bituachLeumiRate: bituachLeumiRate,
      healthTaxRate: healthTaxRate,
      blCombinedRate: blCombinedRate,
      totalPayrollTaxRate: incomeTaxRate + blCombinedRate,
      aboveBlCeiling: aboveBlCeiling,
      inSurtax: inSurtax
    };
  }

  function calculateEquityTaxes(gross, ordinaryIncome, capitalGain, constants, surtaxMode, includeInsurance) {
    var c = constants || FALLBACK_CONSTANTS;
    var months = 12;
    var before = calculatePayslip(gross, c, { roundTaxes: false });
    var after = calculatePayslip(gross, c, {
      additionalTaxable: ordinaryIncome / months,
      roundTaxes: false
    });
    var annualSalary = before.taxableIncome * months;
    var threshold = c.surtax_annual_threshold;

    // The salary engine already includes 3% surtax on employment income.
    // Separate that portion so an override can replace it and capital can use the remaining threshold.
    var ordinarySurtax = c.surtax_rate * Math.min(ordinaryIncome, Math.max(0, annualSalary + ordinaryIncome - threshold));
    var incomeTax = Math.max(0, (after.incomeTax - before.incomeTax) * months - ordinarySurtax);
    var insurance = includeInsurance
      ? ((after.bituachLeumi - before.bituachLeumi) + (after.healthTax - before.healthTax)) * months
      : 0;
    var capitalSurtax = 0;
    if (surtaxMode === 'auto') {
      capitalSurtax = c.surtax_rate * Math.min(capitalGain, Math.max(0, annualSalary + ordinaryIncome + capitalGain - threshold));
      capitalSurtax += c.surtax_capital_extra_rate * Math.max(0, capitalGain - threshold);
    } else {
      var forceGeneralSurtax = surtaxMode === '3pct' || surtaxMode === '5pct_cg';
      ordinarySurtax = forceGeneralSurtax ? ordinaryIncome * c.surtax_rate : 0;
      capitalSurtax = forceGeneralSurtax ? capitalGain * c.surtax_rate : 0;
      if (surtaxMode === '5pct_cg') capitalSurtax += capitalGain * c.surtax_capital_extra_rate;
    }
    return {
      ordinaryTax: incomeTax + insurance + ordinarySurtax,
      capitalTax: capitalGain * c.capital_gains_rate + capitalSurtax,
      insurance: insurance
    };
  }

  function showCalculatorInputState(form, resultIsFinite) {
    var valid = form.checkValidity() && resultIsFinite;
    var card = form.parentElement;
    card.querySelector('.calc-input-error').hidden = valid;
    if (!valid) {
      card.querySelectorAll('[id^="res-"]').forEach(function (element) {
        element.textContent = 'לא זמין';
      });
      card.querySelectorAll('.calc-warning:not(.calc-input-error)').forEach(function (element) {
        element.hidden = true;
      });
    }
    return valid;
  }

  function getSupportedYears(constants) {
    var c = constants || FALLBACK_CONSTANTS;
    var seen = {};
    var years = [];
    if (c.year !== undefined && c.year !== null) {
      var mainYear = Number(c.year);
      if (isFinite(mainYear) && !seen[mainYear]) {
        seen[mainYear] = true;
        years.push(mainYear);
      }
    }
    if (c.historical_years && typeof c.historical_years === 'object') {
      Object.keys(c.historical_years).forEach(function (key) {
        var yr = Number(key);
        if (isFinite(yr) && !seen[yr]) {
          seen[yr] = true;
          years.push(yr);
        }
      });
    }
    years.sort(function (a, b) { return b - a; });
    return years;
  }

  function getConstantsForYear(constants, year) {
    var c = constants || FALLBACK_CONSTANTS;
    if (year === undefined || year === null || year === '') return c;
    var target = Number(year);
    if (!isFinite(target) || target === Number(c.year)) return c;
    var key = String(target);
    if (c.historical_years && Object.prototype.hasOwnProperty.call(c.historical_years, key)) {
      return c.historical_years[key];
    }
    return c;
  }

  function loadConstants() {
    if (typeof fetch !== 'function') {
      return Promise.resolve(FALLBACK_CONSTANTS);
    }
    return fetch('/assets/data/tax_constants.json')
      .then(function (resp) {
        if (!resp.ok) throw new Error('HTTP ' + resp.status);
        return resp.json();
      })
      .catch(function () {
        return FALLBACK_CONSTANTS;
      });
  }

  function formatNumber(num, decimals) {
    var d = typeof decimals === 'number' ? decimals : 0;
    var n = Number(num);
    if (!isFinite(n)) n = 0;
    return n.toLocaleString('he-IL', {
      minimumFractionDigits: d,
      maximumFractionDigits: d
    });
  }

  function formatILS(num, decimals) {
    return formatNumber(num, typeof decimals === 'number' ? decimals : 0) + ' ש"ח';
  }

  function formatUSD(num, decimals) {
    return '$' + formatNumber(num, typeof decimals === 'number' ? decimals : 2);
  }

  function formatPct(rate, decimals) {
    var d = typeof decimals === 'number' ? decimals : 1;
    return formatNumber((Number(rate) || 0) * 100, d) + '%';
  }

  function readDefaults(fieldSpecs) {
    var defaults = {};
    if (typeof document === 'undefined') return defaults;
    for (var i = 0; i < fieldSpecs.length; i++) {
      var spec = fieldSpecs[i];
      var el = document.getElementById(spec.id);
      if (!el) continue;
      defaults[spec.param] = spec.type === 'checkbox' ? Boolean(el.checked) : String(el.value);
    }
    return defaults;
  }

  function hasSelectOption(el, value) {
    if (!el.options) return false;
    for (var i = 0; i < el.options.length; i++) {
      if (String(el.options[i].value) === value) return true;
    }
    return false;
  }

  function applyParamString(fieldSpecs, rawStr, prefix, URLSearch) {
    if (!rawStr) return false;
    var cleaned = rawStr.charAt(0) === prefix ? rawStr.slice(1) : rawStr;
    if (!cleaned) return false;
    var params = new URLSearch(cleaned);
    var applied = false;
    for (var i = 0; i < fieldSpecs.length; i++) {
      var spec = fieldSpecs[i];
      if (!params.has(spec.param)) continue;
      var el = document.getElementById(spec.id);
      if (!el) continue;
      var raw = params.get(spec.param);
      if (spec.type === 'checkbox') {
        if (raw === '1' || raw === 'true') {
          el.checked = true;
          applied = true;
        } else if (raw === '0' || raw === 'false') {
          el.checked = false;
          applied = true;
        }
      } else if (spec.type === 'select') {
        if (hasSelectOption(el, raw)) {
          el.value = raw;
          applied = true;
        }
      } else {
        var trimmed = String(raw).trim();
        if (trimmed !== '' && Number.isFinite(Number(trimmed))) {
          el.value = trimmed;
          applied = true;
        }
      }
    }
    return applied;
  }

  function applyQueryParams(fieldSpecs, searchStr, hashStr) {
    var URLSearch = root.URLSearchParams || (typeof URLSearchParams === 'function' ? URLSearchParams : null);
    if (!URLSearch || typeof document === 'undefined') return false;
    var appliedSearch = applyParamString(fieldSpecs, searchStr, '?', URLSearch);
    var appliedHash = applyParamString(fieldSpecs, hashStr, '#', URLSearch);
    return appliedSearch || appliedHash;
  }

  function buildShareUrl(baseUrl, fieldSpecs, defaults) {
    if (typeof document === 'undefined') return baseUrl;
    var pairs = [];
    for (var i = 0; i < fieldSpecs.length; i++) {
      var spec = fieldSpecs[i];
      var el = document.getElementById(spec.id);
      if (!el) continue;
      var defVal = defaults[spec.param];
      if (spec.type === 'checkbox') {
        var curChecked = Boolean(el.checked);
        if (curChecked !== Boolean(defVal)) {
          pairs.push(encodeURIComponent(spec.param) + '=' + (curChecked ? '1' : '0'));
        }
      } else if (spec.type === 'select') {
        var curSel = String(el.value);
        if (curSel !== String(defVal)) {
          pairs.push(encodeURIComponent(spec.param) + '=' + encodeURIComponent(curSel));
        }
      } else {
        var curStr = String(el.value).trim();
        var defStr = String(defVal).trim();
        var curNum = Number(curStr);
        var defNum = Number(defStr);
        var same = curStr !== '' && defStr !== '' && Number.isFinite(curNum) && Number.isFinite(defNum)
          ? curNum === defNum
          : curStr === defStr;
        if (!same && curStr !== '') {
          pairs.push(encodeURIComponent(spec.param) + '=' + encodeURIComponent(curStr));
        }
      }
    }
    return pairs.length ? baseUrl + '#' + pairs.join('&') : baseUrl;
  }

  function copyTextToClipboard(text) {
    if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      return navigator.clipboard.writeText(text).catch(function () {
        return false;
      });
    }
    if (typeof document !== 'undefined' && typeof document.createElement === 'function' && document.body) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
      } catch (err) {
        // Ignore clipboard errors on unsupported environments
      }
      document.body.removeChild(ta);
    }
    return Promise.resolve(true);
  }

  function setupCalculatorShare(options) {
    var form = options.form;
    var fieldSpecs = options.fieldSpecs;
    var defaults = options.defaults;
    var calcName = options.calcName || 'calculator';
    var hasInteracted = false;
    var statusTimer = null;

    function trackEvent(name, params) {
      if (root.Payslip101Analytics && typeof root.Payslip101Analytics.track === 'function') {
        root.Payslip101Analytics.track(name, params);
      }
    }

    function markInteracted() {
      if (!hasInteracted) {
        hasInteracted = true;
        trackEvent('calculator_interact', { calculator: calcName });
      }
    }

    if (form && typeof form.addEventListener === 'function') {
      form.addEventListener('input', markInteracted);
      form.addEventListener('change', markInteracted);
    }

    function getBasePath() {
      return root.location && root.location.pathname ? root.location.pathname : '';
    }

    function getFullOriginPath() {
      if (!root.location) return '';
      var origin = root.location.origin && root.location.origin !== 'null' ? root.location.origin : '';
      return origin + (root.location.pathname || '');
    }

    function syncUrl(isValid) {
      if (!isValid || !hasInteracted) return;
      if (root.history && typeof root.history.replaceState === 'function' && root.location) {
        var nextRelative = buildShareUrl(getBasePath(), fieldSpecs, defaults);
        root.history.replaceState(null, '', nextRelative);
      }
    }

    if (typeof document !== 'undefined') {
      var shareBtn = document.getElementById('calc-share-btn');
      var resetBtn = document.getElementById('calc-reset-btn');
      var statusEl = document.getElementById('calc-share-status');

      if (shareBtn && typeof shareBtn.addEventListener === 'function') {
        shareBtn.addEventListener('click', function () {
          var shareUrl = buildShareUrl(getFullOriginPath(), fieldSpecs, defaults);
          copyTextToClipboard(shareUrl).then(function () {
            if (statusEl) {
              statusEl.textContent = 'הקישור הועתק!';
              if (statusTimer) clearTimeout(statusTimer);
              if (typeof setTimeout === 'function') {
                statusTimer = setTimeout(function () {
                  statusEl.textContent = '';
                }, 2500);
              }
            }
          });
          trackEvent('calculator_share_copy', { calculator: calcName });
        });
      }

      if (resetBtn && typeof resetBtn.addEventListener === 'function') {
        resetBtn.addEventListener('click', function () {
          for (var i = 0; i < fieldSpecs.length; i++) {
            var spec = fieldSpecs[i];
            var el = document.getElementById(spec.id);
            if (!el || !(spec.param in defaults)) continue;
            if (spec.type === 'checkbox') {
              el.checked = Boolean(defaults[spec.param]);
            } else {
              el.value = String(defaults[spec.param]);
            }
          }
          if (statusEl) statusEl.textContent = '';
          hasInteracted = false;
          if (typeof options.onReset === 'function') {
            options.onReset();
          }
          if (root.history && typeof root.history.replaceState === 'function' && root.location) {
            root.history.replaceState(null, '', getBasePath());
          }
        });
      }
    }

    return { syncUrl: syncUrl };
  }

  var api = {
    FALLBACK_CONSTANTS: FALLBACK_CONSTANTS,
    excelRound: excelRound,
    calculateTaxableIncome: calculateTaxableIncome,
    calculatePayslip: calculatePayslip,
    marginalNetAgorot: marginalNetAgorot,
    getMarginalRates: getMarginalRates,
    calculateEquityTaxes: calculateEquityTaxes,
    showCalculatorInputState: showCalculatorInputState,
    loadConstants: loadConstants,
    getSupportedYears: getSupportedYears,
    getConstantsForYear: getConstantsForYear,
    formatNumber: formatNumber,
    formatILS: formatILS,
    formatUSD: formatUSD,
    formatPct: formatPct,
    readDefaults: readDefaults,
    applyQueryParams: applyQueryParams,
    buildShareUrl: buildShareUrl,
    setupCalculatorShare: setupCalculatorShare
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.Payslip101Tax = api;
})(typeof window !== 'undefined' ? window : globalThis);
