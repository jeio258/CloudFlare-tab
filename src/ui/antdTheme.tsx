import type { ReactNode } from 'react';
import { ConfigProvider } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import type { ThemeConfig } from 'antd';

/** 全站 antd 主题：与首页玻璃风格统一的主色、圆角与字号 */
export const antdTheme: ThemeConfig = {
  token: {
    colorPrimary: '#4f6ef7',
    colorInfo: '#4f6ef7',
    colorSuccess: '#1f9d6b',
    colorWarning: '#c27c0e',
    colorError: '#d9453d',
    colorText: '#1c2434',
    colorTextSecondary: 'rgb(28 36 52 / 62%)',
    colorBorder: '#e3e8f0',
    colorBorderSecondary: '#eef1f6',
    colorBgLayout: '#f4f6fb',
    borderRadius: 8,
    borderRadiusLG: 12,
    controlHeight: 30,
    fontSize: 12.5,
    fontFamily: 'inherit',
  },
};

export function AntdTheme({ children }: { children: ReactNode }) {
  return <ConfigProvider locale={zhCN} theme={antdTheme}>{children}</ConfigProvider>;
}
