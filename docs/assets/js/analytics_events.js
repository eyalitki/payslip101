(function (root) {
  'use strict';

  function track(eventName, params) {
    if (typeof root.gtag === 'function') {
      root.gtag('event', eventName, params || {});
    }
  }

  function initDelegatedClicks() {
    if (typeof document === 'undefined' || !document.addEventListener) return;
    document.addEventListener('click', function (event) {
      var target = event.target;
      while (target && target.tagName !== 'A') {
        target = target.parentElement;
      }
      if (!target) return;
      var href = target.getAttribute('href') || '';
      var currentPath = root.location ? root.location.pathname : '';

      if (href.indexOf('docs.google.com/spreadsheets/') !== -1 || href.indexOf('drive.google.com/drive/folders/') !== -1) {
        track('sheets_copy_click', {
          link_type: href.indexOf('docs.google.com/spreadsheets/') !== -1 ? 'copy' : 'folder',
          page_path: currentPath
        });
        return;
      }

      if (href.indexOf('/calculators/') === 0 && currentPath.indexOf('/calculators/') !== 0) {
        track('calculator_cta_click', {
          target_calculator: href.split('?')[0],
          from_path: currentPath
        });
      }
    });
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initDelegatedClicks);
    } else {
      initDelegatedClicks();
    }
  }

  root.Payslip101Analytics = { track: track };
})(typeof window !== 'undefined' ? window : globalThis);
