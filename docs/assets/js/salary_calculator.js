(function (root) {
  'use strict';

  var Tax = root.Payslip101Tax || (typeof require === 'function' ? require('./tax_calc.js') : null);

  function calculateSalaryAndRaise(inputs, constants) {
    var c = constants || Tax.FALLBACK_CONSTANTS;
    var grossMonthly = Math.max(0, Number(inputs.grossMonthly) || 0);
    var creditPoints = inputs.creditPoints === undefined ? 2.25 : Math.max(0, Number(inputs.creditPoints) || 0);
    var khMode = inputs.khMode || 'full';
    var khCustomPct = inputs.khCustomPct === undefined ? 80 : Math.max(0, Math.min(100, Number(inputs.khCustomPct) || 0));
    var unsocialIncome = Math.max(0, Number(inputs.unsocialIncome) || 0);
    var additionalTaxable = Math.max(0, Number(inputs.additionalTaxable) || 0);
    var disabilityRatePct = Math.max(0, Math.min(2.5, Number(inputs.disabilityRatePct) || 0));
    var disabilityScope = inputs.disabilityScope || 'executive';
    var raiseAmount = Math.max(0, Number(inputs.raiseAmount) || 0);

    var opts = {
      creditPoints: creditPoints,
      khMode: khMode,
      khCustomPct: khCustomPct,
      unsocialIncome: unsocialIncome,
      additionalTaxable: additionalTaxable,
      disabilityRatePct: disabilityRatePct,
      disabilityScope: disabilityScope,
      roundTaxes: true
    };

    var current = Tax.calculatePayslip(grossMonthly, c, opts);
    var afterRaise = Tax.calculatePayslip(grossMonthly + raiseAmount, c, opts);
    var marginalAgorot = Tax.marginalNetAgorot(grossMonthly, c, opts);

    var raiseNetGain = afterRaise.net - current.net;
    var raiseKeptRatio = raiseAmount > 0 ? raiseNetGain / raiseAmount : 0;
    var totalOutflows = current.totalTaxes + current.employeeDeductions;
    var blCeiling = c.bituach_leumi_brackets[1].max;

    return {
      current: current,
      afterRaise: afterRaise,
      raiseAmount: raiseAmount,
      raiseNetGain: raiseNetGain,
      raiseKeptRatio: raiseKeptRatio,
      marginalAgorot: marginalAgorot,
      totalOutflows: totalOutflows,
      aboveBlCeiling: current.taxableIncome >= blCeiling,
      inSurtax: current.taxableIncome >= c.surtax_monthly_threshold
    };
  }

  function initSalaryPage() {
    if (typeof document === 'undefined') return;
    var form = document.getElementById('salary-calc-form');
    if (!form) return;

    var constantsBundle = Tax.FALLBACK_CONSTANTS;
    var FIELD_SPECS = [
      { param: 'year', id: 'salary-tax-year', type: 'select' },
      { param: 'gross', id: 'salary-gross', type: 'number' },
      { param: 'raise', id: 'salary-raise', type: 'number' },
      { param: 'cp', id: 'salary-credit-points', type: 'number' },
      { param: 'kh', id: 'salary-kh-mode', type: 'select' },
      { param: 'kh_pct', id: 'salary-kh-custom-pct', type: 'number' },
      { param: 'dis_scope', id: 'salary-disability-scope', type: 'select' },
      { param: 'dis_rate', id: 'salary-disability-rate', type: 'number' },
      { param: 'unsocial', id: 'salary-unsocial', type: 'number' },
      { param: 'extra', id: 'salary-extra-taxable', type: 'number' }
    ];
    var defaults = Tax.readDefaults(FIELD_SPECS);
    var shareCtrl = null;

    function getEl(id) {
      return document.getElementById(id);
    }

    function readInputs() {
      var cpVal = parseFloat(getEl('salary-credit-points').value);
      var customKhEl = getEl('salary-kh-custom-pct');
      var unsocialEl = getEl('salary-unsocial');
      var disRateEl = getEl('salary-disability-rate');
      var disScopeEl = getEl('salary-disability-scope');
      var customKhVal = customKhEl ? parseFloat(customKhEl.value) : 80;
      var unsocialVal = unsocialEl ? parseFloat(unsocialEl.value) : 0;
      var disRateVal = disRateEl ? parseFloat(disRateEl.value) : 0;
      return {
        grossMonthly: parseFloat(getEl('salary-gross').value),
        creditPoints: isFinite(cpVal) ? cpVal : 0,
        khMode: getEl('salary-kh-mode').value,
        khCustomPct: isFinite(customKhVal) ? customKhVal : 0,
        unsocialIncome: isFinite(unsocialVal) ? unsocialVal : 0,
        additionalTaxable: parseFloat(getEl('salary-extra-taxable').value),
        disabilityRatePct: isFinite(disRateVal) ? disRateVal : 0,
        disabilityScope: disScopeEl ? disScopeEl.value : 'executive',
        raiseAmount: parseFloat(getEl('salary-raise').value)
      };
    }

    function render() {
      var yearEl = getEl('salary-tax-year');
      var selectedYear = yearEl ? yearEl.value : constantsBundle.year;
      var activeConstants = Tax.getConstantsForYear(constantsBundle, selectedYear);

      var khSelect = getEl('salary-kh-mode');
      if (khSelect && khSelect.options) {
        var khCapText = Tax.formatILS(activeConstants.keren_hishtalmut_cap, 0);
        for (var i = 0; i < khSelect.options.length; i++) {
          var opt = khSelect.options[i];
          if (opt.value === 'full') {
            opt.textContent = 'מלוא השכר (כולל הטבה חייבת מעל ' + khCapText + ')';
          } else if (opt.value === 'capped') {
            opt.textContent = 'עד תקרת המס בלבד (' + khCapText + ' – ללא זקיפה)';
          }
        }
      }

      var yearNote = getEl('salary-year-note');
      if (yearNote) {
        if (Number(activeConstants.year) !== Number(constantsBundle.year)) {
          yearNote.hidden = false;
          yearNote.textContent = 'מציג חישוב לפי נתוני שנת המס ' + activeConstants.year + '. ההסברים והדוגמאות שבהמשך העמוד מבוססים על שנת המס ' + constantsBundle.year + '.';
        } else {
          yearNote.hidden = true;
        }
      }

      var inputs = readInputs();
      var customWrap = getEl('salary-kh-custom-wrap');
      if (customWrap) {
        customWrap.hidden = inputs.khMode !== 'custom';
        getEl('salary-kh-custom-pct').disabled = customWrap.hidden;
      }
      var res = calculateSalaryAndRaise(inputs, activeConstants);
      var valid = Number.isFinite(res.current.net) && Number.isFinite(res.afterRaise.net);
      var hint = getEl('salary-tax-note');
      if (!Tax.showCalculatorInputState(form, valid)) {
        hint.textContent = '';
        return;
      }
      var cur = res.current;

      getEl('res-sal-net').textContent = Tax.formatILS(cur.net, 2);
      getEl('res-sal-net-ratio').textContent = Tax.formatPct(cur.netRatio, 1);
      getEl('res-sal-gross').textContent = Tax.formatILS(cur.totalGrossCash, 0);

      getEl('res-sal-total-out').textContent = Tax.formatILS(res.totalOutflows, 0);
      getEl('res-sal-total-taxes').textContent = Tax.formatILS(cur.totalTaxes, 0);
      getEl('res-sal-emp-ded').textContent = Tax.formatILS(cur.employeeDeductions, 0);

      getEl('res-sal-raise-amt').textContent = Tax.formatILS(res.raiseAmount, 2);
      getEl('res-sal-raise-gain').textContent = Tax.formatILS(res.raiseNetGain, 2);
      getEl('res-sal-raise-kept').textContent = Tax.formatPct(res.raiseKeptRatio, 1);
      getEl('res-sal-new-net').textContent = Tax.formatILS(res.afterRaise.net, 2);

      getEl('res-sal-taxable-income').textContent = Tax.formatILS(cur.taxableIncome, 0);
      getEl('res-sal-zkifa').textContent = Tax.formatILS(cur.zkifaTotal, 0);
      getEl('res-sal-income-tax').textContent = Tax.formatILS(cur.incomeTax, 0);
      getEl('res-sal-bl').textContent = Tax.formatILS(cur.bituachLeumi, 0);
      getEl('res-sal-health').textContent = Tax.formatILS(cur.healthTax, 0);
      getEl('res-sal-emp-pension').textContent = Tax.formatILS(cur.employeePension, 0);
      getEl('res-sal-emp-kh').textContent = Tax.formatILS(cur.employeeKh, 0);
      getEl('res-sal-er-deposits').textContent = Tax.formatILS(cur.employerDepositsTotal, 0);
      getEl('res-sal-marginal-agorot').textContent = Tax.formatNumber(res.marginalAgorot, 1) + ' אג\' נטו מכל שקל העלאה';

      if (res.aboveBlCeiling) {
        hint.textContent = 'מדרגת מס שולית: ' + Tax.formatPct(cur.marginalItRate, 0) + ' · מעל תקרת ביטוח לאומי (' + Tax.formatILS(activeConstants.bituach_leumi_brackets[1].max, 0) + ')';
      } else {
        hint.textContent = 'מדרגת מס שולית: ' + Tax.formatPct(cur.marginalItRate, 0) + ' + ביטוח לאומי ובריאות: ' + Tax.formatPct(cur.marginalBlCombinedRate, 2);
      }

      var surtaxWarn = getEl('salary-surtax-warning');
      if (res.inSurtax) {
        surtaxWarn.hidden = false;
        surtaxWarn.textContent = 'ההכנסה החייבת עוברת את סף מס היסף החודשי (' + Tax.formatILS(activeConstants.surtax_monthly_threshold, 0) + '), ולכן מדרגת המס כוללת תוספת של 3% מס יסף.';
      } else {
        surtaxWarn.hidden = true;
      }
      if (shareCtrl) shareCtrl.syncUrl(true);
    }

    Tax.applyQueryParams(
      FIELD_SPECS,
      root.location ? root.location.search : '',
      root.location ? root.location.hash : ''
    );
    shareCtrl = Tax.setupCalculatorShare({
      calcName: 'salary',
      form: form,
      fieldSpecs: FIELD_SPECS,
      defaults: defaults,
      onReset: render
    });
    render();

    form.addEventListener('input', render);
    form.addEventListener('change', render);

    Tax.loadConstants().then(function (c) {
      constantsBundle = c;
      render();
    });
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initSalaryPage);
    } else {
      initSalaryPage();
    }
  }

  var api = { calculateSalaryAndRaise: calculateSalaryAndRaise };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.Payslip101Salary = api;
})(typeof window !== 'undefined' ? window : globalThis);
