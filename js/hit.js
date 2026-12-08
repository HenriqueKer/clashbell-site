// Cookieless page-view counter: sends the page path and the referring site's domain, nothing else.
// Shares the Compliancebell counter (ss_hit RPC); paths are prefixed with "/clashbell.com" so the
// daily report can tell the two sites apart. Skips automated browsers and local previews.
(function () {
  var URL_ = 'https://wgxqweltpvypxolzoxvr.supabase.co/rest/v1/rpc/ss_hit';
  var KEY = 'sb_publishable_IrfVZkW2aebndhx3cGnToQ_CpJ4nKoi';
  window.cbHit = function (path) {
    try {
      if (navigator.webdriver || !/(^|\.)clashbell\.com$/.test(location.hostname)) return;
      var ref = '';
      try { var h = new URL(document.referrer).hostname; if (h && h !== location.hostname) ref = h.replace(/^www\./, ''); } catch (e) { /* no referrer */ }
      fetch(URL_, {
        method: 'POST', keepalive: true,
        headers: { apikey: KEY, authorization: 'Bearer ' + KEY, 'content-type': 'application/json' },
        body: JSON.stringify({ p_path: path, p_ref: ref }),
      }).catch(function () {});
    } catch (e) { /* never break the page */ }
  };
  var p = location.pathname.replace(/\/index\.html$/, '/').replace(/[^A-Za-z0-9._\/-]/g, '').slice(0, 100);
  window.cbHit('/clashbell.com' + p);
})();
