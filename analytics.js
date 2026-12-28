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
    try { var v=localStorage.getItem('osher-cookie-consent');if(v==='accepted')return true;try{var o=JSON.parse(v||'null');return !!(o&&o.analytics);}catch(e){return false;} }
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
    var mv=null;try{mv=localStorage.getItem('osher-cookie-consent');}catch(e){} var marketing=(mv==='accepted');try{var mo=JSON.parse(mv||'null');marketing=marketing||!!(mo&&mo.marketing);}catch(e){} if (tagsLoaded || !marketing) return;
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
    else if (/livuy-ishi|etgar|schedule|quiz|#test/.test(h)) target = 'contact';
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

/* לשונית נגישות, כפתור צף ותפריט כלי נגישות, בעיצוב האתר (ברונזה/שמנת).
   עצמאי מהאנליטיקה: רץ תמיד, גם במצב מנהל. ההעדפות נשמרות מקומית. */
(function () {
  if (window.__osherA11y) return; window.__osherA11y = 1;
  var KEY = 'osher_a11y_v1';
  var state = { font: 0, gray: 0, contrast: 0, invert: 0, light: 0, links: 0, readable: 0 };
  try { Object.assign(state, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
  var css = [
    '#osher-a11y{position:fixed;left:0;top:42%;z-index:99998;font-family:Heebo,Arial,sans-serif;direction:rtl}',
    '#osher-a11y-btn{display:flex;align-items:center;justify-content:center;width:48px;height:52px;border:0;cursor:pointer;background:transparent;color:#ffffff;border-radius:0;padding:0;box-shadow:none;transition:background .25s}',
    '#osher-a11y-btn:hover,#osher-a11y-btn:focus-visible{background:transparent;outline:3px solid #66a3ff;outline-offset:2px}',
    '#osher-a11y-btn img{width:48px;height:52px;display:block}',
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
      '<img src="data:image/png;base64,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" alt="" aria-hidden="true"></button>' +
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

/* אנימציות עדינות v3, אותו עיצוב, רק תנועה. נכבה בהפחתת תנועה. */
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

/* hamburger-mobile-fix: burger stays beside search on mobile, whole site */
(function () {
  function build() {
    if (document.getElementById('osher-header-fix')) return;
    var wrap = document.querySelector('header .topbar-inner, header .wrap');
    if (!wrap) return;
    var st = document.createElement('style');
    st.id = 'osher-header-fix';
    st.textContent = [
      '@media(max-width:1023px){header .wrap,header .topbar-inner{flex-wrap:nowrap!important;gap:6px!important}',
      'header .wrap>div,header .brand{flex:1 1 auto;min-width:0}header .brand-text{min-width:0}',
      'header img,header .brand .logo-mark{width:40px!important;height:40px!important;flex:0 0 auto}',
      'header .name{font-size:1.05rem!important;white-space:nowrap}',
      'header .desc{font-size:.62rem!important;letter-spacing:.03em!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '#search-btn,#burger-btn{width:44px!important;height:44px!important;flex:0 0 44px!important}',
      '#search-btn{margin-inline-start:auto!important}#burger-btn{margin-inline-start:0!important}}',
      '#burger-btn{flex:0 0 auto;width:52px;height:52px;background:transparent;border:none;cursor:pointer;display:inline-flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:0}',
      '#burger-btn span{display:block;width:26px;height:2px;background:#111110;border-radius:2px;transition:transform .3s,opacity .3s}',
      '#burger-btn.open span:nth-child(1){transform:translateY(8px) rotate(45deg)}#burger-btn.open span:nth-child(2){opacity:0}#burger-btn.open span:nth-child(3){transform:translateY(-8px) rotate(-45deg)}',
      '#search-btn{flex:0 0 auto;width:52px;height:52px;background:transparent;border:none;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;color:#111110;padding:0}',
      '#menu-overlay{position:fixed;inset:0;background:rgba(17,17,16,.55);opacity:0;pointer-events:none;transition:opacity .35s;z-index:110}',
      '#menu-overlay.show{opacity:1;pointer-events:auto}',
      '#side-menu{position:fixed;top:0;bottom:0;inset-inline-end:0;width:min(360px,88vw);background:#111110;color:#f4f3ef;z-index:120;transform:translateX(-105%);transition:transform .45s cubic-bezier(.22,.9,.28,1);display:flex;flex-direction:column;overflow-y:auto;font-family:Heebo,sans-serif}',
      '#side-menu.show{transform:translateX(0)}',
      '#side-menu .menu-head{display:flex;align-items:center;justify-content:space-between;padding:22px 26px;border-bottom:1px solid rgba(201,168,118,.35)}',
      '#side-menu .m-name{font-size:1.25rem}#side-menu .m-desc{font-size:.72rem;letter-spacing:.18em;color:#c9a876}',
      '#menu-close{background:none;border:1px solid rgba(244,243,239,.4);color:#f4f3ef;width:42px;height:42px;font-size:1.15rem;cursor:pointer}',
      '#side-menu nav{padding:14px 0}#side-menu .menu-label{padding:18px 26px 6px;font-size:.72rem;letter-spacing:.24em;color:#c9a876}',
      '#side-menu nav a{display:flex;padding:14px 26px;color:#f4f3ef;text-decoration:none;font-size:1.08rem}',
      '#side-menu nav a:hover{background:rgba(201,168,118,.12)}',
      '#search-overlay{position:fixed;inset:0;z-index:140;background:rgba(17,17,16,.62);opacity:0;pointer-events:none;transition:opacity .3s;font-family:Heebo,sans-serif}',
      '#search-overlay.open{opacity:1;pointer-events:auto}',
      '#search-box{max-width:640px;margin:5vh auto 0;background:#fbfaf7;border-radius:20px;overflow:hidden;width:calc(100% - 32px)}',
      '#search-head{display:flex;align-items:center;gap:10px;padding:16px 18px;border-bottom:1px solid #e7e2d8}',
      '#search-input{flex:1;border:none;background:transparent;font-family:inherit;font-size:17px;color:#111110;outline:none;min-width:0}',
      '#search-close{flex:0 0 auto;width:38px;height:38px;border:none;background:transparent;font-size:22px;cursor:pointer}',
      '#search-results{max-height:58vh;overflow-y:auto;padding:8px}',
      '#search-results a{display:block;padding:13px 14px;border-radius:14px;text-decoration:none;color:#111110}',
      '#search-results a:hover{background:#f3efe6}',
      '#search-results .sr-title{display:block;font-size:17px;font-weight:700}',
      '#search-results .sr-desc{display:block;font-size:14px;color:#6d675c}',
      '#search-empty{padding:26px 18px;text-align:center;color:#6d675c}',
      'body.menu-open{overflow:hidden}'
    ].join('');
    document.head.appendChild(st);
    if (document.getElementById('burger-btn')) return;
    var searchBtn = document.createElement('button');
    searchBtn.id = 'search-btn'; searchBtn.type = 'button';
    searchBtn.setAttribute('aria-label', 'חיפוש באתר');
    searchBtn.innerHTML = '<svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="16.5" y1="16.5" x2="21" y2="21"/></svg>';
    var burger = document.createElement('button');
    burger.id = 'burger-btn'; burger.type = 'button';
    burger.setAttribute('aria-label', 'פתיחת תפריט');
    burger.setAttribute('aria-expanded', 'false');
    burger.innerHTML = '<span></span><span></span><span></span>';
    wrap.appendChild(searchBtn);
    wrap.appendChild(burger);
    var links = [
      ['./', 'בית'], ['magazin.html', 'מגזין המאמרים'], ['blog.html', 'בלוג'],
      ['livuy-ishi.html', 'ליווי אישי, 90 יום'], ['etgar.html', 'אתגר 7 הימים החינמי'],
      ['magazin-ahava.html', 'אהבה וזוגיות'], ['magazin-kesef.html', 'כסף ועסקים'],
      ['magazin-briut.html', 'בריאות ואורח חיים'], ['magazin-nefesh.html', 'נפש ופסיכולוגיה'],
      ['terms.html', 'תקנון ותנאי שימוש'], ['privacy.html', 'מדיניות פרטיות'],
      ['accessibility.html', 'הצהרת נגישות']
    ];
    var ov = document.createElement('div'); ov.id = 'menu-overlay';
    var menu = document.createElement('aside');
    menu.id = 'side-menu'; menu.setAttribute('aria-label', 'תפריט ראשי'); menu.setAttribute('aria-hidden', 'true');
    menu.innerHTML = '<div class="menu-head"><div><div class="m-name">אושר חסון</div>' +
      '<div class="m-desc">מנטור NLP ליזמים ויזמיות</div></div>' +
      '<button id="menu-close" type="button" aria-label="סגירת תפריט">✕</button></div><nav>' +
      links.map(function (l) { return '<a href="' + l[0] + '">' + l[1] + '</a>'; }).join('') + '</nav>';
    document.body.appendChild(ov);
    document.body.appendChild(menu);
    function setMenu(open) {
      menu.classList.toggle('show', open); ov.classList.toggle('show', open);
      burger.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      menu.setAttribute('aria-hidden', open ? 'false' : 'true');
      document.body.classList.toggle('menu-open', open);
    }
    burger.addEventListener('click', function () { setMenu(!menu.classList.contains('show')); });
    ov.addEventListener('click', function () { setMenu(false); });
    menu.querySelector('#menu-close').addEventListener('click', function () { setMenu(false); });
    var so = document.createElement('div');
    so.id = 'search-overlay'; so.setAttribute('role', 'dialog');
    so.setAttribute('aria-label', 'חיפוש באתר'); so.hidden = true;
    so.innerHTML = '<div id="search-box"><div id="search-head">' +
      '<input id="search-input" type="search" placeholder="מה אתם מחפשים? אהבה, כסף, פחד…" autocomplete="off" aria-label="חיפוש באתר">' +
      '<button id="search-close" type="button" aria-label="סגירת חיפוש">&times;</button></div>' +
      '<div id="search-results"></div></div>';
    document.body.appendChild(so);
    var input = so.querySelector('#search-input');
    var results = so.querySelector('#search-results');
    var index = null;
    function esc(s) { return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function render(q) {
      if (!index) { results.innerHTML = '<div id="search-empty">טוען…</div>'; return; }
      var words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
      var list = index.filter(function (it) {
        var hay = ((it.h1 || '') + ' ' + (it.title || '') + ' ' + (it.desc || '')).toLowerCase();
        return words.every(function (w) { return hay.indexOf(w) > -1; });
      }).slice(0, 12);
      if (!list.length) { results.innerHTML = '<div id="search-empty">לא נמצא כלום. נסו: אהבה, כסף, פחד, ליווי.</div>'; return; }
      results.innerHTML = list.map(function (it) {
        return '<a href="' + esc(it.url) + '"><span class="sr-title">' + esc(it.h1 || it.title) +
          '</span><span class="sr-desc">' + esc(it.desc) + '</span></a>';
      }).join('');
    }
    function openSearch() {
      so.hidden = false;
      requestAnimationFrame(function () { so.classList.add('open'); });
      document.body.style.overflow = 'hidden';
      input.value = ''; render('');
      if (!index) {
        fetch('magazin-search-index.json').then(function (r) { return r.json(); })
          .then(function (d) { index = d; render(input.value); })
          .catch(function () { index = []; render(input.value); });
      }
      setTimeout(function () { input.focus(); }, 60);
    }
    function closeSearch() {
      so.classList.remove('open');
      document.body.style.overflow = '';
      setTimeout(function () { so.hidden = true; }, 300);
    }
    searchBtn.addEventListener('click', openSearch);
    so.querySelector('#search-close').addEventListener('click', closeSearch);
    so.addEventListener('click', function (e) { if (e.target === so) closeSearch(); });
    input.addEventListener('input', function () { render(input.value); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { setMenu(false); if (!so.hidden) closeSearch(); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
