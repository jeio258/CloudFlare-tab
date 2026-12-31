import { useMemo, useState } from 'react';
import { Alert, Button, Input, Layout, Menu, Segmented, Typography } from 'antd';
import { useApp } from '../model/store';
import { CONSOLE_GROUPS, CONSOLE_PAGES } from './menus';
import { isReviewPage, isSettingsPage } from './meta';
import { useConsoleData } from './useConsoleData';
import { RowActions } from './RowActions';
import { FieldModal, type ModalField } from './forms';
import {
  BackupView, CrudToolbar, DashboardView, DataTable, FeaturesView, LinksView, MailView, PagesView, SettingsForm, toolbarStyle,
} from './views';
import { get as apiGet, post } from '../api/client';
import { toast } from '../ui/toast';
import { usePending } from '../ui/usePending';
import { API } from './api';

const { Sider, Header, Content } = Layout;

const REVIEW_STATUS_OPTIONS = [
  { label: '全部', value: '' },
  { label: '待审核', value: '0' },
  { label: '已通过', value: '1' },
  { label: '已驳回', value: '2' },
];

export function ConsolePage() {
  const user = useApp((s) => s.user);
  const token = useApp((s) => s.token);
  const [active, setActive] = useState('dashboard');
  const [keyword, setKeyword] = useState('');
  const [reviewStatus, setReviewStatus] = useState('');
  const [draft, setDraft] = useState<Record<string, unknown>>({});
  const [creatingUser, setCreatingUser] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const page = useMemo(() => CONSOLE_PAGES.find((p) => p.key === active) ?? CONSOLE_PAGES[0], [active]);
  const { stats, rows, cfg, loading, setCfg, reload } = useConsoleData(page, keyword, reviewStatus);
  const { pending, busy, run } = usePending();

  if (!token || !user) {
    return (
      <div className="console-gate" style={{ padding: 48, display: 'flex', justifyContent: 'center' }}>
        <Alert type="warning" showIcon message="需要管理员登录" description="请返回主页，点击右上角头像登录后再进入控制台。"
          action={<Button type="primary" onClick={() => (location.href = '/')}>返回主页</Button>} />
      </div>
    );
  }
  if (user.userType !== 1) {
    return (
      <div className="console-gate" style={{ padding: 48, display: 'flex', justifyContent: 'center' }}>
        <Alert type="error" showIcon message="无权限" description="当前账号不是管理员。"
          action={<Button onClick={() => (location.href = '/')}>返回主页</Button>} />
      </div>
    );
  }

  const menuItems = CONSOLE_GROUPS.map((g) => ({
    key: g,
    label: g,
    type: 'group' as const,
    children: CONSOLE_PAGES.filter((p) => p.group === g).map((p) => ({ key: p.key, label: p.label })),
  }));

  /** 保存配置并回读：成功后 reload 从服务端取回最新值 */
  const saveSettings = (value: Record<string, unknown>, okMsg = '已保存') =>
    run('save', () => post(API.settings, { key: page.key, value }).then((r) => {
      if (r.code === 200) { toast.success(okMsg); reload(); } else toast.error(r.msg ?? '保存失败');
    }));

  const renderToolbar = () => {
    if (page.mode === 'crud') {
      return (
        <>
          {isReviewPage(page.key) ? (
            <div style={{ ...toolbarStyle, alignItems: 'center', gap: 12 }}>
              <span style={{ color: 'rgba(0,0,0,.65)', fontSize: 13 }}>审核状态</span>
              <Segmented options={REVIEW_STATUS_OPTIONS} value={reviewStatus} onChange={(v) => setReviewStatus(String(v))} />
            </div>
          ) : null}
          {page.filters?.length ? (
            <div style={toolbarStyle}>
              <Input placeholder={page.filters.join(' / ')} value={keyword} onChange={(e) => setKeyword(e.target.value)} allowClear style={{ width: 280 }} />
              <Button type="primary" onClick={reload}>查询</Button>
              <Button onClick={() => setKeyword('')}>重置</Button>
            </div>
          ) : null}
          
          <CrudToolbar
            page={page}
            draft={draft}
            onDraft={setDraft}
            onAdd={() => run('add', () => post(API.crud, { table: page.table, action: 'add', ...draft }).then((r) => {
              if (r.code === 200) { toast.success('已新增'); setDraft({}); reload(); } else toast.error(r.msg ?? '新增失败');
            }))}
          />
        </>
      );
    }
    if (page.mode === 'users') {
      return (
        <div style={toolbarStyle}>
          <Input placeholder="用户名 / 邮箱 / 手机号" value={keyword} onChange={(e) => setKeyword(e.target.value)} allowClear style={{ width: 260 }} />
          <Button type="primary" onClick={reload}>查询</Button>
          <Button onClick={() => setKeyword('')}>重置</Button>
          <Button onClick={() => setCreatingUser(true)}>{page.addLabel ?? '新增用户'}</Button>
          <UserCreateModal open={creatingUser} onClose={() => setCreatingUser(false)} onCreated={reload} />
        </div>
      );
    }
    if (page.mode === 'notice') {
      return <NoticeCreate onCreated={reload} />;
    }
    if (page.mode === 'defaultData') {
      return (
        <div style={toolbarStyle}>
          <Button loading={pending === 'save-default'} disabled={busy}
            onClick={() => void run('save-default', () => post(API.defaultData, { action: 'save', data: { groups: useApp.getState().groups, settings: useApp.getState().settings } }).then((r) => { toast[r.code === 200 ? 'success' : 'error'](r.code === 200 ? '已保存为默认主页' : r.msg ?? '失败'); reload(); }))}>
            把当前主页保存为默认
          </Button>
          <Button loading={pending === 'clear'} disabled={busy}
            onClick={() => void run('clear', () => post(API.defaultData, { action: 'clear' }).then((r) => { toast[r.code === 200 ? 'success' : 'error'](r.code === 200 ? '已清理（保留最近 10 条）' : r.msg ?? '失败'); reload(); }))}>清理数据（只保留 10 条）</Button>
        </div>
      );
    }
    return null;
  };

  const renderBody = () => {
    if (page.mode === 'stats') return <DashboardView stats={stats} />;
    if (isSettingsPage(page.key)) {
      if (page.key === 'pages') {
        return <PagesView cfg={cfg} onChange={setCfg} onSave={() => saveSettings({ ...cfg }, '自定义页面已保存')} />;
      }
      if (page.key === 'features') {
        return <FeaturesView cfg={cfg} onChange={setCfg} onSave={() => saveSettings({ ...cfg }, '功能配置已保存')} />;
      }
      if (page.key === 'links') {
        return <LinksView cfg={cfg} onChange={setCfg} onSave={() => saveSettings({ ...cfg }, '底部链接已保存')} />;
      }
      if (page.key === 'mail') {
        return <MailView cfg={cfg} onChange={setCfg}
          onSave={() => saveSettings({ ...cfg }, '邮件配置已保存')}
          onDelete={() => saveSettings({}, '邮件配置已删除')} />;
      }
      return (
        <SettingsForm
          page={page}
          cfg={cfg}
          onChange={setCfg}
          onSave={() => saveSettings({ ...cfg })}
        />
      );
    }
    if (page.mode === 'backup') {
      return (
        <BackupView
          onExport={async () => {
            const r = await apiGet<{ version: number; exportedAt: string; tables: Record<string, unknown[]> }>(API.backup);
            if (r.code !== 200) return toast.error(r.msg ?? '导出失败');
            const blob = new Blob([JSON.stringify(r.data, null, 2)], { type: 'application/json' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = `cloudflare-tab-backup-${new Date().toISOString().slice(0, 19)}.json`;
            a.click();
            URL.revokeObjectURL(a.href);
            toast.success('已导出');
          }}
        />
      );
    }
    return (
      <DataTable
        page={page}
        rows={rows}
        loading={loading}
        renderActions={(page.columns ?? []).some((c) => c.key === 'actions') ? (row) => <RowActions page={page} row={row} reload={reload} /> : undefined}
      />
    );
  };

  return (
    <Layout className="console-layout" style={{ minHeight: '100vh', background: '#f4f6fb' }}>
      {menuOpen && <button type="button" className="console-sider-mask" aria-label="关闭菜单" onClick={() => setMenuOpen(false)} />}
      <Sider className={`console-sider${menuOpen ? ' open' : ''}`} width={188} theme="light" style={{ borderRight: '1px solid #e7eaf1' }}>
        <div style={{ height: 46, display: 'flex', alignItems: 'center', padding: '0 14px', fontWeight: 700, fontSize: 13 }}>管理后台</div>
        <Menu mode="inline" selectedKeys={[active]} items={menuItems}
          onClick={(e) => { setActive(e.key); setKeyword(''); setReviewStatus(''); setDraft({}); setMenuOpen(false); }}
          style={{ borderInlineEnd: 0 }} />
      </Sider>
      <Layout className="console-main">
        <Header className="console-header" style={{ background: '#fff', padding: '0 16px', height: 46, lineHeight: '46px', display: 'flex', alignItems: 'center', gap: 8, borderBottom: '1px solid #e7eaf1' }}>
          <button type="button" className="console-menu-btn" aria-label="打开导航菜单" onClick={() => setMenuOpen((v) => !v)}>☰</button>
          <Typography.Text strong className="console-title">{page.label}</Typography.Text>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
            <Button size="small" onClick={reload}>刷新</Button>
            <Button size="small" onClick={() => (location.href = '/')}>返回主页</Button>
          </div>
        </Header>
        <Content className="console-content" style={{ padding: '14px 18px', maxWidth: 1040, width: '100%', margin: '0 auto' }}>
          <div className="console-toolbar-host">{renderToolbar()}</div>
          {renderBody()}
        </Content>
      </Layout>
    </Layout>
  );
}

function NoticeCreate({ onCreated }: { onCreated: () => void }) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  return (
    <div style={toolbarStyle}>
      <Input placeholder="公告标题" value={title} onChange={(e) => setTitle(e.target.value)} style={{ width: 220 }} />
      <Input placeholder="公告内容" value={content} onChange={(e) => setContent(e.target.value)} style={{ width: 320 }} />
      <Button type="primary" onClick={() => post(API.notice, { action: 'add', title, content }).then((r) => {
        if (r.code === 200) { toast.success('已创建，点“发布”上线'); setTitle(''); setContent(''); onCreated(); } else toast.error(r.msg ?? '创建失败');
      })}>新增公告</Button>
    </div>
  );
}

const USER_FIELDS: ModalField[] = [
  { name: 'username', label: '用户名', required: true, placeholder: '字母开头，3-20 位' },
  { name: 'password', label: '密码', type: 'password', required: true, placeholder: '6-32 位' },
  { name: 'nickname', label: '昵称' },
  { name: 'email', label: '邮箱' },
  { name: 'phone', label: '手机号' },
  { name: 'role', label: '角色', type: 'select', options: [{ label: '普通用户', value: 'user' }, { label: '管理员', value: 'admin' }] },
];

function UserCreateModal({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: () => void }) {
  const [saving, setSaving] = useState(false);
  const submit = (values: Record<string, unknown>) => {
    setSaving(true);
    void post(API.user, { action: 'add', ...values })
      .then((r) => {
        if (r.code === 200) { toast.success('用户已创建'); onClose(); onCreated(); }
        else toast.error(r.msg ?? '创建失败');
      })
      .finally(() => setSaving(false));
  };
  return (
    <FieldModal open={open} title="新建用户" fields={USER_FIELDS}
      initialValues={{ role: 'user' }} onCancel={onClose} onSubmit={submit} confirmLoading={saving} />
  );
}
