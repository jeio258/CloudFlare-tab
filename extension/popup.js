(function () {
  var ctx = globalThis.TabConfig;
  var urlEl = document.getElementById('siteUrl');
  var versionEl = document.getElementById('version');
  var openBtn = document.getElementById('openSite');
  var optionsBtn = document.getElementById('openOptions');
  var siteUrl = ctx.DEFAULT_SITE_URL;

  try {
    versionEl.textContent = '新标签页扩展 · v' + chrome.runtime.getManifest().version;
  } catch (err) { /* 预览时无 chrome API */ }

  ctx.readSiteUrl(function (url) {
    siteUrl = url;
    urlEl.textContent = url;
    urlEl.title = url;
  });

  openBtn.addEventListener('click', function () {
    try {
      chrome.tabs.create({ url: siteUrl });
      window.close();
    } catch (err) {
      window.open(siteUrl, '_blank', 'noopener');
    }
  });

  optionsBtn.addEventListener('click', function () {
    if (chrome.runtime.openOptionsPage) {
      chrome.runtime.openOptionsPage();
      window.close();
    } else {
      window.open('options.html', '_blank');
    }
  });
})();
