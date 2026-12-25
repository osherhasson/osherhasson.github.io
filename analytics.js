/* אנליטיקת אתר אנונימית לדשבורד ה-CRM. רק אחרי אישור עוגיות.
   שולח: צפיית עמוד, פעימת זמן-אמת, יציאה עם זמן שהייה, קליקים חשובים.
   לא שולח IP/שם/טלפון/מייל. מכבד את דגל ההחרגה osher_no_count. */
(function () {
  try { if (localStorage.getItem('osher_no_count') === '1') return; } catch (e) {}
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
  function send(type, extra) {
    if (!consent()) return;
    var body = JSON.stringify(Object.assign({}, base, { type: type, eventId: uid() }, extra || {}));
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
  if (consent()) pageview();
  var accept = document.getElementById('cookie-accept');
  if (accept) accept.addEventListener('click', function () { setTimeout(pageview, 60); });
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
})();
