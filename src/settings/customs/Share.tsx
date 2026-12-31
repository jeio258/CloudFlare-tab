import { useEffect, useRef } from 'react';
import { Button, Input, Switch } from 'antd';
import { useApp } from '../../model/store';
import { newId } from '../../model/constants';
import { post as apiPost } from '../../api/client';
import { toast } from '../../ui/toast';
import { shareUrl } from '../../shared/paths';

export function Share() {
  const share = useApp((s) => s.settings.share);
  const patch = useApp((s) => s.patchSettings);
  const user = useApp((s) => s.user);
  const url = share.code ? `${location.origin}${shareUrl(share.code)}` : '';

  // 标题/描述/关键词/有话改动后自动同步（800ms 防抖）；开关关闭或未登录时不动
  const syncRef = useRef<number>(0);
  const fields = `${share.title}|${share.description}|${share.keywords}|${share.say}`;
  useEffect(() => {
    if (!user || !share.enabled) return;
    window.clearTimeout(syncRef.current);
    syncRef.current = window.setTimeout(() => {
      void apiPost('/api/share/enable', {
        code: share.code, title: share.title, description: share.description, keywords: share.keywords, say: share.say,
      }).then((r) => {
        if (r.code !== 200) toast.error(r.msg ?? '分享设置同步失败');
      });
    }, 800);
    return () => window.clearTimeout(syncRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fields, share.enabled, share.code, user]);

  const toggle = async (enabled: boolean) => {
    if (!user) {
      toast.warning('需要先登录才能分享');
      return;
    }
    if (!enabled) {
      const r = await apiPost('/api/share/disable');
      if (r.code === 200) {
        patch('share', { enabled: false });
        toast.success('分享已关闭');
      } else toast.error(r.msg ?? '操作失败');
      return;
    }
    const r = await apiPost<{ shareCode: string }>('/api/share/enable', {
      code: share.code, title: share.title, description: share.description, keywords: share.keywords, say: share.say,
    });
    if (r.code === 200) {
      patch('share', { enabled: true, code: r.data.shareCode });
      toast.success('分享已开启');
    } else toast.error(r.msg ?? '操作失败');
  };

  return (
    <>
      <h4>分享页</h4>
      <div className="row"><div className="label">开启分享</div><Switch checked={share.enabled} onChange={toggle} /></div>
      <div className="row">
        <div className="label">分享码</div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Input value={share.code} style={{ width: 200 }} onChange={(e) => patch('share', { code: e.target.value })} />
          <Button onClick={() => patch('share', { code: newId() })}>生成</Button>
        </div>
      </div>
      <div className="row"><div className="label">标题</div><Input style={{ width: 280 }} value={share.title} onChange={(e) => patch('share', { title: e.target.value })} /></div>
      <div className="row"><div className="label">描述</div><Input style={{ width: 280 }} value={share.description} onChange={(e) => patch('share', { description: e.target.value })} /></div>
      <div className="row"><div className="label">关键词</div><Input style={{ width: 280 }} value={share.keywords} onChange={(e) => patch('share', { keywords: e.target.value })} /></div>
      <div className="row"><div className="label">分享有话</div><Input style={{ width: 280 }} value={share.say} onChange={(e) => patch('share', { say: e.target.value })} /></div>
      {url && (
        <div className="row">
          <div className="label">{url}</div>
          <Button onClick={() => { void navigator.clipboard?.writeText(url); toast.success('已复制'); }}>复制链接</Button>
        </div>
      )}
    </>
  );
}
