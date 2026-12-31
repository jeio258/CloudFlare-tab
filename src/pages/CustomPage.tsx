import { useEffect, useState } from 'react';
import { get } from '../api/client';

interface PageData { slug: string; title: string; content: string }

const shell: React.CSSProperties = {
  minHeight: '100vh',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '24px 16px',
  background: 'radial-gradient(1200px 600px at 50% -10%, #1e2a3d 0%, #12151a 60%)',
  color: '#1c2434',
};
const card: React.CSSProperties = {
  width: '100%',
  maxWidth: 700,
  background: '#fff',
  borderRadius: 16,
  border: '1px solid rgb(255 255 255 / .6)',
  boxShadow: '0 20px 52px rgb(0 0 0 / .3)',
  padding: '24px 22px',
};

/** 控制台「自定义页面」的公开渲染：内容按纯文本展示 */
export function CustomPage({ slug }: { slug: string }) {
  const [state, setState] = useState<{ loading: boolean; page: PageData | null; error: string }>({
    loading: true, page: null, error: '',
  });

  useEffect(() => {
    let alive = true;
    void get<PageData>('/api/getPage?slug=' + encodeURIComponent(slug)).then((r) => {
      if (!alive) return;
      if (r.code !== 200) setState({ loading: false, page: null, error: r.msg ?? '加载失败' });
      else setState({ loading: false, page: r.data, error: '' });
    });
    return () => { alive = false; };
  }, [slug]);

  if (state.loading) {
    return <div style={shell} className="custom-page-shell"><div style={{ ...card, textAlign: 'center', color: 'rgb(28 36 52 / 55%)' }} className="custom-page-card">加载中…</div></div>;
  }
  if (!state.page) {
    return (
      <div style={shell} className="custom-page-shell">
        <div style={card} className="custom-page-card">
          <h1 style={{ fontSize: 18, fontWeight: 700, letterSpacing: '-.01em', marginBottom: 8 }}>页面不存在</h1>
          <p style={{ fontSize: 13, color: 'rgb(28 36 52 / 58%)', marginBottom: 18 }}>{state.error || '该自定义页面未配置或已下线。'}</p>
          <a href="/" style={{ color: '#4f6ef7', fontSize: 13, textDecoration: 'none' }}>← 返回首页</a>
        </div>
      </div>
    );
  }

  return (
    <div style={shell} className="custom-page-shell">
      <div style={card} className="custom-page-card">
        <h1 style={{ fontSize: 20, fontWeight: 700, letterSpacing: '-.02em', marginBottom: 12 }}>{state.page.title}</h1>
        <div style={{ fontSize: 13, lineHeight: 1.85, color: 'rgb(28 36 52 / 78%)', whiteSpace: 'pre-wrap' }}>{state.page.content}</div>
        <div style={{ marginTop: 32, paddingTop: 18, borderTop: '1px solid #eef1f6' }}>
          <a href="/" style={{ color: '#4f6ef7', fontSize: 13, textDecoration: 'none' }}>← 返回首页</a>
        </div>
      </div>
    </div>
  );
}
