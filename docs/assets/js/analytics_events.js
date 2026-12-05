(function (root) {
  'use strict';

  function getSanitizedPageLocation() {
    if (!root.location) return undefined;
    var pathname = root.location.pathname || '';
    var origin = root.location.origin;
    if (pathname.indexOf('/calculators/') === 0 && origin && origin !== 'null') {
      return origin + pathname;
    }
    return undefined;
  }

  function track(eventName, params) {
    if (typeof root.gtag === 'function') {
      var payload = {};
      if (params) {
        var keys = Object.keys(params);
        for (var i = 0; i < keys.length; i++) {
          payload[keys[i]] = params[keys[i]];
        }
      }
      var cleanLocation = getSanitizedPageLocation();
      if (cleanLocation && !payload.page_location) {
        payload.page_location = cleanLocation;
      }
      root.gtag('event', eventName, payload);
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
          target_calculator: href.split(/[?#]/)[0],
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

  root.Payslip101Analytics = {
    track: track,
    getSanitizedPageLocation: getSanitizedPageLocation
  };
})(typeof window !== 'undefined' ? window : globalThis);
