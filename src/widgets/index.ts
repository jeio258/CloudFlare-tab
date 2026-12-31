import type { ComponentType } from 'react';
import { Weather } from './Weather';
import { Hot } from './Hot';
import { Yiyin } from './Yiyin';
import { Fx } from './Fx';
import { Stock } from './Stock';
import { Note } from './Note';
import { Countdown } from './Countdown';
import { Calendar } from './Calendar';
import { Iframe } from './Iframe';
import { Translate } from './Translate';
import { Todo } from './Todo';
import { Pomodoro } from './Pomodoro';
import { WorldClock } from './WorldClock';
import { AnalogClock } from './AnalogClock';
import { Progress } from './Progress';
import { Poem } from './Poem';
import { Calculator } from './Calculator';
import { UnitConvert } from './UnitConvert';
import { DateCalc } from './DateCalc';
import { QrCode } from './QrCode';
import { PasswordGen } from './PasswordGen';

export interface WidgetEntry {
  key: string;
  label: string;
  component: ComponentType;
}

export const WIDGETS: WidgetEntry[] = [
  { key: 'weather', label: '天气', component: Weather },
  { key: 'hot', label: '热榜', component: Hot },
  { key: 'yiyin', label: '一言', component: Yiyin },
  { key: 'fx', label: '汇率', component: Fx },
  { key: 'stock', label: '股票', component: Stock },
  { key: 'note', label: '便签', component: Note },
  { key: 'countdown', label: '倒计时', component: Countdown },
  { key: 'calendar', label: '日历', component: Calendar },
  { key: 'iframe', label: '网页', component: Iframe },
  { key: 'translate', label: '翻译', component: Translate },
  { key: 'todo', label: '待办清单', component: Todo },
  { key: 'pomodoro', label: '番茄钟', component: Pomodoro },
  { key: 'worldclock', label: '世界时钟', component: WorldClock },
  { key: 'analogclock', label: '模拟时钟', component: AnalogClock },
  { key: 'progress', label: '时间进度', component: Progress },
  { key: 'poem', label: '每日诗词', component: Poem },
  { key: 'calculator', label: '计算器', component: Calculator },
  { key: 'unitconvert', label: '单位换算', component: UnitConvert },
  { key: 'datecalc', label: '日期计算', component: DateCalc },
  { key: 'qrcode', label: '二维码', component: QrCode },
  { key: 'passwordgen', label: '随机密码', component: PasswordGen },
];
