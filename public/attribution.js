(function (root) {
  'use strict';

  var COOKIE_NAME = 'pw_attr';
  var CONSENT_COOKIE = 'pw_consent';
  var VERSION = 1;
  var MAX_AGE_SECONDS = 7776000; // 90 days
  var MAX_FIELD_LENGTH = 200;
  var MAX_NOTE_LENGTH = 255;
  var UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];

  function getDoc() {
    return root.document || (typeof document !== 'undefined' ? document : null);
  }

  function getLocation() {
    return root.location || (typeof location !== 'undefined' ? location : null);
  }

  function sanitize(value, maxLen) {
    if (typeof value !== 'string') return undefined;
    var limit = typeof maxLen === 'number' ? maxLen : MAX_FIELD_LENGTH;
    var cleaned = value.replace(/[\u0000-\u001F\u007F]/g, '').trim();
    if (!cleaned) return undefined;
    return cleaned.slice(0, limit);
  }

  function isPathwisseHost(hostname) {
    if (typeof hostname !== 'string') return false;
    var h = hostname.toLowerCase();
    return h === 'pathwisse.com' || h.endsWith('.pathwisse.com');
  }

  function parseCookieMap(cookieString) {
    var map = Object.create(null);
    if (typeof cookieString !== 'string' || !cookieString) return map;
    var parts = cookieString.split(';');
    for (var i = 0; i < parts.length; i++) {
      var part = parts[i].trim();
      if (!part) continue;
      var eq = part.indexOf('=');
      if (eq <= 0) continue;
      var name = part.slice(0, eq).trim();
      var val = part.slice(eq + 1).trim();
      map[name] = val;
    }
    return map;
  }

  function hasConsent() {
    if (root.PATHWISSE_ANALYTICS_CONSENT === false) return false;
    var doc = getDoc();
    if (!doc || typeof doc.cookie !== 'string') return true;
    var cookies = parseCookieMap(doc.cookie);
    if (cookies[CONSENT_COOKIE] === 'declined') return false;
    return true;
  }

  function sanitizeTouch(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var touch = {};
    for (var i = 0; i < UTM_KEYS.length; i++) {
      var k = UTM_KEYS[i];
      var v = sanitize(raw[k]);
      if (v) touch[k] = v;
    }
    var ref = sanitize(raw.referrer);
    if (ref) touch.referrer = ref;
    var lp = sanitize(raw.landing_page);
    if (lp) touch.landing_page = lp;
    var ts = sanitize(raw.ts);
    if (ts) touch.ts = ts;
    return touch;
  }

  function cloneTouch(touch) {
    return sanitizeTouch(touch) || {};
  }

  function get() {
    var doc = getDoc();
    if (!doc || typeof doc.cookie !== 'string') return null;
    var cookies = parseCookieMap(doc.cookie);
    var raw = cookies[COOKIE_NAME];
    if (!raw) return null;
    try {
      var parsed = JSON.parse(decodeURIComponent(raw));
      if (!parsed || typeof parsed !== 'object' || parsed.v !== VERSION) return null;
      var first = sanitizeTouch(parsed.first);
      var last = sanitizeTouch(parsed.last);
      if (!first && !last) return null;
      return {
        v: VERSION,
        first: first || cloneTouch(last),
        last: last || cloneTouch(first),
      };
    } catch (_) {
      return null;
    }
  }

  function buildCookieAttributes(loc, maxAge) {
    var attrs = ['Path=/', 'Max-Age=' + String(maxAge), 'SameSite=Lax'];
    if (loc && typeof loc.hostname === 'string' && isPathwisseHost(loc.hostname)) {
      attrs.push('Domain=.pathwisse.com');
    }
    if (loc && loc.protocol === 'https:') {
      attrs.push('Secure');
    }
    return attrs;
  }

  function writeCookie(payload) {
    if (!hasConsent()) return false;
    var doc = getDoc();
    if (!doc) return false;
    var loc = getLocation();
    var encoded = encodeURIComponent(JSON.stringify(payload));
    var attrs = buildCookieAttributes(loc, MAX_AGE_SECONDS);
    doc.cookie = COOKIE_NAME + '=' + encoded + '; ' + attrs.join('; ');
    return true;
  }

  function clear() {
    var doc = getDoc();
    if (!doc) return;
    var loc = getLocation();
    var attrs = buildCookieAttributes(loc, 0);
    doc.cookie = COOKIE_NAME + '=; ' + attrs.join('; ');
  }

  function extractExternalReferrer(rawReferrer, loc) {
    if (typeof rawReferrer !== 'string' || !rawReferrer) return undefined;
    try {
      var refUrl = new URL(rawReferrer);
      if (refUrl.protocol !== 'http:' && refUrl.protocol !== 'https:') return undefined;
      var refHost = (refUrl.hostname || '').toLowerCase();
      var curHost = loc && typeof loc.hostname === 'string' ? loc.hostname.toLowerCase() : '';
      if (curHost && refHost === curHost) return undefined;
      if (isPathwisseHost(refHost) && isPathwisseHost(curHost)) return undefined;
      return sanitize(refUrl.origin + refUrl.pathname);
    } catch (_) {
      return undefined;
    }
  }

  function captureCurrentTouch() {
    var loc = getLocation();
    var doc = getDoc();
    var touch = {};
    var hasUtm = false;

    if (loc && typeof loc.search === 'string' && loc.search) {
      try {
        var sp = new URLSearchParams(loc.search);
        sp.forEach(function (val, key) {
          if (key.indexOf('utm_') === 0 && sanitize(val)) {
            hasUtm = true;
          }
        });
        for (var i = 0; i < UTM_KEYS.length; i++) {
          var k = UTM_KEYS[i];
          var cleaned = sanitize(sp.get(k));
          if (cleaned) touch[k] = cleaned;
        }
      } catch (_) {
        // Ignore malformed search query
      }
    }

    var extRef = extractExternalReferrer(doc && doc.referrer, loc);
    if (extRef) touch.referrer = extRef;

    var pathname = (loc && typeof loc.pathname === 'string' && loc.pathname) || '/';
    var search = (loc && typeof loc.search === 'string' && loc.search) || '';
    var landingPage = sanitize(pathname + search);
    if (landingPage) touch.landing_page = landingPage;

    touch.ts = new Date().toISOString();

    return {
      touch: touch,
      hasSignal: hasUtm || Boolean(extRef),
    };
  }

  function init() {
    if (!hasConsent()) return;
    var existing = get();
    var captured = captureCurrentTouch();

    if (!existing || !existing.first) {
      var initialPayload = {
        v: VERSION,
        first: captured.touch,
        last: cloneTouch(captured.touch),
      };
      writeCookie(initialPayload);
      return;
    }

    if (captured.hasSignal) {
      var updatedPayload = {
        v: VERSION,
        first: existing.first,
        last: captured.touch,
      };
      writeCookie(updatedPayload);
    }
  }

  function toQueryParams(attr) {
    var data = attr || get();
    var params = {};
    if (!data) return params;
    var source = data.last || data.first;
    if (!source) return params;
    for (var i = 0; i < UTM_KEYS.length; i++) {
      var k = UTM_KEYS[i];
      if (typeof source[k] === 'string' && source[k]) {
        params[k] = source[k];
      }
    }
    return params;
  }

  function appendToUrl(href) {
    if (typeof href !== 'string' || !href) return href;
    if (href.charAt(0) === '#') return href;
    var params = toQueryParams();
    var keys = Object.keys(params);
    if (!keys.length) return href;

    var loc = getLocation();
    var baseOrigin =
      loc && typeof loc.origin === 'string' && loc.origin !== 'null'
        ? loc.origin
        : 'https://pathwisse.com';

    try {
      var isRootRelative = href.charAt(0) === '/' && href.charAt(1) !== '/';
      var isProtoRelative = href.indexOf('//') === 0;
      var hasScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(href);
      var parsed = new URL(href, baseOrigin);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return href;

      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        if (!parsed.searchParams.has(k)) {
          parsed.searchParams.set(k, params[k]);
        }
      }

      if (isRootRelative || (!hasScheme && !isProtoRelative)) {
        return parsed.pathname + parsed.search + parsed.hash;
      }
      if (isProtoRelative) {
        return '//' + parsed.host + parsed.pathname + parsed.search + parsed.hash;
      }
      return parsed.toString();
    } catch (_) {
      return href;
    }
  }

  function toNotes(attr) {
    var data = attr || get();
    var notes = {};
    if (!data) return notes;
    var last = data.last || data.first || {};
    var first = data.first || {};

    for (var i = 0; i < UTM_KEYS.length; i++) {
      var k = UTM_KEYS[i];
      var lv = sanitize(last[k], MAX_NOTE_LENGTH);
      if (lv) notes[k] = lv;
      var fv = sanitize(first[k], MAX_NOTE_LENGTH);
      if (fv) notes['ft_' + k] = fv;
    }

    var ref = sanitize(last.referrer || first.referrer, MAX_NOTE_LENGTH);
    if (ref) notes.referrer = ref;

    var lp = sanitize(first.landing_page || last.landing_page, MAX_NOTE_LENGTH);
    if (lp) notes.landing_page = lp;

    return notes;
  }

  function shouldDecorateUrl(rawHref, loc) {
    if (typeof rawHref !== 'string' || !rawHref || rawHref.charAt(0) === '#') return false;
    try {
      var base = (loc && typeof loc.href === 'string' && loc.href) || 'https://pathwisse.com/';
      var parsed = new URL(rawHref, base);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
      var host = (parsed.hostname || '').toLowerCase();
      if (host === 'app.pathwisse.com' || host === 'billing.pathwisse.com') return true;
      var path = parsed.pathname || '';
      return (
        path.indexOf('/auth/') === 0 ||
        path === '/checkout' ||
        path.indexOf('/checkout/') === 0 ||
        path === '/account' ||
        path.indexOf('/account/') === 0
      );
    } catch (_) {
      return false;
    }
  }

  function attachLinkDecorator() {
    var doc = getDoc();
    if (!doc || typeof doc.addEventListener !== 'function') return;
    doc.addEventListener(
      'click',
      function (event) {
        var target = event && event.target;
        var anchor = target && typeof target.closest === 'function' ? target.closest('a[href]') : null;
        if (!anchor) return;
        var rawHref = anchor.getAttribute('href');
        if (!shouldDecorateUrl(rawHref, getLocation())) return;
        var nextHref = appendToUrl(rawHref);
        if (nextHref && nextHref !== rawHref) {
          anchor.setAttribute('href', nextHref);
        }
      },
      true,
    );
  }

  init();
  attachLinkDecorator();

  root.PathwisseAttribution = {
    cookieName: COOKIE_NAME,
    version: VERSION,
    get: get,
    toQueryParams: toQueryParams,
    appendToUrl: appendToUrl,
    toNotes: toNotes,
    clear: clear,
  };
})(typeof window !== 'undefined' ? window : globalThis);
