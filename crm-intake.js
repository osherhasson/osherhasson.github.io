/* Site-side intake client for osherhasson.github.io.
   Sends the lead to the CRM Pages Function. No keys/secrets in this file.
   Usage: await window.CRMIntake.send({name, phone, email, message, formName})
   Retries once with the SAME idempotency key, so a retry cannot duplicate. */
(function () {
  var ENDPOINT = "https://crm-osher.pages.dev/api/intake";
  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
      var r = Math.random() * 16 | 0, v = c === "x" ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }
  async function post(payload) {
    var controller = ("AbortController" in window) ? new AbortController() : null;
    var timer = controller ? setTimeout(function () { controller.abort(); }, 15000) : null;
    try {
      var res = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller ? controller.signal : undefined,
        body: JSON.stringify(payload),
        keepalive: true
      });
      var data = await res.json().catch(function () { return {}; });
      if (!res.ok || !data.ok) throw new Error(data.error || "intake_failed");
      return data;
    } finally { if (timer) clearTimeout(timer); }
  }
  window.CRMIntake = {
    send: async function (fields) {
      var guard = window.__osherAdminMode;
      if (guard && guard.pending) await guard.ready;
      if ((guard && guard.active) ||
          (function(){ try { return localStorage.getItem('osher_admin_mode') === '1'; } catch(e){ return false; } })())
        return { ok: true, test: true, adminMode: true };
      var payload = {
        name: fields.name || "",
        phone: fields.phone || "",
        email: fields.email || "",
        contact: fields.contact || "",
        message: fields.message || "",
        formName: fields.formName || "טופס אתר",
        pageUrl: location.href,
        website: fields.website || "", // honeypot: keep empty, hide the field in the form
        startedAt: fields.startedAt || (Date.now() - 3000),
        turnstileToken: fields.turnstileToken || "",
        idempotencyKey: fields.idempotencyKey || uuid()
      };
      try { return await post(payload); }
      catch (e) {
        await new Promise(function (r) { setTimeout(r, 1200); });
        return post(payload); // same idempotency key: safe retry
      }
    }
  };
})();
