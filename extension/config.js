(function () {
  var DEFAULT_SITE_URL = 'https://cloudflare-tab.pages.dev/';

  function normalizeSiteUrl(raw) {
    var text = String(raw == null ? '' : raw).trim();
    if (!text) return DEFAULT_SITE_URL;
    var candidate = /^https?:\/\//i.test(text) ? text : 'https://' + text;
    var url;
    try {
      url = new URL(candidate);
    } catch (err) {
      return null;
    }
    if ((url.protocol !== 'http:' && url.protocol !== 'https:') || !url.hostname) return null;
    if (url.username || url.password) return null;
    return url.href;
  }

  function readSiteUrl(callback) {
    try {
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.sync) {
        chrome.storage.sync.get({ siteUrl: DEFAULT_SITE_URL }, function (items) {
          var url = normalizeSiteUrl(items && items.siteUrl);
          callback(url || DEFAULT_SITE_URL);
        });
        return;
      }
    } catch (err) { /* 存储不可用时退回默认站点 */ }
    callback(DEFAULT_SITE_URL);
  }

  globalThis.TabConfig = Object.freeze({
    DEFAULT_SITE_URL: DEFAULT_SITE_URL,
    normalizeSiteUrl: normalizeSiteUrl,
    readSiteUrl: readSiteUrl,
  });
})();
