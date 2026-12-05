import { Button, Drawer } from 'antd';
import { useApp } from '../model/store';
import { DEFAULT_ICON, DEFAULT_OPEN_TARGET, DEFAULT_SHOW_TYPE } from '../model/constants';
import { WIDGETS, WIDGET_META } from './index';
import { toast } from '../ui/toast';

// 小组件面板：10 个组件独立，互不依赖
export function WidgetPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const addCard = useApp((s) => s.addCard);
  const add = (key: string, label: string) => {
    const meta = WIDGET_META[key];
    addCard({
      type: 'widget', widget: key, label, description: '', link: '', icon: DEFAULT_ICON,
      w: meta?.defaultW ?? 2, h: meta?.defaultH ?? 1, showType: DEFAULT_SHOW_TYPE, openTarget: DEFAULT_OPEN_TARGET,
    });
    toast.success(`已添加「${label}」到首页`);
    onClose();
  };
  return (
    <Drawer title="小组件" placement="left" width={680} open={open} onClose={onClose}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 12 }}>
        {WIDGETS.map(({ key, label, component: C }) => (
          <section key={key} style={{ border: '1px solid #f0f0f0', borderRadius: 10, padding: 12, background: '#fafafa' }}>
            <header style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: 'rgba(0,0,0,.55)' }}>{label}</span>
              <Button size="small" type="link" style={{ marginLeft: 'auto', padding: 0, height: 18 }} onClick={() => add(key, label)}>添加到首页</Button>
            </header>
            <C />
          </section>
        ))}
      </div>
    </Drawer>
  );
}
