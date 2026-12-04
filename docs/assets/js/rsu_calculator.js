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

    // Base ordinary income tax rate (before surtax override)
    var baseItRate = rates.incomeTaxRate;
    if (rates.inSurtax && baseItRate >= 0.50) {
      baseItRate = 0.47;
    }

    var applySurtax3 = false;
    var applyCgExtra2 = false;
    if (surtaxMode === 'auto') {
      applySurtax3 = rates.inSurtax;
    } else if (surtaxMode === '3pct') {
      applySurtax3 = true;
    } else if (surtaxMode === '5pct_cg') {
      applySurtax3 = true;
      applyCgExtra2 = true;
    }

    var ordinaryItRate = baseItRate + (applySurtax3 ? c.surtax_rate : 0);
    var blRate = includeBL ? rates.blCombinedRate : 0;
    var ordinaryRate = Math.min(0.85, ordinaryItRate + blRate);
    var cgRate = c.capital_gains_rate + (applySurtax3 ? c.surtax_rate : 0) + (applyCgExtra2 ? c.surtax_capital_extra_rate : 0);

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

    var ordinaryTaxUSD = ordinaryBaseUSD * ordinaryRate;
    var capitalGainTaxUSD = capitalGainBaseUSD * cgRate;
    var totalTaxUSD = ordinaryTaxUSD + capitalGainTaxUSD;
    var netProceedsUSD = grossSaleUSD - totalTaxUSD;
    var effectiveTaxRate = grossSaleUSD > 0 ? totalTaxUSD / grossSaleUSD : 0;

    return {
      rates: rates,
      ordinaryRate: ordinaryRate,
      cgRate: cgRate,
      grossSaleUSD: grossSaleUSD,
      grossSaleILS: grossSaleUSD * usdIls,
      ordinaryBaseUSD: ordinaryBaseUSD,
      ordinaryBaseILS: ordinaryBaseUSD * usdIls,
      capitalGainBaseUSD: capitalGainBaseUSD,
      capitalGainBaseILS: capitalGainBaseUSD * usdIls,
      ordinaryTaxUSD: ordinaryTaxUSD,
      ordinaryTaxILS: ordinaryTaxUSD * usdIls,
      capitalGainTaxUSD: capitalGainTaxUSD,
      capitalGainTaxILS: capitalGainTaxUSD * usdIls,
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
      var res = calculateRSU(readInputs(), activeConstants);
      getEl('res-rsu-net-ils').textContent = Tax.formatILS(res.netProceedsILS, 0);
      getEl('res-rsu-net-usd').textContent = Tax.formatUSD(res.netProceedsUSD, 2);
      getEl('res-rsu-gross-ils').textContent = Tax.formatILS(res.grossSaleILS, 0);
      getEl('res-rsu-gross-usd').textContent = Tax.formatUSD(res.grossSaleUSD, 2);
      getEl('res-rsu-total-tax-ils').textContent = Tax.formatILS(res.totalTaxILS, 0);
      getEl('res-rsu-total-tax-usd').textContent = Tax.formatUSD(res.totalTaxUSD, 2);
      getEl('res-rsu-effective-rate').textContent = Tax.formatPct(res.effectiveTaxRate, 1);
      getEl('res-rsu-ordinary-base-ils').textContent = Tax.formatILS(res.ordinaryBaseILS, 0);
      getEl('res-rsu-ordinary-rate').textContent = Tax.formatPct(res.ordinaryRate, 2);
      getEl('res-rsu-ordinary-tax-ils').textContent = Tax.formatILS(res.ordinaryTaxILS, 0);
      getEl('res-rsu-cg-base-ils').textContent = Tax.formatILS(res.capitalGainBaseILS, 0);
      getEl('res-rsu-cg-rate').textContent = Tax.formatPct(res.cgRate, 1);
      getEl('res-rsu-cg-tax-ils').textContent = Tax.formatILS(res.capitalGainTaxILS, 0);

      var blNote = getEl('rsu-bl-note');
      if (res.rates.aboveBlCeiling) {
        blNote.textContent = 'מעל תקרת ביטוח לאומי (' + Tax.formatILS(activeConstants.bituach_leumi_brackets[1].max) + ') – 0% ביטוח לאומי/בריאות';
      } else {
        blNote.textContent = 'מדרגת מס שולית: ' + Tax.formatPct(res.rates.incomeTaxRate, 0) + ' + ביטוח לאומי ובריאות: ' + Tax.formatPct(res.rates.blCombinedRate, 2);
      }

      var lossNote = getEl('rsu-loss-warning');
      if (res.isLossSale) {
        lossNote.hidden = false;
        lossNote.textContent = 'ירידת ערך ממועד ההענקה: המס הפירותי משולם רק על שווי המכירה בפועל (הנמוך מבין שער ההענקה לשער המכירה), ואין מס רווח הון.';
      } else {
        lossNote.hidden = true;
      }
    }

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
