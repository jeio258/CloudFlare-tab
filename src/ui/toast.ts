// 轻量提示：全站唯一的消息出口（替代 antd message，避免首屏加载 antd）
type Kind = 'success' | 'error' | 'info' | 'warning';
const COLORS: Record<Kind, string> = {
  success: '#52c41a', error: '#ff4d4f', info: '#1677ff', warning: '#faad14',
};

function show(kind: Kind, text: string, ms = 2200) {
  if (typeof document === 'undefined') return;
  let host = document.getElementById('toast-host');
  if (!host) {
    host = document.createElement('div');
    host.id = 'toast-host';
    host.style.cssText = 'position:fixed;left:50%;top:18px;transform:translateX(-50%);z-index:9999;display:flex;flex-direction:column;gap:8px;pointer-events:none';
    document.body.appendChild(host);
  }
  const el = document.createElement('div');
  el.textContent = text;
  el.style.cssText = `background:#fff;color:rgba(0,0,0,.88);border-left:3px solid ${COLORS[kind]};box-shadow:0 4px 16px rgb(0 0 0 / 12%);border-radius:6px;padding:8px 14px;font-size:13px;opacity:0;transition:opacity .2s ease`;
  host.appendChild(el);
  requestAnimationFrame(() => { el.style.opacity = '1'; });
  window.setTimeout(() => {
    el.style.opacity = '0';
    window.setTimeout(() => el.remove(), 220);
  }, ms);
}

export const toast = {
  success: (t: string) => show('success', t),
  error: (t: string) => show('error', t),
  info: (t: string) => show('info', t),
  warning: (t: string) => show('warning', t),
};
