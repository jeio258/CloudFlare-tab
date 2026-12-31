(function () {
  var ctx = globalThis.TabConfig;
  var pad = function (n) { return String(n).padStart(2, '0'); };

  function tick() {
    var el = document.getElementById('boot-clock');
    if (!el) return;
    var d = new Date();
    el.textContent = pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  }
  tick();
  window.setInterval(tick, 1000);

  var redirected = false;
  function go(url) {
    if (redirected) return;
    redirected = true;
    window.location.replace(url);
  }

  var fallback = window.setTimeout(function () { go(ctx.DEFAULT_SITE_URL); }, 1200);
  ctx.readSiteUrl(function (url) {
    window.clearTimeout(fallback);
    go(url);
  });
})();
