// 错误页边界（对齐参考 myErrorPage）：渲染异常时显示友好错误页而非白屏
import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}
interface State {
  error: Error | null;
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('CloudFlare-tab error boundary:', error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex h-screen w-screen items-center justify-center bg-[color:var(--ink)] p-6" style={{ fontFamily: 'Roboto, arial, sans-serif' }}>
          <div className="glass flex w-full max-w-md flex-col items-center gap-4 rounded-2xl px-6 py-8 text-center fg">
            <div className="text-4xl">:(</div>
            <div className="text-lg font-semibold">页面出错了</div>
            <div className="fg-muted text-sm">{this.state.error.message || '发生未知错误'}</div>
            <button
              type="button"
              onClick={() => location.reload()}
              className="btn-primary mt-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--accent)]"
            >
              刷新页面
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
