import { useCallback, useState } from 'react';
import { WidgetShell, Loading, ErrorText, buttonStyle, rowStyle, subtleStyle } from './ui';
import { useRemote } from './useRemote';

type HotType = 'weibo' | 'baidu' | 'zhihu';

const HOT_TYPES: Array<{ key: HotType; label: string }> = [
  { key: 'weibo', label: '微博' },
  { key: 'baidu', label: '百度' },
  { key: 'zhihu', label: '知乎' },
];

interface HotItem {
  title: string;
  hot?: string;
  url?: string;
}

const OFFLINE_EXAMPLES: Record<HotType, HotItem[]> = {
  weibo: [
    { title: '多地迎来明显降温天气' },
    { title: '年度电影票房数据出炉' },
    { title: '高校陆续进入开学季' },
    { title: '新能源汽车销量创新高' },
    { title: '城市马拉松周末开跑' },
  ],
  baidu: [
    { title: '寒潮蓝色预警发布' },
    { title: '春运返程客流回升' },
    { title: '国产大模型迎来新版本' },
    { title: '多城调整公积金政策' },
    { title: '冬季运动装备销量上涨' },
  ],
  zhihu: [
    { title: '怎样高效地管理自己的时间？' },
    { title: '有哪些相见恨晚的学习方法？' },
    { title: '年轻人如何开始第一笔储蓄？' },
    { title: '长期坚持早起是什么体验？' },
    { title: '如何评价今年的国产动画电影？' },
  ],
};

interface HotResponse {
  success?: boolean;
  data?: Array<{ title?: string; hot?: string | number; url?: string; mobileUrl?: string }>;
}

export function Hot() {
  const [type, setType] = useState<HotType>('weibo');

  const load = useCallback(async (): Promise<HotItem[]> => {
    const res = await fetch(`https://api.vvhan.com/api/hotlist?type=${type}`);
    if (!res.ok) throw new Error('热榜请求失败');
    const json = (await res.json()) as HotResponse;
    const list = Array.isArray(json.data) ? json.data : [];
    const mapped = list
      .filter((item) => typeof item.title === 'string' && item.title.length > 0)
      .slice(0, 10)
      .map((item) => ({
        title: item.title as string,
        hot: item.hot === undefined || item.hot === null ? undefined : String(item.hot),
        url: item.url ?? item.mobileUrl,
      }));
    if (!mapped.length) throw new Error('热榜暂无数据');
    return mapped;
  }, [type]);

  const { data, loading, source, reload } = useRemote<HotItem[]>(`hot-${type}`, load, OFFLINE_EXAMPLES[type]);
  const items = data ?? [];

  return (
    <WidgetShell
      title="热榜"
      extra={
        <div style={rowStyle}>
          {source === 'fallback' && <span style={subtleStyle}>离线示例</span>}
          <button type="button" style={buttonStyle} onClick={reload} disabled={loading}>
            刷新
          </button>
        </div>
      }
    >
      <div style={rowStyle}>
        {HOT_TYPES.map((item) => (
          <button
            key={item.key}
            type="button"
            style={{
              ...buttonStyle,
              background: item.key === type ? '#eef3ff' : '#f7f8fa',
              borderColor: item.key === type ? '#c8d8ff' : '#e3e6eb',
              color: item.key === type ? '#2f5bd8' : '#3b4149',
            }}
            onClick={() => setType(item.key)}
          >
            {item.label}
          </button>
        ))}
      </div>
      {loading ? (
        <Loading />
      ) : items.length === 0 ? (
        <ErrorText>热榜暂不可用</ErrorText>
      ) : (
        <ol style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 2 }}>
          {items.map((item, index) => (
            <li key={`${item.title}-${index}`} style={{ minWidth: 0 }}>
              {item.url ? (
                <a
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    color: 'inherit',
                    textDecoration: 'none',
                    display: 'block',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                  title={item.title}
                >
                  {item.title}
                </a>
              ) : (
                <span
                  style={{
                    display: 'block',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                  title={item.title}
                >
                  {item.title}
                </span>
              )}
            </li>
          ))}
        </ol>
      )}
    </WidgetShell>
  );
}
