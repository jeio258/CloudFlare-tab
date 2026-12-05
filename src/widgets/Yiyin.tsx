import { useCallback } from 'react';
import { WidgetShell, Loading, buttonStyle, subtleStyle } from './ui';
import { useRemote } from './useRemote';

interface YiyinData {
  text: string;
  from: string;
}

interface HitokotoResponse {
  hitokoto?: string;
  from?: string;
  from_who?: string | null;
}

const FALLBACK: YiyinData[] = [
  { text: '生活明朗，万物可爱。', from: '网络' },
  { text: '慢慢来，比较快。', from: '网络' },
  { text: '愿你走出半生，归来仍是少年。', from: '网络' },
  { text: '所有热爱的事情，都要不遗余力。', from: '网络' },
  { text: '与其感慨路难行，不如马上出发。', from: '网络' },
];

export function Yiyin() {
  const load = useCallback(async (): Promise<YiyinData> => {
    const res = await fetch('https://v1.hitokoto.cn');
    if (!res.ok) throw new Error('一言请求失败');
    const json = (await res.json()) as HitokotoResponse;
    if (typeof json.hitokoto !== 'string' || !json.hitokoto) throw new Error('一言数据异常');
    return { text: json.hitokoto, from: json.from_who ?? json.from ?? '一言' };
  }, []);

  const pick = () => FALLBACK[Math.floor(Math.random() * FALLBACK.length)];
  const { data, loading, source, reload } = useRemote<YiyinData>('yiyin', load, pick);

  return (
    <WidgetShell
      title="一言"
      extra={
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {source === 'fallback' && <span style={subtleStyle}>离线句子</span>}
          <button type="button" style={buttonStyle} onClick={reload} disabled={loading}>
            换一句
          </button>
        </div>
      }
    >
      {loading ? (
        <Loading />
      ) : data ? (
        <>
          <div style={{ fontSize: 13, lineHeight: 1.7, color: 'inherit' }}>“{data.text}”</div>
          <div style={subtleStyle}>—— {data.from}</div>
        </>
      ) : (
        <span style={subtleStyle}>暂无句子</span>
      )}
    </WidgetShell>
  );
}
