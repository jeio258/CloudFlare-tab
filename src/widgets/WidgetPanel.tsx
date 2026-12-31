import { Drawer } from 'antd';
import { AntdTheme } from '../ui/antdTheme';
import { useApp } from '../model/store';
import { CARD_H, CARD_W, DEFAULT_ICON, DEFAULT_OPEN_TARGET } from '../model/constants';
import { WIDGETS } from './index';
import { toast } from '../ui/toast';
import './WidgetPanel.css';

/** 小组件面板预览：与设计稿一致的静态微型预览，整卡点击添加到首页 */
function WidgetPreview({ kind }: { kind: string }) {
  switch (kind) {
    case 'weather':
      return (
        <div className="wp-preview m-weather">
          <div>
            <div className="t">24°</div>
            <div className="mini-muted">北京 · 晴</div>
            <div className="mini-muted">18° ~ 27°</div>
          </div>
          <div className="sun" />
        </div>
      );
    case 'hot':
      return (
        <div className="wp-preview m-hot">
          <div className="r"><span className="rk top">1</span><i style={{ width: '74%' }} /></div>
          <div className="r"><span className="rk top">2</span><i style={{ width: '58%' }} /></div>
          <div className="r"><span className="rk">3</span><i style={{ width: '66%' }} /></div>
          <div className="r"><span className="rk">4</span><i style={{ width: '44%' }} /></div>
        </div>
      );
    case 'yiyin':
      return (
        <div className="wp-preview m-yiyin">
          <div className="q">“须知少年凌云志”</div>
          <div className="mini-line" style={{ width: '78%' }} />
          <div className="mini-line" style={{ width: '52%' }} />
          <div className="src">—— 一言</div>
        </div>
      );
    case 'fx':
      return (
        <div className="wp-preview m-fx">
          <div className="row"><span>USD</span><b>7.2341</b></div>
          <div className="row"><span>EUR</span><b>7.8512</b></div>
          <div className="row"><span>JPY</span><b>4.8126</b></div>
        </div>
      );
    case 'stock':
      return (
        <div className="wp-preview m-stock">
          <div className="mini-muted">上证指数</div>
          <div className="mini-strong">3,345.67</div>
          <div className="chg">+42.18  +1.28%</div>
        </div>
      );
    case 'note':
      return (
        <div className="wp-preview m-note">
          <span className="caret" />
          <div className="l" /><div className="l" /><div className="l" /><div className="l" style={{ width: '64%' }} />
        </div>
      );
    case 'countdown':
      return (
        <div className="wp-preview m-count">
          <div className="mini-muted">距离 项目上线</div>
          <div className="num"><span className="big">12</span><span className="mini-muted">天</span></div>
          <div className="mini-muted">2027-01-12</div>
        </div>
      );
    case 'calendar':
      return (
        <div className="wp-preview m-cal">
          <b>一</b><b>二</b><b>三</b><b>四</b><b>五</b><b>六</b><b>日</b>
          <span /><span /><span className="d">1</span><span className="d">2</span><span className="d">3</span><span className="d">4</span><span className="d">5</span>
          <span className="d">6</span><span className="d">7</span><span className="d">8</span><span className="d">9</span><span className="d">10</span><span className="d">11</span><span className="d">12</span>
          <span className="d">13</span><span className="d">14</span><span className="d">15</span><span className="d on">16</span><span className="d">17</span><span className="d">18</span><span className="d">19</span>
        </div>
      );
    case 'iframe':
      return (
        <div className="wp-preview m-iframe">
          <div className="bar"><span className="dot" /><span className="dot" />example.com</div>
          <div className="page">
            <div className="mini-line" style={{ width: '70%' }} />
            <div className="mini-line" style={{ width: '92%' }} />
            <div className="mini-line" style={{ width: '48%' }} />
          </div>
        </div>
      );
    case 'translate':
      return (
        <div className="wp-preview m-tr">
          <div className="lang"><span>中</span>→<span>英</span></div>
          <div className="mini-line" style={{ width: '68%' }} />
          <div className="out">Search suggestions</div>
        </div>
      );
    default:
      return <div className="wp-preview" />;
  }
}

/** 小组件面板：3 列紧凑卡片，点击整卡/＋ 添加到首页 */
export function WidgetPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const addCard = useApp((s) => s.addCard);
  const add = (key: string, label: string) => {
    addCard({
      type: 'widget', widget: key, label, description: '', link: '', icon: DEFAULT_ICON,
      w: CARD_W, h: CARD_H, openTarget: DEFAULT_OPEN_TARGET,
    });
    toast.success(`已添加「${label}」到首页`);
    onClose();
  };

  const title = (
    <div className="wp-head-copy">
      <div className="wp-title">小组件 <em>{WIDGETS.length}</em></div>
      <div className="wp-sub">点击任意卡片或 ＋ 添加到首页</div>
    </div>
  );

  return (
    <AntdTheme>
      <Drawer
        rootClassName="widget-drawer-root"
        className="widget-drawer"
        title={title}
        placement="left"
        width={600}
        open={open}
        onClose={onClose}
      >
        <div className="wp-grid">
          {WIDGETS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              className="widget-tile"
              onClick={() => add(key, label)}
              aria-label={`添加小组件：${label}`}
            >
              <WidgetPreview kind={key} />
              <div className="wp-foot">
                <span className="wp-name">{label}</span>
                <span className="wp-plus" aria-hidden="true">+</span>
              </div>
            </button>
          ))}
        </div>
        <div className="wp-footnote">
          <span><i className="on" />3 列紧凑卡片</span>
          <span><i />点击整卡 / ＋ 添加到首页</span>
        </div>
      </Drawer>
    </AntdTheme>
  );
}
