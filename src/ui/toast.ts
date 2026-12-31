// 轻量提示：全站唯一的消息出口（替代 antd message，避免首屏加载 antd）
type Kind = 'success' | 'error' | 'info' | 'warning';
const COLORS: Record<Kind, string> = {
  success: '#34d399', error: '#f87171', info: '#818cf8', warning: '#fbbf24',
};

function show(kind: Kind, text: string, ms = 2200) {
  if (typeof document === 'undefined') return;
  let host = document.getElementById('toast-host');
  if (!host) {
    host = document.createElement('div');
    host.id = 'toast-host';
    host.style.cssText = 'position:fixed;left:50%;top:20px;transform:translateX(-50%);z-index:9999;display:flex;flex-direction:column;align-items:center;gap:8px;pointer-events:none';
    document.body.appendChild(host);
  }
  const el = document.createElement('div');
  el.textContent = text;
  el.style.cssText = `display:flex;align-items:center;gap:8px;background:rgb(18 22 32 / .86);color:#fff;border-left:3px solid ${COLORS[kind]};box-shadow:0 10px 30px rgb(0 0 0 / .28), inset 0 1px 0 rgb(255 255 255 / .1);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border-radius:999px;padding:7px 13px;font-size:12px;font-weight:500;opacity:0;transform:translateY(-6px);transition:opacity .2s ease,transform .2s ease`;
  host.appendChild(el);
  requestAnimationFrame(() => { el.style.opacity = '1'; el.style.transform = 'translateY(0)'; });
  window.setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(-6px)';
    window.setTimeout(() => el.remove(), 220);
  }, ms);
}

export const toast = {
  success: (t: string) => show('success', t),
  error: (t: string) => show('error', t),
  info: (t: string) => show('info', t),
  warning: (t: string) => show('warning', t),
};
