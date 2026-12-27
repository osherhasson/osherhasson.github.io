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

/* לשונית נגישות — כפתור צף ותפריט כלי נגישות, בעיצוב האתר (ברונזה/שמנת).
   עצמאי מהאנליטיקה: רץ תמיד, גם במצב מנהל. ההעדפות נשמרות מקומית. */
(function () {
  if (window.__osherA11y) return; window.__osherA11y = 1;
  var KEY = 'osher_a11y_v1';
  var state = { font: 0, gray: 0, contrast: 0, invert: 0, light: 0, links: 0, readable: 0 };
  try { Object.assign(state, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
  var css = [
    '#osher-a11y{position:fixed;left:0;top:42%;z-index:99998;font-family:Heebo,Arial,sans-serif;direction:rtl}',
    '#osher-a11y-btn{display:flex;align-items:center;justify-content:center;width:48px;height:52px;border:0;cursor:pointer;background:#97784a;color:#fdfdfc;border-radius:0 14px 14px 0;box-shadow:0 6px 20px rgba(20,20,18,.28);transition:background .25s}',
    '#osher-a11y-btn:hover,#osher-a11y-btn:focus-visible{background:#7d6238;outline:3px solid #c9a876;outline-offset:2px}',
    '#osher-a11y-btn svg{width:28px;height:28px;fill:currentColor}',
    '#osher-a11y-panel{position:absolute;left:56px;top:-90px;width:min(272px,82vw);background:#fdfdfc;color:#141412;border:1px solid #e5e3dc;border-radius:18px;box-shadow:0 18px 50px rgba(20,20,18,.25);padding:18px 18px 12px;display:none}',
    '#osher-a11y.open #osher-a11y-panel{display:block}',
    '#osher-a11y-panel h2{font-family:"Frank Ruhl Libre",serif;font-size:1.3rem;font-weight:500;margin:0 0 4px;color:#141412}',
    '#osher-a11y-panel .sub{font-size:.82rem;color:#6b6a63;margin:0 0 12px}',
    '.osher-a11y-item{display:flex;align-items:center;gap:12px;width:100%;padding:11px 10px;margin:0 0 4px;border:0;border-radius:12px;background:transparent;color:#141412;font:inherit;font-size:1rem;text-align:right;cursor:pointer;min-height:48px}',
    '.osher-a11y-item:hover{background:#f4f3ef}',
    '.osher-a11y-item:focus-visible{outline:3px solid #c9a876;outline-offset:1px}',
    '.osher-a11y-item .ic{flex:0 0 26px;text-align:center;color:#97784a;font-size:1.05rem;font-weight:700}',
    '.osher-a11y-item[aria-pressed="true"]{background:#f3efe6;box-shadow:inset 0 0 0 1px #c9a876}',
    '.osher-a11y-item[aria-pressed="true"] .ic{color:#7d6238}',
    '#osher-a11y-panel .foot{border-top:1px solid #e5e3dc;margin-top:8px;padding-top:8px}',
    '#osher-a11y-panel .foot a{color:#7d6238;font-size:.88rem}',
    'html.osher-a11y-gray body>*:not(#osher-a11y){filter:grayscale(1)}',
    'html.osher-a11y-invert body>*:not(#osher-a11y){filter:invert(1) hue-rotate(180deg)}',
    'html.osher-a11y-gray.osher-a11y-invert body>*:not(#osher-a11y){filter:grayscale(1) invert(1)}',
    'html.osher-a11y-contrast body{background:#000!important;color:#fff!important}',
    'html.osher-a11y-contrast body *:not(#osher-a11y):not(#osher-a11y *){background-color:#000!important;color:#fff!important;border-color:#fff!important}',
    'html.osher-a11y-contrast a:not(#osher-a11y a){color:#ffd97a!important}',
    'html.osher-a11y-light body{background:#fff!important}',
    'html.osher-a11y-light body *:not(#osher-a11y):not(#osher-a11y *){background-color:#fff!important;color:#141412!important}',
    'html.osher-a11y-links a:not(#osher-a11y a){text-decoration:underline!important;text-underline-offset:3px;outline:2px solid #97784a;outline-offset:2px}',
    'html.osher-a11y-readable body,html.osher-a11y-readable body *:not(#osher-a11y):not(#osher-a11y *){font-family:Arial,Helvetica,sans-serif!important;letter-spacing:.02em!important;line-height:1.9!important}'
  ].join('\n');
  function apply() {
    var h = document.documentElement;
    h.style.fontSize = state.font ? (100 + state.font * 12.5) + '%' : '';
    h.classList.toggle('osher-a11y-gray', !!state.gray);
    h.classList.toggle('osher-a11y-contrast', !!state.contrast);
    h.classList.toggle('osher-a11y-invert', !!state.invert);
    h.classList.toggle('osher-a11y-light', !!state.light);
    h.classList.toggle('osher-a11y-links', !!state.links);
    h.classList.toggle('osher-a11y-readable', !!state.readable);
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
    document.querySelectorAll('.osher-a11y-item[data-k]').forEach(function (b) {
      b.setAttribute('aria-pressed', state[b.dataset.k] ? 'true' : 'false');
    });
  }
  function build() {
    if (!document.body || document.getElementById('osher-a11y')) return;
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var wrap = document.createElement('div'); wrap.id = 'osher-a11y';
    wrap.innerHTML =
      '<button id="osher-a11y-btn" aria-label="כלי נגישות" aria-expanded="false" aria-controls="osher-a11y-panel">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="13" cy="4" r="2"/><path d="M19 13v-2c-1.54.02-3.09-.75-4.07-1.83l-1.29-1.43c-.17-.19-.38-.34-.61-.45-.01 0-.01-.01-.02-.01H13c-.35-.2-.75-.3-1.19-.26C10.76 7.11 10 8.04 10 9.09V15c0 1.1.9 2 2 2h5v5h2v-5.5c0-1.1-.9-2-2-2h-3v-3.45c1.29 1.07 3.25 1.94 5 1.95zm-6.17 5c-.41 1.16-1.52 2-2.83 2-1.66 0-3-1.34-3-3 0-1.31.84-2.41 2-2.83V12.1c-2.28.46-4 2.47-4 4.9 0 2.76 2.24 5 5 5 2.42 0 4.44-1.72 4.9-4h-2.07z"/></svg></button>' +
      '<div id="osher-a11y-panel" role="dialog" aria-label="כלי נגישות"><h2>כלי נגישות</h2><p class="sub">התאימו את האתר אליכם</p>' +
      '<button class="osher-a11y-item" data-act="fontUp"><span class="ic">A+</span>הגדל טקסט</button>' +
      '<button class="osher-a11y-item" data-act="fontDown"><span class="ic">A−</span>הקטן טקסט</button>' +
      '<button class="osher-a11y-item" data-k="gray" aria-pressed="false"><span class="ic">◐</span>גווני אפור</button>' +
      '<button class="osher-a11y-item" data-k="contrast" aria-pressed="false"><span class="ic">◑</span>ניגודיות גבוהה</button>' +
      '<button class="osher-a11y-item" data-k="invert" aria-pressed="false"><span class="ic">◍</span>ניגודיות הפוכה</button>' +
      '<button class="osher-a11y-item" data-k="light" aria-pressed="false"><span class="ic">☀</span>רקע בהיר</button>' +
      '<button class="osher-a11y-item" data-k="links" aria-pressed="false"><span class="ic">🔗</span>הדגשת קישורים</button>' +
      '<button class="osher-a11y-item" data-k="readable" aria-pressed="false"><span class="ic">A</span>פונט קריא</button>' +
      '<button class="osher-a11y-item" data-act="reset"><span class="ic">↺</span>איפוס</button>' +
      '<div class="foot"><a href="accessibility.html">הצהרת נגישות</a></div></div>';
    document.body.appendChild(wrap);
    var btn = document.getElementById('osher-a11y-btn');
    btn.addEventListener('click', function () {
      var open = wrap.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.addEventListener('click', function (e) {
      if (wrap.classList.contains('open') && !wrap.contains(e.target)) {
        wrap.classList.remove('open'); btn.setAttribute('aria-expanded', 'false');
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && wrap.classList.contains('open')) {
        wrap.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); btn.focus();
      }
    });
    wrap.querySelectorAll('.osher-a11y-item').forEach(function (b) {
      b.addEventListener('click', function () {
        if (b.dataset.k) state[b.dataset.k] = state[b.dataset.k] ? 0 : 1;
        else if (b.dataset.act === 'fontUp') state.font = Math.min(4, state.font + 1);
        else if (b.dataset.act === 'fontDown') state.font = Math.max(-2, state.font - 1);
        else if (b.dataset.act === 'reset') state = { font: 0, gray: 0, contrast: 0, invert: 0, light: 0, links: 0, readable: 0 };
        apply();
      });
    });
    apply();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();

/* אנימציות עדינות v3 — אותו עיצוב, רק תנועה. נכבה בהפחתת תנועה. */
(function () {
  if (window.__osherAnim) return; window.__osherAnim = 1;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!('IntersectionObserver' in window)) return;
  var css = [
    '.osher-reveal{opacity:0;transform:translateY(26px);transition:opacity .8s ease,transform .8s cubic-bezier(.22,.61,.36,1)}',
    '.osher-reveal.osher-in{opacity:1;transform:none}',
    '@media (hover:hover){a[class*="btn"],button:not(#osher-a11y-btn):not(.osher-a11y-item){transition:transform .35s ease,box-shadow .35s ease}',
    'a[class*="btn"]:hover,button:not(#osher-a11y-btn):not(.osher-a11y-item):hover{transform:translateY(-2px)}',
    'main img{transition:transform .6s ease}main img:hover{transform:translateY(-3px)}}',
    '@media (prefers-reduced-motion: reduce){.osher-reveal{opacity:1!important;transform:none!important;transition:none!important}}'
  ].join('\n');
  function build() {
    if (!document.body) return;
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var els = document.querySelectorAll('main section, main article, body > section');
    if (!els.length) els = document.querySelectorAll('section, article');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('osher-in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
    els.forEach(function (el, i) {
      if (el.closest('#osher-a11y')) return;
      el.classList.add('osher-reveal');
      el.style.transitionDelay = Math.min(i % 4, 3) * 70 + 'ms';
      io.observe(el);
    });
    /* בטיחות: שום תוכן לא נשאר מוסתר */
    setTimeout(function () {
      document.querySelectorAll('.osher-reveal:not(.osher-in)').forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.top < window.innerHeight) el.classList.add('osher-in');
      });
    }, 2500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
