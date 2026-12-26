/* אנליטיקת אתר אנונימית לדשבורד ה-CRM. רק אחרי אישור עוגיות.
   שולח: צפיית עמוד, פעימת זמן-אמת, יציאה עם זמן שהייה, קליקים חשובים.
   לא שולח IP/שם/טלפון/מייל. מכבד מצב מנהל/בדיקות חתום (admin-guard.js).
   GTM (GTM-TPRDCRV3) ו-Meta Pixel נטענים רק אחרי הסכמת עוגיות, ולא
   במצב מנהל. אירועי Lead/Contact של ה-Pixel נושאים את אותו event_id
   שנשלח ל-CRM ומועבר ל-Meta CAPI, כדי ש-Meta תבצע דדופליקציה. */
(function () {
  var guard = window.__osherAdminMode;
  if (guard && guard.pending) { guard.ready.then(function (active) { if (!active) init(); }); return; }
  if ((guard && guard.active) || (function(){ try { return localStorage.getItem('osher_admin_mode') === '1'; } catch(e){ return false; } })()) return;
  init();
  function init() {
  var ENDPOINT = 'https://crm-osher.pages.dev/api/analytics/collect';
  function consent() {
    try { return localStorage.getItem('osher-cookie-consent') === 'accepted'; }
    catch (e) { return false; }
  }
  function uid() {
    try { return crypto.randomUUID().replace(/-/g, ''); }
    catch (e) { return 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 14); }
  }
  var visitorId, isNew = false, sessionId;
  try {
    visitorId = localStorage.getItem('osher_visitor_id');
    if (!visitorId) { visitorId = uid(); isNew = true; localStorage.setItem('osher_visitor_id', visitorId); }
  } catch (e) { visitorId = uid(); }
  try {
    sessionId = sessionStorage.getItem('osher_session_id');
    if (!sessionId) { sessionId = uid(); sessionStorage.setItem('osher_session_id', sessionId); }
  } catch (e) { sessionId = uid(); }
  var q = new URLSearchParams(location.search);
  var refHost = '';
  try { if (document.referrer) refHost = new URL(document.referrer).hostname.toLowerCase(); } catch (e) {}
  var base = {
    visitorId: visitorId, sessionId: sessionId, isNewVisitor: isNew,
    pagePath: location.pathname, pageTitle: document.title,
    referrerHost: refHost, utmSource: q.get('utm_source') || '',
    utmMedium: q.get('utm_medium') || '', utmCampaign: q.get('utm_campaign') || '',
    utmTerm: q.get('utm_term') || '', gclid: q.has('gclid'), fbclid: q.has('fbclid')
  };
  var tagsLoaded = false;
  function loadTags() {
    if (tagsLoaded || !consent()) return;
    tagsLoaded = true;
    // Google Tag Manager (container has no tags yet; GA4 stays direct via
    // admin-guard.js, so nothing is double-counted).
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    var g = document.createElement('script');
    g.async = true;
    g.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-TPRDCRV3';
    document.head.appendChild(g);
    // Meta Pixel
    if (!window.fbq) {
      var n = window.fbq = function () {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      };
      if (!window._fbq) window._fbq = n;
      n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
      var f = document.createElement('script');
      f.async = true;
      f.src = 'https://connect.facebook.net/en_US/fbevents.js';
      document.head.appendChild(f);
    }
    window.fbq('init', '1653249899303922');
    window.fbq('track', 'PageView');
  }
  function send(type, extra) {
    if (!consent()) return;
    var eventId = uid();
    var body = JSON.stringify(Object.assign({}, base, { type: type, eventId: eventId }, extra || {}));
    // Mirror Lead/Contact to the Pixel with the SAME event_id the CRM
    // forwards to Meta CAPI, so Meta deduplicates browser + server events.
    try {
      var target = (extra && extra.target) || '';
      if (window.fbq && type === 'form_submit')
        window.fbq('track', 'Lead', { target: target || 'form' }, { eventID: eventId });
      else if (window.fbq && type === 'click' &&
               ['whatsapp', 'messenger', 'phone', 'email', 'contact'].indexOf(target) > -1)
        window.fbq('track', 'Contact', { target: target }, { eventID: eventId });
    } catch (e) {}
    try {
      if (navigator.sendBeacon && navigator.sendBeacon(ENDPOINT, new Blob([body], { type: 'text/plain' }))) return;
    } catch (e) {}
    try { fetch(ENDPOINT, { method: 'POST', body: body, keepalive: true,
      headers: { 'Content-Type': 'text/plain' } }).catch(function () {}); } catch (e) {}
  }
  var started = Date.now(), visibleSince = document.visibilityState === 'visible' ? Date.now() : null, visibleMs = 0, exited = false;
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') visibleSince = Date.now();
    else if (visibleSince !== null) { visibleMs += Date.now() - visibleSince; visibleSince = null; }
  });
  function pageview() { send('pageview'); }
  if (consent()) { loadTags(); pageview(); }
  var accept = document.getElementById('cookie-accept');
  if (accept) accept.addEventListener('click', function () {
    setTimeout(function () { loadTags(); pageview(); }, 60);
  });
  setInterval(function () {
    if (document.visibilityState === 'visible') send('heartbeat');
  }, 30000);
  window.addEventListener('pagehide', function () {
    if (exited) return; exited = true;
    var ms = visibleMs + (visibleSince !== null ? Date.now() - visibleSince : 0);
    send('page_exit', { durationSec: Math.round(ms / 1000) });
  });
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a');
    if (!a) return;
    var h = (a.href || '').toLowerCase(), target = null;
    if (h.indexOf('wa.me') > -1 || h.indexOf('whatsapp') > -1) target = 'whatsapp';
    else if (h.indexOf('m.me') > -1 || h.indexOf('messenger') > -1) target = 'messenger';
    else if (h.indexOf('tel:') === 0) target = 'phone';
    else if (h.indexOf('mailto:') === 0) target = 'email';
    else if (/livuy-ishi|etgar|#test/.test(h)) target = 'contact';
    if (target) send('click', { target: target });
  }, true);
  document.addEventListener('submit', function () {
    send('form_submit', { target: 'lead_form' });
  }, true);
  // משפך טופס: פתיחה (הטופס נראה/נלחץ) והתחלת מילוי (קלט ראשון), פעם אחת לעמוד
  var formOpened = {}, formStarted = {};
  function formKey(f) { return f.id || f.className || 'form'; }
  document.addEventListener('focusin', function (e) {
    var f = e.target.closest && e.target.closest('form'); if (!f) return;
    var k = formKey(f);
    if (!formOpened[k]) { formOpened[k] = 1; send('form_open', { target: k }); }
  }, true);
  document.addEventListener('input', function (e) {
    var f = e.target.closest && e.target.closest('form'); if (!f) return;
    var k = formKey(f);
    if (!formOpened[k]) { formOpened[k] = 1; send('form_open', { target: k }); }
    if (!formStarted[k]) { formStarted[k] = 1; send('form_start', { target: k }); }
  }, true);
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { var k = formKey(en.target);
          if (!formOpened[k]) { formOpened[k] = 1; send('form_open', { target: k }); }
          io.unobserve(en.target); }
      });
    }, { threshold: 0.4 });
    document.querySelectorAll('form').forEach(function (f) { io.observe(f); });
  }
  }
})();
