// 管理后台入口：只做 tabs 组装，分区见 ./sections（全部走 console/* API）
import { ConfigProvider, Tabs } from 'antd';
import type { ThemeConfig } from 'antd';
import { glassTheme } from '../settings/panels/ui';
import { DashboardSection } from './sections/DashboardSection';
import { UserSection } from './sections/UserSection';
import { NoticeSection } from './sections/NoticeSection';
import { DefaultHomeSection } from './sections/DefaultHomeSection';

// 后台以表格/标签页为主，补一层组件级令牌让表格贴合玻璃面板
function adminTheme(): ThemeConfig {
  const base = glassTheme();
  return {
    ...base,
    components: {
      ...(base.components || {}),
      Tabs: {
        itemColor: 'var(--fg-muted)',
        itemHoverColor: 'var(--fg)',
        itemSelectedColor: 'var(--fg)',
        itemActiveColor: 'var(--fg)',
        inkBarColor: 'var(--accent)',
        titleFontSize: 13,
      },
      Table: {
        headerBg: 'transparent',
        headerColor: 'var(--fg-muted)',
        headerSplitColor: 'transparent',
        headerBorderRadius: 10,
        borderColor: 'var(--glass-border-soft)',
        rowHoverBg: 'var(--glass-bg-hover)',
        rowSelectedBg: 'var(--accent-weak)',
        rowSelectedHoverBg: 'var(--glass-bg-hover)',
        footerBg: 'transparent',
        cellPaddingBlockMD: 12,
        cellPaddingInlineMD: 12,
        cellFontSizeMD: 13,
      },
      Pagination: {
        itemBg: 'transparent',
        itemActiveBg: 'var(--accent-weak)',
        itemLinkBg: 'transparent',
      },
    },
  };
}

export function AdminPanel() {
  return (
    <ConfigProvider theme={adminTheme()}>
      <Tabs
        items={[
          { key: 'dashboard', label: '仪表盘', children: <DashboardSection /> },
          { key: 'users', label: '用户管理', children: <UserSection /> },
          { key: 'notices', label: '公告管理', children: <NoticeSection /> },
          { key: 'default', label: '默认主页', children: <DefaultHomeSection /> },
        ]}
      />
    </ConfigProvider>
  );
}
