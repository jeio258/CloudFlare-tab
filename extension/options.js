(function () {
  var ctx = globalThis.TabConfig;
  var form = document.getElementById('settingsForm');
  var input = document.getElementById('siteUrl');
  var statusEl = document.getElementById('status');
  var versionEl = document.getElementById('version');
  var defaultUrlEl = document.getElementById('defaultUrl');
  var resetBtn = document.getElementById('resetBtn');
  var openBtn = document.getElementById('openBtn');
  var savedUrl = ctx.DEFAULT_SITE_URL;

  defaultUrlEl.textContent = ctx.DEFAULT_SITE_URL;
  try {
    versionEl.textContent = 'v' + chrome.runtime.getManifest().version;
  } catch (err) { /* 预览时无 chrome API */ }

  function setStatus(text, kind) {
    statusEl.textContent = text || '';
    statusEl.className = 'status' + (kind ? ' ' + kind : '');
  }

  function showSaved(url) {
    savedUrl = url;
    input.value = url;
    input.removeAttribute('aria-invalid');
  }

  function readStored() {
    try {
      chrome.storage.sync.get({ siteUrl: ctx.DEFAULT_SITE_URL }, function (items) {
        var url = ctx.normalizeSiteUrl(items && items.siteUrl) || ctx.DEFAULT_SITE_URL;
        showSaved(url);
      });
    } catch (err) {
      showSaved(ctx.DEFAULT_SITE_URL);
    }
  }

  input.addEventListener('input', function () {
    input.removeAttribute('aria-invalid');
    if (statusEl.textContent) setStatus('');
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var url = ctx.normalizeSiteUrl(input.value);
    if (!url) {
      input.setAttribute('aria-invalid', 'true');
      setStatus('请输入有效的 http:// 或 https:// 站点地址。', 'err');
      input.focus();
      return;
    }
    try {
      chrome.storage.sync.set({ siteUrl: url }, function () {
        if (chrome.runtime && chrome.runtime.lastError) {
          setStatus('保存失败：' + chrome.runtime.lastError.message, 'err');
          return;
        }
        showSaved(url);
        setStatus('已保存，新标签页将打开该地址。', 'ok');
      });
    } catch (err) {
      setStatus('保存失败：当前环境不支持扩展存储。', 'err');
    }
  });

  resetBtn.addEventListener('click', function () {
    try {
      chrome.storage.sync.set({ siteUrl: ctx.DEFAULT_SITE_URL }, function () {
        showSaved(ctx.DEFAULT_SITE_URL);
        setStatus('已恢复默认站点。', 'ok');
      });
    } catch (err) {
      showSaved(ctx.DEFAULT_SITE_URL);
      setStatus('当前环境不支持扩展存储。', 'err');
    }
  });

  openBtn.addEventListener('click', function () {
    var url = ctx.normalizeSiteUrl(input.value) || savedUrl;
    try {
      chrome.tabs.create({ url: url });
    } catch (err) {
      window.open(url, '_blank', 'noopener');
    }
  });

  readStored();
})();
