import { WidgetShell, buttonStyle, subtleStyle } from './ui';
import { useRemote } from './useRemote';

interface PoemData { content: string; origin: string; author: string }

const FALLBACK: PoemData[] = [
  { content: '春眠不觉晓，处处闻啼鸟。夜来风雨声，花落知多少。', origin: '春晓', author: '孟浩然' },
  { content: '床前明月光，疑是地上霜。举头望明月，低头思故乡。', origin: '静夜思', author: '李白' },
  { content: '白日依山尽，黄河入海流。欲穷千里目，更上一层楼。', origin: '登鹳雀楼', author: '王之涣' },
  { content: '海内存知己，天涯若比邻。', origin: '送杜少府之任蜀州', author: '王勃' },
];

async function loadPoem(): Promise<PoemData> {
  const res = await fetch('https://v1.hitokoto.cn/?c=i&encode=json');
  if (!res.ok) throw new Error('fetch failed');
  const data = await res.json() as { hitokoto?: string; from?: string; from_who?: string };
  const content = String(data.hitokoto ?? '').trim();
  if (!content) throw new Error('empty poem');
  return { content, origin: String(data.from ?? '').trim(), author: String(data.from_who ?? '').trim() };
}

const pickFallback = () => FALLBACK[Math.floor(Math.random() * FALLBACK.length)];

export function Poem() {
  const { data, loading, source, reload } = useRemote<PoemData>('poem', loadPoem, pickFallback);
  return (
    <WidgetShell
      title="每日诗词"
      extra={<button type="button" style={buttonStyle} onClick={reload} disabled={loading}>换一首</button>}
    >
      {data ? (
        <>
          <div style={{ fontSize: 13, lineHeight: 1.7 }}>{data.content}</div>
          <div style={{ ...subtleStyle, textAlign: 'right' }}>
            {source === 'fallback' ? '离线诗句' : ''}
            {data.origin ? `—— ${data.author ? `${data.author}《${data.origin}》` : data.origin}` : (data.author ? `—— ${data.author}` : '')}
          </div>
        </>
      ) : (
        <span style={subtleStyle}>{loading ? '加载中…' : '暂无诗词'}</span>
      )}
    </WidgetShell>
  );
}
