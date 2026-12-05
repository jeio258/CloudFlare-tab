import { Button, Popconfirm } from 'antd';
import { useApp } from '../../model/store';
import { DEFAULT_SHOW_TYPE } from '../../model/constants';
import { toast } from '../../ui/toast';
import { clearCloud } from '../../api/cloud';

export function Reset() {
  const reset = useApp((s) => s.reset);
  const user = useApp((s) => s.user);
  const groups = useApp((s) => s.groups);
  const updateCards = useApp((s) => s.updateCards);

  const cloudReset = async () => {
    if (!user) {
      toast.warning('未登录，无法执行云端重置');
      return;
    }
    const r = await clearCloud();
    toast[r.code === 200 ? 'success' : 'error'](r.code === 200 ? '已用空数据覆盖云端' : r.msg ?? '云端重置失败');
  };

  const batchReset = () => {
    const ids = groups.flatMap((g) => g.cards.map((c) => c.id));
    if (!ids.length) {
      toast.warning('当前没有卡片');
      return;
    }
    updateCards(ids, {
      type: 'link',
      showType: DEFAULT_SHOW_TYPE,
      h: 1,
      backgroundColor: undefined,
      fontColor: undefined,
      iconPadding: undefined,
      openTarget: 'global',
      children: undefined,
    });
    toast.success(`已批量重置 ${ids.length} 张卡片的样式`);
  };

  return (
    <>
      <h4>重置</h4>
      <div className="row">
        <div><div className="label">本地重置</div><div className="hint">恢复默认分组与全部设置</div></div>
        <Popconfirm title="确认重置本地数据？" onConfirm={() => { reset(); toast.success('已重置本地数据'); }}>
          <Button danger>本地重置</Button>
        </Popconfirm>
      </div>
      <div className="row">
        <div><div className="label">云端重置</div><div className="hint">调用 /api/user/push 用空数据覆盖云端；未登录会提示</div></div>
        <Button onClick={() => { void cloudReset(); }}>云端重置</Button>
      </div>
      <div className="row">
        <div><div className="label">批量重置</div><div className="hint">把全部卡片恢复为默认样式，保留链接与分组</div></div>
        <Popconfirm title="确认批量重置全部卡片样式？" onConfirm={batchReset}>
          <Button>批量重置</Button>
        </Popconfirm>
      </div>
    </>
  );
}
