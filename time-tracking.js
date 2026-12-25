/* מדידת זמן שהייה מצטברת ואנונימית, רק אחרי אישור עוגיות.
   שולח רק טווח זמן (לא זמן מדויק ולא פרטי מבקר) למונה הקיים,
   ואירוע זמן ל-GA4. מכבד את דגל ההחרגה osher_no_count. */
(function () {
  try {
    if (localStorage.getItem('osher_no_count') === '1') return;
  } catch (e) {}

  var NS = 'osherhasson_buda_2026_v2';
  var startedAt = Date.now();
  var visibleSince = document.visibilityState === 'visible' ? Date.now() : null;
  var visibleMs = 0;
  var sent = false;

  function consent() {
    try { return localStorage.getItem('osher-cookie-consent') === 'accepted'; }
    catch (e) { return false; }
  }

  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') {
      visibleSince = Date.now();
    } else if (visibleSince !== null) {
      visibleMs += Date.now() - visibleSince;
      visibleSince = null;
    }
  });

  function bucket(sec) {
    if (sec < 10) return 'time_under10';
    if (sec < 30) return 'time_10_30';
    if (sec < 60) return 'time_30_60';
    if (sec < 180) return 'time_60_180';
    return 'time_180p';
  }

  function send() {
    if (sent || !consent()) return;
    sent = true;
    var ms = visibleMs + (visibleSince !== null ? Date.now() - visibleSince : 0);
    var sec = Math.round(ms / 1000);
    if (sec < 1) return;
    var key = NS + '_' + bucket(sec);
    try {
      fetch('https://countapi.mileshilliard.com/api/v1/hit/' + key, { keepalive: true })
        .catch(function () {
          fetch('https://abacus.jasoncameron.dev/hit/' + NS + '/' + key, { keepalive: true }).catch(function () {});
        });
    } catch (e) {}
    try {
      if (typeof gtag === 'function') {
        gtag('event', 'time_on_page', {
          seconds: sec,
          page_path: location.pathname,
          transport_type: 'beacon'
        });
      }
    } catch (e) {}
  }

  window.addEventListener('pagehide', send);
})();
