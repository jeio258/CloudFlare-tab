import { useEffect, useState } from 'react';
import { Button } from 'antd';
import { useApp } from '../../model/store';
import { toast } from '../../ui/toast';
import { get } from '../../api/client';

interface WallpaperItem { id: string; title: string; url: string; type: string; description: string }

/** 从控制台「壁纸库」挑一张作为静态壁纸；图片全部是第三方 URL */
export function Wallpapers() {
  const wallpaper = useApp((s) => s.settings.wallpaper);
  const patch = useApp((s) => s.patchSettings);
  const [items, setItems] = useState<WallpaperItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    void get<WallpaperItem[]>('/api/getWallpapers')
      .then((r) => { if (!alive) return; if (r.code === 200 && Array.isArray(r.data)) setItems(r.data); else setFailed(true); })
      .catch(() => { if (alive) setFailed(true); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const apply = (url: string) => {
    patch('wallpaper', { type: 'static', src: url });
    toast.success('已应用壁纸');
  };

  return (
    <div>
      <div className="hint" style={{ marginBottom: 8 }}>
        图片来自第三方 URL，仅保存链接；在控制台「壁纸库」维护
      </div>
      {loading ? (
        <div className="hint">加载中…</div>
      ) : failed ? (
        <div className="hint">壁纸库暂不可用</div>
      ) : items.length === 0 ? (
        <div className="hint">壁纸库为空，请先在控制台添加并启用</div>
      ) : (
        <>
          <div className="wallpaper-grid">
            {items.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`wallpaper-cell${wallpaper.src === item.url ? ' active' : ''}`}
                title={item.description || item.title}
                onClick={() => apply(item.url)}
              >
                <img src={item.url} alt={item.title} loading="lazy" />
                <span>{item.title || '未命名'}</span>
              </button>
            ))}
          </div>
          <Button style={{ marginTop: 12 }} onClick={() => apply(items[Math.floor(Math.random() * items.length)].url)}>
            随机一张
          </Button>
        </>
      )}
    </div>
  );
}
