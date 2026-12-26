/* Admin/test exclusion guard. Loaded before GA4 on every public page.
   Active only after a signed, short-lived link minted by the authenticated
   CRM is validated by the CRM server. No public ?no-count toggle exists.
   When active: GA4 is never loaded, gtag is a no-op, and analytics.js /
   time-tracking.js / counters / form sends check window.__osherAdminMode. */
(function () {
  var KEY = 'osher_admin_mode';
  var GA_ID = 'G-J89CRXDE10';
  var VALIDATE = 'https://crm-osher.pages.dev/api/admin-mode/validate';
  var active = false;
  try { active = localStorage.getItem(KEY) === '1'; } catch (e) {}

  var q = new URLSearchParams(location.search);
  var token = q.get('admin-mode') || '';
  // Legacy public toggles are ignored and stripped: regular visitors cannot
  // exclude themselves from measurement.
  var hadLegacy = q.has('no-count') || q.has('nocount');
  if (token || hadLegacy) {
    q.delete('admin-mode'); q.delete('no-count'); q.delete('nocount');
    var qs = q.toString();
    try { history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash); } catch (e) {}
  }

  window.dataLayer = window.dataLayer || [];
  var gaLoaded = false;
  function loadGa() {
    if (gaLoaded || active) return;
    gaLoaded = true;
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA_ID);
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(s);
  }
  // Until GA is allowed, every gtag call (clicks, forms, time) is dropped.
  window.gtag = function () {};

  function badge() {
    if (!active || !document.body || document.getElementById('osher-admin-badge')) return;
    var el = document.createElement('div');
    el.id = 'osher-admin-badge';
    el.setAttribute('role', 'status');
    el.style.cssText = 'position:fixed;z-index:9999;bottom:calc(14px + env(safe-area-inset-bottom,0px));' +
      'inset-inline-start:14px;display:flex;align-items:center;gap:10px;background:#111110;color:#f4f3ef;' +
      'border:1px solid #c9a876;border-radius:999px;padding:9px 14px;font:600 13px Heebo,system-ui,sans-serif;' +
      'box-shadow:0 10px 30px rgba(0,0,0,.25)';
    var label = document.createElement('span');
    label.textContent = 'מצב מנהל/בדיקות פעיל · לא נספר';
    var off = document.createElement('button');
    off.type = 'button';
    off.textContent = 'כיבוי';
    off.style.cssText = 'font:inherit;color:#111110;background:#c9a876;border:0;border-radius:999px;padding:4px 12px;cursor:pointer';
    off.addEventListener('click', function () {
      try { localStorage.removeItem(KEY); } catch (e) {}
      location.reload();
    });
    el.appendChild(label); el.appendChild(off);
    document.body.appendChild(el);
  }
  function showBadge() {
    if (document.body) badge();
    else document.addEventListener('DOMContentLoaded', badge);
  }

  var resolveReady;
  var ready = new Promise(function (r) { resolveReady = r; });
  var state = {
    active: active,
    pending: !!token,
    ready: ready
  };
  window.__osherAdminMode = state;
  window.osherAdminModeActive = function () { return state.active; };

  if (!token) {
    state.pending = false;
    if (active) showBadge(); else loadGa();
    resolveReady(active);
    return;
  }

  // Signed-link landing: hold GA4/internal measurement until the server
  // decides. A forged/expired token then loads GA4 normally for this page.
  fetch(VALIDATE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: token })
  }).then(function (r) { return r.json().catch(function () { return null; }); })
    .then(function (body) {
      if (body && body.ok && body.action === 'on') {
        active = true;
        try { localStorage.setItem(KEY, '1'); } catch (e) {}
      } else if (body && body.ok && body.action === 'off') {
        active = false;
        try { localStorage.removeItem(KEY); } catch (e) {}
      }
      state.active = active;
      state.pending = false;
      if (active) showBadge(); else loadGa();
      resolveReady(active);
    })
    .catch(function () {
      // Network failure: keep a previously active exclusion; otherwise
      // measure normally rather than letting a bad link suppress a visit.
      state.active = active;
      state.pending = false;
      if (active) showBadge(); else loadGa();
      resolveReady(active);
    });
})();
