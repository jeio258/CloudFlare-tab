import { useEffect, useState } from 'react';
import { get } from '../api/client';

interface PageData { slug: string; title: string; content: string }

const wrap: React.CSSProperties = { maxWidth: 820, margin: '0 auto', padding: '48px 20px 64px' };

/** 控制台「自定义页面」的公开渲染：内容按纯文本展示，链接自动可点 */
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

  if (state.loading) return <div style={{ ...wrap, color: 'rgb(31 35 41 / 55%)' }}>加载中…</div>;
  if (!state.page) {
    return (
      <div style={wrap}>
        <h1 style={{ fontSize: 22, marginBottom: 12 }}>页面不存在</h1>
        <a href="/" style={{ color: '#0958d9' }}>返回首页</a>
      </div>
    );
  }

  return (
    <div style={wrap}>
      <h1 style={{ fontSize: 22, marginBottom: 16, color: '#1f2329' }}>{state.page.title}</h1>
      <div style={{ fontSize: 14, lineHeight: 1.9, color: 'rgba(0,0,0,.78)', whiteSpace: 'pre-wrap' }}>{state.page.content}</div>
      <div style={{ marginTop: 32 }}>
        <a href="/" style={{ color: '#0958d9', fontSize: 13 }}>← 返回首页</a>
      </div>
    </div>
  );
}
