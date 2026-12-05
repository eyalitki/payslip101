(function (root) {
  'use strict';

  var Tax = root.Payslip101Tax || (typeof require === 'function' ? require('./tax_calc.js') : null);

  function calculateRSU(inputs, constants) {
    var c = constants || Tax.FALLBACK_CONSTANTS;
    var grossMonthly = Math.max(0, Number(inputs.grossMonthly) || 0);
    var shares = Math.max(0, Number(inputs.shares) || 0);
    var grantPrice = Math.max(0, Number(inputs.grantPrice) || 0);
    var salePrice = Math.max(0, Number(inputs.salePrice) || 0);
    var usdIls = Math.max(0.1, Number(inputs.usdIls) || 3.25);
    var holding24m = Boolean(inputs.holding24m);
    var surtaxMode = inputs.surtaxMode || 'auto';
    var includeBL = inputs.includeBituachLeumi !== false;

    var rates = Tax.getMarginalRates(grossMonthly, c, true);

    var grossSaleUSD = shares * salePrice;
    var ordinaryBaseUSD = 0;
    var capitalGainBaseUSD = 0;

    if (holding24m) {
      ordinaryBaseUSD = Math.min(grantPrice, salePrice) * shares;
      capitalGainBaseUSD = Math.max(0, salePrice - grantPrice) * shares;
    } else {
      ordinaryBaseUSD = grossSaleUSD;
      capitalGainBaseUSD = 0;
    }

    var ordinaryBaseILS = ordinaryBaseUSD * usdIls;
    var capitalGainBaseILS = capitalGainBaseUSD * usdIls;
    var taxes = Tax.calculateEquityTaxes(grossMonthly, ordinaryBaseILS, capitalGainBaseILS, c, surtaxMode, includeBL);
    var ordinaryTaxUSD = taxes.ordinaryTax / usdIls;
    var capitalGainTaxUSD = taxes.capitalTax / usdIls;
    var totalTaxUSD = ordinaryTaxUSD + capitalGainTaxUSD;
    var netProceedsUSD = grossSaleUSD - totalTaxUSD;
    var effectiveTaxRate = grossSaleUSD > 0 ? totalTaxUSD / grossSaleUSD : 0;

    return {
      rates: rates,
      ordinaryRate: ordinaryBaseILS > 0 ? taxes.ordinaryTax / ordinaryBaseILS : null,
      cgRate: capitalGainBaseILS > 0 ? taxes.capitalTax / capitalGainBaseILS : null,
      grossSaleUSD: grossSaleUSD,
      grossSaleILS: grossSaleUSD * usdIls,
      ordinaryBaseUSD: ordinaryBaseUSD,
      ordinaryBaseILS: ordinaryBaseILS,
      capitalGainBaseUSD: capitalGainBaseUSD,
      capitalGainBaseILS: capitalGainBaseILS,
      ordinaryTaxUSD: ordinaryTaxUSD,
      ordinaryTaxILS: taxes.ordinaryTax,
      capitalGainTaxUSD: capitalGainTaxUSD,
      capitalGainTaxILS: taxes.capitalTax,
      insuranceILS: taxes.insurance,
      totalTaxUSD: totalTaxUSD,
      totalTaxILS: totalTaxUSD * usdIls,
      netProceedsUSD: netProceedsUSD,
      netProceedsILS: netProceedsUSD * usdIls,
      effectiveTaxRate: effectiveTaxRate,
      isLossSale: holding24m && salePrice < grantPrice
    };
  }

  function initRSUPage() {
    if (typeof document === 'undefined') return;
    var form = document.getElementById('rsu-calc-form');
    if (!form) return;

    var activeConstants = Tax.FALLBACK_CONSTANTS;
    var FIELD_SPECS = [
      { param: 'gross', id: 'rsu-gross', type: 'number' },
      { param: 'shares', id: 'rsu-shares', type: 'number' },
      { param: 'grant', id: 'rsu-grant-price', type: 'number' },
      { param: 'sale', id: 'rsu-sale-price', type: 'number' },
      { param: 'usd', id: 'rsu-usd-ils', type: 'number' },
      { param: 'surtax', id: 'rsu-surtax', type: 'select' },
      { param: 'hold24', id: 'rsu-holding-24m', type: 'checkbox' },
      { param: 'bl', id: 'rsu-include-bl', type: 'checkbox' }
    ];
    var defaults = Tax.readDefaults(FIELD_SPECS);
    var shareCtrl = null;

    function getEl(id) {
      return document.getElementById(id);
    }

    function readInputs() {
      return {
        grossMonthly: parseFloat(getEl('rsu-gross').value),
        shares: parseFloat(getEl('rsu-shares').value),
        grantPrice: parseFloat(getEl('rsu-grant-price').value),
        salePrice: parseFloat(getEl('rsu-sale-price').value),
        usdIls: parseFloat(getEl('rsu-usd-ils').value),
        holding24m: getEl('rsu-holding-24m').checked,
        surtaxMode: getEl('rsu-surtax').value,
        includeBituachLeumi: getEl('rsu-include-bl').checked
      };
    }

    function render() {
      var inputs = readInputs();
      getEl('rsu-grant-price').disabled = !inputs.holding24m;
      var res = calculateRSU(inputs, activeConstants);
      var valid = Number.isSafeInteger(inputs.shares) && Number.isFinite(res.netProceedsILS);
      if (!Tax.showCalculatorInputState(form, valid)) return;
      getEl('res-rsu-net-ils').textContent = Tax.formatILS(res.netProceedsILS, 0);
      getEl('res-rsu-net-usd').textContent = Tax.formatUSD(res.netProceedsUSD, 2);
      getEl('res-rsu-gross-ils').textContent = Tax.formatILS(res.grossSaleILS, 0);
      getEl('res-rsu-gross-usd').textContent = Tax.formatUSD(res.grossSaleUSD, 2);
      getEl('res-rsu-total-tax-ils').textContent = Tax.formatILS(res.totalTaxILS, 0);
      getEl('res-rsu-total-tax-usd').textContent = Tax.formatUSD(res.totalTaxUSD, 2);
      getEl('res-rsu-effective-rate').textContent = Tax.formatPct(res.effectiveTaxRate, 1);
      getEl('res-rsu-ordinary-base-ils').textContent = Tax.formatILS(res.ordinaryBaseILS, 0);
      getEl('res-rsu-ordinary-rate').textContent = res.ordinaryRate === null ? 'לא חל' : Tax.formatPct(res.ordinaryRate, 2);
      getEl('res-rsu-ordinary-tax-ils').textContent = Tax.formatILS(res.ordinaryTaxILS, 0);
      getEl('res-rsu-cg-base-ils').textContent = Tax.formatILS(res.capitalGainBaseILS, 0);
      getEl('res-rsu-cg-rate').textContent = res.cgRate === null ? 'לא חל' : Tax.formatPct(res.cgRate, 1);
      getEl('res-rsu-cg-tax-ils').textContent = Tax.formatILS(res.capitalGainTaxILS, 0);

      getEl('res-rsu-insurance-ils').textContent = inputs.includeBituachLeumi ? Tax.formatILS(res.insuranceILS, 0) : 'לא נכלל';

      var lossNote = getEl('rsu-loss-warning');
      if (res.isLossSale) {
        lossNote.hidden = false;
        lossNote.textContent = 'ירידת ערך ממועד ההענקה: המס הפירותי משולם רק על שווי המכירה בפועל (הנמוך מבין שער ההענקה לשער המכירה), ואין מס רווח הון.';
      } else {
        lossNote.hidden = true;
      }
      if (shareCtrl) shareCtrl.syncUrl(true);
    }

    Tax.applyQueryParams(
      FIELD_SPECS,
      root.location ? root.location.search : '',
      root.location ? root.location.hash : ''
    );
    shareCtrl = Tax.setupCalculatorShare({
      calcName: 'rsu',
      form: form,
      fieldSpecs: FIELD_SPECS,
      defaults: defaults,
      onReset: render
    });
    render();

    form.addEventListener('input', render);
    form.addEventListener('change', render);

    Tax.loadConstants().then(function (c) {
      activeConstants = c;
      render();
    });
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initRSUPage);
    } else {
      initRSUPage();
    }
  }

  var api = { calculateRSU: calculateRSU };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.Payslip101RSU = api;
})(typeof window !== 'undefined' ? window : globalThis);
