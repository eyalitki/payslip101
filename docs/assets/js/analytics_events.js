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

  function findAnchor(target) {
    while (target && String(target.tagName || '').toUpperCase() !== 'A') {
      target = target.parentElement || target.parentNode;
    }
    return target || null;
  }

  function parseHref(href) {
    if (!href || typeof URL !== 'function') return null;
    var base = (root.location && root.location.origin && root.location.origin !== 'null')
      ? root.location.origin
      : 'https://www.payslip101.info';
    try {
      return new URL(href, base);
    } catch (err) {
      return null;
    }
  }

  function handleLinkActivation(event) {
    if (!event) return;
    var target = findAnchor(event.target);
    if (!target) return;
    var href = target.getAttribute('href') || '';
    if (!href) return;
    var currentPath = root.location ? (root.location.pathname || '') : '';

    if (href.indexOf('/calculators/') === 0 && currentPath.indexOf('/calculators/') !== 0) {
      track('calculator_cta_click', {
        target_calculator: href.split(/[?#]/)[0],
        from_path: currentPath
      });
      return;
    }

    var url = parseHref(href);
    if (!url || (url.protocol !== 'http:' && url.protocol !== 'https:')) return;

    var host = url.hostname.toLowerCase();
    var pathname = url.pathname || '';
    var lowerPath = pathname.toLowerCase();

    if (host === 'docs.google.com' && lowerPath.indexOf('/spreadsheets/') === 0) {
      track('sheets_copy_click', {
        link_type: 'copy',
        page_path: currentPath,
        transport_type: 'beacon'
      });
      return;
    }

    if (host === 'drive.google.com' && lowerPath.indexOf('/drive/folders/') === 0) {
      track('sheets_folder_click', {
        link_type: 'folder',
        page_path: currentPath,
        transport_type: 'beacon'
      });
      return;
    }

    if (host === 'linkedin.com' || host.slice(-13) === '.linkedin.com') {
      track('linkedin_click', {
        page_path: currentPath,
        transport_type: 'beacon'
      });
      return;
    }

    if ((host === 'github.com' || host === 'www.github.com') &&
        (lowerPath === '/eyalitki' || lowerPath.indexOf('/eyalitki/') === 0)) {
      var githubType = 'other';
      if (/^\/eyalitki\/?$/i.test(pathname)) {
        githubType = 'profile';
      } else if (/^\/eyalitki\/payslip101\/?$/i.test(pathname)) {
        githubType = 'repo';
      } else if (/^\/eyalitki\/payslip101\/blob\//i.test(pathname)) {
        githubType = 'source_file';
      }
      track('github_click', {
        link_type: githubType,
        page_path: currentPath,
        transport_type: 'beacon'
      });
      return;
    }

    if ((host === 't.me' || host === 'www.t.me' || host === 'telegram.me' || host === 'www.telegram.me') &&
        (lowerPath === '/payslip101' || lowerPath.indexOf('/payslip101/') === 0)) {
      var telegramType = /^\/payslip101\/\d+(\/.*)?$/i.test(pathname) ? 'message' : 'group';
      track('telegram_click', {
        link_type: telegramType,
        page_path: currentPath,
        transport_type: 'beacon'
      });
    }
  }

  function initDelegatedClicks() {
    if (typeof document === 'undefined' || !document.addEventListener) return;
    document.addEventListener('click', handleLinkActivation);
    document.addEventListener('auxclick', function (event) {
      if (event && event.button === 1) {
        handleLinkActivation(event);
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
