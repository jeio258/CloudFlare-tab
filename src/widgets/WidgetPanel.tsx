import { Drawer } from 'antd';
import { AntdTheme } from '../ui/antdTheme';
import { useApp } from '../model/store';
import { CARD_H, CARD_W, DEFAULT_ICON, DEFAULT_OPEN_TARGET } from '../model/constants';
import { WIDGETS } from './index';
import { toast } from '../ui/toast';
import './WidgetPanel.css';
import { useIsMobile } from '../lib/useMediaQuery';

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
    case 'todo':
      return (
        <div className="wp-preview m-todo">
          {['完成周报', '买牛奶', '预约体检'].map((text, i) => (
            <div className="r" key={text}>
              <i className={i === 0 ? 'box on' : 'box'}>{i === 0 ? '✓' : ''}</i>
              <span style={{ textDecoration: i === 0 ? 'line-through' : 'none', opacity: i === 0 ? 0.5 : 1 }}>{text}</span>
            </div>
          ))}
        </div>
      );
    case 'pomodoro':
      return (
        <div className="wp-preview m-pomo">
          <div className="ring"><span>25:00</span></div>
          <div className="mini-muted" style={{ textAlign: 'center' }}>专注 · 番茄钟</div>
        </div>
      );
    case 'worldclock':
      return (
        <div className="wp-preview m-world">
          <div className="r"><span>北京</span><b>09:30</b></div>
          <div className="r"><span>东京</span><b>10:30</b></div>
          <div className="r"><span>伦敦</span><b>02:30</b></div>
        </div>
      );
    case 'analogclock':
      return (
        <div className="wp-preview m-analog">
          <span className="mini-clock"><i className="h" /><i className="m" /><i className="s" /></span>
        </div>
      );
    case 'progress':
      return (
        <div className="wp-preview m-progress">
          <div className="row"><span>2026 年</span><b>86%</b></div>
          <div className="bar"><i style={{ width: '86%' }} /></div>
          <div className="row"><span>本月</span><b>52%</b></div>
          <div className="bar"><i style={{ width: '52%' }} /></div>
          <div className="row"><span>本周</span><b>64%</b></div>
          <div className="bar"><i style={{ width: '64%' }} /></div>
        </div>
      );
    case 'poem':
      return (
        <div className="wp-preview m-yiyin">
          <div className="q">“春眠不觉晓，处处闻啼鸟”</div>
          <div className="mini-line" style={{ width: '70%' }} />
          <div className="src">—— 孟浩然《春晓》</div>
        </div>
      );
    case 'calculator':
      return (
        <div className="wp-preview m-calc">
          <div className="mini-muted">12 × 8</div>
          <div className="mini-strong" style={{ fontSize: 16, lineHeight: '18px' }}>= 96</div>
          <div className="keys"><i>7</i><i>8</i><i>9</i><i>÷</i></div>
        </div>
      );
    case 'unitconvert':
      return (
        <div className="wp-preview m-unit">
          <div className="row"><span>1 km</span><b>0.6214 mi</b></div>
          <div className="row"><span>25 °C</span><b>77 °F</b></div>
          <div className="row"><span>1 GB</span><b>1024 MB</b></div>
        </div>
      );
    case 'datecalc':
      return (
        <div className="wp-preview m-date">
          <div className="pill">2027-01-01</div>
          <div className="pill">2027-01-31</div>
          <div className="mini-strong" style={{ textAlign: 'center' }}>相差 30 天</div>
        </div>
      );
    case 'qrcode':
      return (
        <div className="wp-preview m-qr">
          <span className="qr-box" />
          <span className="mini-muted">输入内容生成</span>
        </div>
      );
    case 'passwordgen':
      return (
        <div className="wp-preview m-pass">
          <div className="code">k9#TzQ2@mX7pL4vR</div>
          <div className="mini-muted">16 位强密码</div>
        </div>
      );
    default:
      return <div className="wp-preview" />;
  }
}

/** 小组件面板：3 列紧凑卡片，点击整卡/＋ 添加到首页 */
export function WidgetPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const mobile = useIsMobile();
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
        rootClassName={`widget-drawer-root${mobile ? ' is-mobile' : ''}`}
        className="widget-drawer"
        title={title}
        placement={mobile ? 'bottom' : 'left'}
        width={mobile ? undefined : 600}
        height={mobile ? 'calc(100dvh - 56px)' : undefined}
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
