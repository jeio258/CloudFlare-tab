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
];
