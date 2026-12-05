import { Button } from 'antd';
import { useApp } from '../../model/store';
import { sizeToWH } from '../../model/constants';
import type { CardItem } from '../../model/types';
import { toast } from '../../ui/toast';

export function BatchApply() {
  const batch = useApp((s) => s.settings.batch);
  const groups = useApp((s) => s.groups);
  const updateCards = useApp((s) => s.updateCards);
  const setAllShowType = useApp((s) => s.setAllShowType);
  const total = groups.reduce((n, g) => n + g.cards.length, 0);

  const applyBatch = () => {
    const ids = groups.flatMap((g) => g.cards.map((c) => c.id));
    const patch: Partial<CardItem> = {
      showType: batch.showType,
      ...sizeToWH(batch.size),
      // 图标间距（0-40）映射到图标内边距（0-4）
      iconPadding: Math.max(0, Math.min(4, Math.round(batch.iconGap / 10))),
    };
    if (!batch.showDesc) patch.description = '';
    updateCards(ids, patch);
    toast.success(`已应用到 ${ids.length} 张卡片`);
  };

  return (
    <>
      <h4>一键切换全部卡片形态</h4>
      <div className="row">
        <div>
          <div className="label">图片卡片</div>
          <div className="hint">方形图标 + 下方名称（截图里那种）</div>
        </div>
        <Button onClick={() => { setAllShowType('icon'); toast.success(`已把 ${total} 张卡片切换为图片卡片`); }}>
          一键切换为图片卡片
        </Button>
      </div>
      <div className="row">
        <div>
          <div className="label">图文卡片</div>
          <div className="hint">横向图标 + 标题 + 描述</div>
        </div>
        <Button onClick={() => { setAllShowType('icon-h'); toast.success(`已把 ${total} 张卡片切换为图文卡片`); }}>
          一键切换为图文卡片
        </Button>
      </div>

      <h4>按当前批量设置应用</h4>
      <div className="row">
        <div className="label">把上方批量设置应用到全部卡片</div>
        <Button type="primary" onClick={applyBatch}>应用</Button>
      </div>
    </>
  );
}
