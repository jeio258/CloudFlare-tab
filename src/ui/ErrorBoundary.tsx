import { Component, type ErrorInfo, type ReactNode } from 'react';

interface State { error: Error | null }

/** 全局兜底：任何渲染异常都给出可恢复界面，而不是黑屏 */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[render-error]', error, info.componentStack);
  }

  private reload = () => {
    window.location.reload();
  };

  private resetLocal = () => {
    try { localStorage.removeItem('gotab2:data'); } catch { /* 隐私模式忽略 */ }
    window.location.reload();
  };

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f5f5f5', padding: 24 }}>
        <div style={{ background: '#fff', borderRadius: 12, padding: 24, maxWidth: 520, boxShadow: '0 8px 24px rgb(0 0 0 / 10%)' }}>
          <div style={{ fontSize: 16, fontWeight: 600, color: '#1f2329', marginBottom: 8 }}>页面出错了</div>
          <div style={{ fontSize: 13, color: 'rgb(31 35 41 / 65%)', lineHeight: 1.7, marginBottom: 8 }}>
            本地数据可能来自旧版本或云端快照不完整。可以先重新加载；仍然失败则重置本地数据（不会影响云端备份，可重新拉取）。
          </div>
          <pre style={{ fontSize: 12, color: '#cf1322', background: '#fff1f0', borderRadius: 8, padding: 10, overflow: 'auto', maxHeight: 120, marginBottom: 16 }}>
            {this.state.error.message}
          </pre>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button type="button" onClick={this.resetLocal}
              style={{ border: '1px solid #ffa39e', background: '#fff', color: '#cf1322', borderRadius: 8, padding: '6px 14px', cursor: 'pointer' }}>
              重置本地数据
            </button>
            <button type="button" onClick={this.reload}
              style={{ border: 0, background: '#0958d9', color: '#fff', borderRadius: 8, padding: '6px 14px', cursor: 'pointer' }}>
              重新加载
            </button>
          </div>
        </div>
      </div>
    );
  }
}
