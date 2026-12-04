(function (root) {
  'use strict';

  var Tax = root.Payslip101Tax || (typeof require === 'function' ? require('./tax_calc.js') : null);

  function calculateESPP(inputs, constants) {
    var c = constants || Tax.FALLBACK_CONSTANTS;
    var grossMonthly = Math.max(0, Number(inputs.grossMonthly) || 0);
    var contribPct = Math.max(0, Math.min(100, Number(inputs.contribPct) || 0));
    var periodMonths = Math.max(1, Number(inputs.periodMonths) || 6);
    var discountPct = Math.max(0, Math.min(99, Number(inputs.discountPct) || 0));
    var hasLookback = Boolean(inputs.hasLookback);
    var startPrice = Math.max(0.01, Number(inputs.startPrice) || 0);
    var purchasePrice = Math.max(0.01, Number(inputs.purchasePrice) || 0);
    var salePrice = Math.max(0, Number(inputs.salePrice) || 0);
    var usdIls = Math.max(0.1, Number(inputs.usdIls) || 3.25);
    var track = inputs.track || 'no_trustee';
    var surtaxMode = inputs.surtaxMode || 'auto';
    var includeBL = inputs.includeBituachLeumi !== false;

    var rates = Tax.getMarginalRates(grossMonthly, c, true);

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

    var monthlyContribILS = grossMonthly * (contribPct / 100);
    var totalContribILS = monthlyContribILS * periodMonths;
    var totalContribUSD = totalContribILS / usdIls;

    // IRS Section 423 annual FMV cap: $25,000 * (1 - discount) per calendar year (prorated by period)
    var irsMaxAnnualContribUSD = 25000 * (1 - discountPct / 100);
    var annualContribUSD = totalContribUSD * (12 / periodMonths);
    var exceedsIrsCap = annualContribUSD > irsMaxAnnualContribUSD + 0.01;

    var basePriceUSD = hasLookback ? Math.min(startPrice, purchasePrice) : purchasePrice;
    var effectivePurchasePriceUSD = basePriceUSD * (1 - discountPct / 100);
    var shares = effectivePurchasePriceUSD > 0 ? Math.floor(totalContribUSD / effectivePurchasePriceUSD) : 0;
    var actualCostUSD = shares * effectivePurchasePriceUSD;
    var actualCostILS = actualCostUSD * usdIls;
    var leftoverUSD = Math.max(0, totalContribUSD - actualCostUSD);
    var leftoverILS = leftoverUSD * usdIls;

    var grossSaleUSD = shares * salePrice;
    var grossGainUSD = grossSaleUSD - actualCostUSD;

    var ordinaryBaseUSD = 0;
    var capitalGainBaseUSD = 0;
    var ordinaryTaxUSD = 0;
    var capitalGainTaxUSD = 0;

    if (track === 'no_trustee') {
      ordinaryBaseUSD = Math.max(0, purchasePrice - effectivePurchasePriceUSD) * shares;
      capitalGainBaseUSD = Math.max(0, salePrice - purchasePrice) * shares;
      ordinaryTaxUSD = ordinaryBaseUSD * ordinaryRate;
      capitalGainTaxUSD = capitalGainBaseUSD * cgRate;
    } else if (track === 'trustee_102_24m') {
      if (salePrice >= purchasePrice) {
        ordinaryBaseUSD = Math.max(0, purchasePrice - effectivePurchasePriceUSD) * shares;
        capitalGainBaseUSD = (salePrice - purchasePrice) * shares;
      } else if (salePrice > effectivePurchasePriceUSD) {
        ordinaryBaseUSD = (salePrice - effectivePurchasePriceUSD) * shares;
        capitalGainBaseUSD = 0;
      }
      ordinaryTaxUSD = ordinaryBaseUSD * ordinaryRate;
      capitalGainTaxUSD = capitalGainBaseUSD * cgRate;
    } else {
      // trustee_102_early (< 24 months)
      ordinaryBaseUSD = Math.max(0, salePrice - effectivePurchasePriceUSD) * shares;
      capitalGainBaseUSD = 0;
      ordinaryTaxUSD = ordinaryBaseUSD * ordinaryRate;
      capitalGainTaxUSD = 0;
    }

    var totalTaxUSD = ordinaryTaxUSD + capitalGainTaxUSD;
    var netProceedsUSD = grossSaleUSD - totalTaxUSD;
    var netProfitUSD = netProceedsUSD - actualCostUSD;
    var netProfitILS = netProfitUSD * usdIls;
    var totalTaxILS = totalTaxUSD * usdIls;
    var roiPct = actualCostUSD > 0 ? netProfitUSD / actualCostUSD : 0;
    var effectiveTaxRateOnGain = grossGainUSD > 0 ? totalTaxUSD / grossGainUSD : 0;

    return {
      rates: rates,
      ordinaryRate: ordinaryRate,
      cgRate: cgRate,
      monthlyContribILS: monthlyContribILS,
      totalContribILS: totalContribILS,
      totalContribUSD: totalContribUSD,
      actualCostUSD: actualCostUSD,
      actualCostILS: actualCostILS,
      leftoverUSD: leftoverUSD,
      leftoverILS: leftoverILS,
      irsMaxAnnualContribUSD: irsMaxAnnualContribUSD,
      annualContribUSD: annualContribUSD,
      exceedsIrsCap: exceedsIrsCap,
      effectivePurchasePriceUSD: effectivePurchasePriceUSD,
      shares: shares,
      grossSaleUSD: grossSaleUSD,
      grossSaleILS: grossSaleUSD * usdIls,
      grossGainUSD: grossGainUSD,
      grossGainILS: grossGainUSD * usdIls,
      ordinaryBaseUSD: ordinaryBaseUSD,
      capitalGainBaseUSD: capitalGainBaseUSD,
      ordinaryTaxUSD: ordinaryTaxUSD,
      ordinaryTaxILS: ordinaryTaxUSD * usdIls,
      capitalGainTaxUSD: capitalGainTaxUSD,
      capitalGainTaxILS: capitalGainTaxUSD * usdIls,
      totalTaxUSD: totalTaxUSD,
      totalTaxILS: totalTaxILS,
      netProceedsUSD: netProceedsUSD,
      netProceedsILS: netProceedsUSD * usdIls,
      netProfitUSD: netProfitUSD,
      netProfitILS: netProfitILS,
      roiPct: roiPct,
      effectiveTaxRateOnGain: effectiveTaxRateOnGain,
      hasPostPurchaseLossOnNoTrustee: track === 'no_trustee' && salePrice < purchasePrice
    };
  }

  function initESPPPage() {
    if (typeof document === 'undefined') return;
    var form = document.getElementById('espp-calc-form');
    if (!form) return;

    var activeConstants = Tax.FALLBACK_CONSTANTS;

    function getEl(id) {
      return document.getElementById(id);
    }

    function readInputs() {
      return {
        grossMonthly: parseFloat(getEl('espp-gross').value),
        contribPct: parseFloat(getEl('espp-contrib-pct').value),
        periodMonths: parseFloat(getEl('espp-period-months').value),
        discountPct: parseFloat(getEl('espp-discount-pct').value),
        hasLookback: getEl('espp-lookback').checked,
        startPrice: parseFloat(getEl('espp-start-price').value),
        purchasePrice: parseFloat(getEl('espp-purchase-price').value),
        salePrice: parseFloat(getEl('espp-sale-price').value),
        usdIls: parseFloat(getEl('espp-usd-ils').value),
        track: getEl('espp-track').value,
        surtaxMode: getEl('espp-surtax').value,
        includeBituachLeumi: getEl('espp-include-bl').checked
      };
    }

    function render() {
      var res = calculateESPP(readInputs(), activeConstants);
      getEl('res-espp-net-profit-ils').textContent = Tax.formatILS(res.netProfitILS, 0);
      getEl('res-espp-net-profit-usd').textContent = Tax.formatUSD(res.netProfitUSD, 2);
      getEl('res-espp-roi').textContent = Tax.formatPct(res.roiPct, 1);
      getEl('res-espp-total-tax-ils').textContent = Tax.formatILS(res.totalTaxILS, 0);
      getEl('res-espp-total-tax-usd').textContent = Tax.formatUSD(res.totalTaxUSD, 2);
      getEl('res-espp-buy-price').textContent = Tax.formatUSD(res.effectivePurchasePriceUSD, 2);
      getEl('res-espp-shares').textContent = Tax.formatNumber(res.shares, 0) + ' מניות שלמות';
      getEl('res-espp-contrib-ils').textContent = Tax.formatILS(res.totalContribILS, 0);
      getEl('res-espp-monthly-cashflow').textContent = Tax.formatILS(res.monthlyContribILS, 0);
      getEl('res-espp-actual-cost-ils').textContent = Tax.formatILS(res.actualCostILS, 0);
      getEl('res-espp-leftover-ils').textContent = Tax.formatILS(res.leftoverILS, 0);
      getEl('res-espp-leftover-usd').textContent = Tax.formatUSD(res.leftoverUSD, 2);
      getEl('res-espp-ordinary-rate').textContent = Tax.formatPct(res.ordinaryRate, 2);
      getEl('res-espp-ordinary-tax-ils').textContent = Tax.formatILS(res.ordinaryTaxILS, 0);
      getEl('res-espp-cg-rate').textContent = Tax.formatPct(res.cgRate, 1);
      getEl('res-espp-cg-tax-ils').textContent = Tax.formatILS(res.capitalGainTaxILS, 0);

      var blNote = getEl('espp-bl-note');
      if (res.rates.aboveBlCeiling) {
        blNote.textContent = 'מעל תקרת ביטוח לאומי (' + Tax.formatILS(activeConstants.bituach_leumi_brackets[1].max) + ') – 0% ביטוח לאומי/בריאות';
      } else {
        blNote.textContent = 'מדרגת מס שולית: ' + Tax.formatPct(res.rates.incomeTaxRate, 0) + ' + ביטוח לאומי ובריאות: ' + Tax.formatPct(res.rates.blCombinedRate, 2);
      }

      var capWarn = getEl('espp-irs-warning');
      if (res.exceedsIrsCap) {
        capWarn.hidden = false;
        capWarn.textContent = 'שימו לב: ההפקדה השנתית המגולמת (' + Tax.formatUSD(res.annualContribUSD, 0) + ') חורגת מתקרת ה-IRS השנתית (' + Tax.formatUSD(res.irsMaxAnnualContribUSD, 0) + ' לשנה). בפועל ההפקדה לרוב מוגבלת לתקרה זו.';
      } else {
        capWarn.hidden = true;
      }

      var lossWarn = getEl('espp-loss-warning');
      if (res.hasPostPurchaseLossOnNoTrustee) {
        lossWarn.hidden = false;
        lossWarn.textContent = 'במסלול ללא נאמן (טופס 927): המס על הטבת הרכישה מנוכה ביום הרכישה. ירידת ערך מאוחרת יותר יוצרת הפסד הון שניתן לקזז רק מול רווחי הון אחרים (באמצעות הגשת דו"ח שנתי).';
      } else {
        lossWarn.hidden = true;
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
      document.addEventListener('DOMContentLoaded', initESPPPage);
    } else {
      initESPPPage();
    }
  }

  var api = { calculateESPP: calculateESPP };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.Payslip101ESPP = api;
})(typeof window !== 'undefined' ? window : globalThis);
