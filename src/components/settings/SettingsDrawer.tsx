// 设置抽屉（唯一导航入口）：左侧菜单列 + 右侧面板；点头像直接滑出
import { lazy, Suspense } from 'react';
import { ConfigProvider, Drawer, Menu } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import type { MenuProps } from 'antd';
import {
  UserOutlined, HomeOutlined, ClockCircleOutlined, SearchOutlined,
  AppstoreOutlined, CloudSyncOutlined, InfoCircleOutlined, ShareAltOutlined,
  DashboardOutlined, LayoutOutlined, EyeInvisibleOutlined,
  DatabaseOutlined, RollbackOutlined,
} from '@ant-design/icons';
import { useAuth } from '../../store/auth';
import { ProfilePanel, HomePanel, ClockPanel, SearchPanel, AboutPanel, SyncPanel, SharePanel, LayoutPanel, SimpleModePanel, BackupPanel, ResetPanel } from './panels';
import { glassTheme } from './panels/ui';
import { CardManagerPanel } from './CardManagerPanel';
import { LoginPanel } from './LoginPanel';

// 管理后台仅管理员使用，路由级分割（含 Table/Tabs 等重组件）
const AdminPanel = lazy(() => import('../admin/AdminPanel').then((m) => ({ default: m.AdminPanel })));

export type SettingsTab =
  | 'profile' | 'home' | 'layout' | 'simple' | 'clock' | 'search'
  | 'cards' | 'sync' | 'share' | 'backup' | 'reset' | 'admin' | 'about';

interface Props {
  open: boolean;
  onClose: () => void;
  active: SettingsTab;
  onChange: (tab: SettingsTab) => void;
  /** 卡片管理初始化参数：右键「批量编辑」一步直达（进入批量模式并预选卡片） */
  cardsInit?: { batch?: boolean; selectId?: string } | null;
}

export function SettingsDrawer({ open, onClose, active, onChange, cardsInit }: Props) {
  const { isLogin, isAdmin } = useAuth();

  const items: MenuProps['items'] = [
    { key: 'profile', icon: <UserOutlined />, label: '个人中心' },
    { key: 'home', icon: <HomeOutlined />, label: '主界面' },
    { key: 'layout', icon: <LayoutOutlined />, label: '排版布局' },
    { key: 'simple', icon: <EyeInvisibleOutlined />, label: '简约模式' },
    { key: 'clock', icon: <ClockCircleOutlined />, label: '时间日期' },
    { key: 'search', icon: <SearchOutlined />, label: '搜索栏' },
    { key: 'cards', icon: <AppstoreOutlined />, label: '卡片管理' },
    ...(isLogin ? [{ key: 'sync', icon: <CloudSyncOutlined />, label: '数据同步' }] : []),
    ...(isLogin ? [{ key: 'share', icon: <ShareAltOutlined />, label: '个性分享' }] : []),
    { key: 'backup', icon: <DatabaseOutlined />, label: '迁移备份' },
    { key: 'reset', icon: <RollbackOutlined />, label: '重置回退' },
    ...(isAdmin ? [{ key: 'admin', icon: <DashboardOutlined />, label: '管理后台' }] : []),
    { key: 'about', icon: <InfoCircleOutlined />, label: '关于我们' },
  ];

  return (
    <ConfigProvider locale={zhCN} theme={glassTheme()}>
      <Drawer
        title="设置"
        placement="right"
        width="min(880px, 96vw)"
        open={open}
        onClose={onClose}
        classNames={{
          content:
            'glass-strong overflow-hidden !rounded-l-3xl !border-y-0 !border-r-0 [&_.ant-drawer-title]:text-[15px] [&_.ant-drawer-title]:font-semibold [&_.ant-drawer-title]:text-[color:var(--fg)]',
          header:
            '!mb-0 !border-b !border-[color:var(--glass-border-soft)] !bg-transparent !px-4 !py-3 [&_.ant-drawer-close]:text-[color:var(--fg-muted)] hover:[&_.ant-drawer-close]:text-[color:var(--fg)]',
          body: '!flex !overflow-hidden !p-0',
        }}
      >
        <div className="flex h-full min-h-0 w-full flex-col min-[901px]:flex-row">
          {/* 移动端横向滚动菜单条，≥901px 恢复左侧竖排 */}
          <div className="shrink-0 overflow-x-auto overflow-y-hidden border-b border-[color:var(--glass-border-soft)] px-2 py-2.5 scrollbar-none min-[901px]:w-[196px] min-[901px]:overflow-x-hidden min-[901px]:overflow-y-auto min-[901px]:px-3 min-[901px]:py-5 min-[901px]:border-b-0 min-[901px]:border-r">
            <Menu
              mode="inline"
              selectedKeys={[active]}
              items={items}
              onClick={({ key }) => onChange(key as SettingsTab)}
              style={{ border: 'none', background: 'transparent' }}
              className="w-full !border-none !bg-transparent [&_.ant-menu-item]:text-[13px] [&_.ant-menu-item-selected]:font-semibold max-[900px]:!flex max-[900px]:!w-max max-[900px]:!flex-row max-[900px]:gap-1 max-[900px]:[&_.ant-menu-item]:!m-0 max-[900px]:[&_.ant-menu-item]:!w-auto max-[900px]:[&_.ant-menu-item]:!whitespace-nowrap max-[900px]:[&_.ant-menu-item]:!px-3"
            />
          </div>
          <div className="min-h-0 min-w-0 flex-1 overflow-y-auto px-4 py-4 min-[901px]:px-8 min-[901px]:py-6">
            {active === 'profile' && (isLogin ? <ProfilePanel /> : <LoginPanel />)}
            {active === 'home' && <HomePanel />}
            {active === 'layout' && <LayoutPanel />}
            {active === 'simple' && <SimpleModePanel />}
            {active === 'clock' && <ClockPanel />}
            {active === 'search' && <SearchPanel />}
            {active === 'cards' && <CardManagerPanel initialBatch={cardsInit?.batch} initialSelect={cardsInit?.selectId} />}
            {active === 'sync' && <SyncPanel />}
            {active === 'share' && <SharePanel />}
            {active === 'backup' && <BackupPanel />}
            {active === 'reset' && <ResetPanel />}
            {active === 'admin' && isAdmin && (
              <Suspense fallback={null}>
                <AdminPanel />
              </Suspense>
            )}
            {active === 'about' && <AboutPanel />}
          </div>
        </div>
      </Drawer>
    </ConfigProvider>
  );
}
