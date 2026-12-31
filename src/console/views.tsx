import { useState, type CSSProperties } from 'react';
import { Button, Input, InputNumber, Modal, Popconfirm, Select, Table, Tag } from 'antd';
import type { ConsolePage } from './menus';
import { formFieldsOf, isReviewPage, statusOf } from './meta';
import { columnLabel } from '../shared/tables';
import { post } from '../api/client';
import { toast } from '../ui/toast';
import { API } from './api';

type Row = Record<string, unknown>;
type Cfg = Record<string, unknown>;

/** 控制台统一面板/工具栏样式：避免各页面各写一份内联样式 */
export const panelStyle: CSSProperties = { background: '#fff', border: '1px solid #e7eaf1', borderRadius: 12, padding: 14 };
export const toolbarStyle: CSSProperties = { background: '#fff', borderRadius: 8, padding: 16, marginBottom: 16, display: 'flex', gap: 8 };
const statCardStyle: CSSProperties = { ...panelStyle, padding: '12px 14px' };

export function DashboardView({ stats }: { stats: Record<string, number> | null }) {
  const cells: Array<[string, string]> = [
    ['用户总数', 'total_users'], ['今日新增', 'new_users_today'],
    ['分享数', 'total_user_shares'],
  ];
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12 }}>
      {cells.map(([label, key]) => (
        <div key={key} style={statCardStyle}>
          <div style={{ color: 'rgba(28,36,52,.55)', fontSize: 11.5 }}>{label}</div>
          <div style={{ fontSize: 23, fontWeight: 700, letterSpacing: '-.02em', marginTop: 5 }}>{stats ? Number(stats[key] ?? 0) : '—'}</div>
        </div>
      ))}
    </div>
  );
}

export function SettingsForm({ page, cfg, onChange, onSave }: {
  page: ConsolePage;
  cfg: Cfg;
  onChange: (next: Cfg) => void;
  onSave: () => void;
}) {
  return (
    <div style={panelStyle}>
      {(page.form ?? []).map((f) => (
        <div key={f} style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: '10px 0', borderBottom: '1px solid #fafafa' }}>
          <span style={{ width: 220, color: 'rgba(0,0,0,.72)', fontSize: 13, lineHeight: '32px' }}>{f}</span>
          {f.includes('内容')
            ? <Input.TextArea rows={3} style={{ maxWidth: 460 }} value={String(cfg[f] ?? '')} onChange={(e) => onChange({ ...cfg, [f]: e.target.value })} />
            : <Input style={{ maxWidth: 460 }} value={String(cfg[f] ?? '')} onChange={(e) => onChange({ ...cfg, [f]: e.target.value })} />}
        </div>
      ))}
      <Button type="primary" style={{ marginTop: 16 }} onClick={onSave}>保存配置</Button>
    </div>
  );
}

interface PageItem { slug: string; title: string; content: string }

/** 自定义页面编辑：路径用于 /p/:slug，内容为纯文本 */
export function PagesView({ cfg, onChange, onSave }: { cfg: Cfg; onChange: (next: Cfg) => void; onSave: () => void }) {
  const pages = (Array.isArray(cfg.pages) ? cfg.pages : []) as PageItem[];
  const patch = (index: number, part: Partial<PageItem>) =>
    onChange({ ...cfg, pages: pages.map((p, i) => (i === index ? { ...p, ...part } : p)) });
  const add = () => onChange({ ...cfg, pages: [...pages, { slug: '', title: '', content: '' }] });
  const remove = (index: number) => onChange({ ...cfg, pages: pages.filter((_, i) => i !== index) });

  return (
    <div style={panelStyle}>
      <div style={{ color: 'rgba(0,0,0,.45)', fontSize: 13, marginBottom: 12 }}>
        保存后可通过 <code>/p/页面路径</code> 访问；路径只允许字母、数字、下划线和短横线
      </div>
      {pages.map((p, i) => (
        <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '12px 0', borderBottom: '1px solid #f5f5f5' }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <Input placeholder="页面路径（如 about）" style={{ width: 220 }} value={p.slug}
              onChange={(e) => patch(i, { slug: e.target.value.replace(/[^\w-]/g, '') })} />
            <Input placeholder="页面标题" style={{ width: 260 }} value={p.title} onChange={(e) => patch(i, { title: e.target.value })} />
            <Button danger onClick={() => remove(i)}>删除</Button>
          </div>
          <Input.TextArea rows={3} placeholder="页面内容（纯文本）" value={p.content} onChange={(e) => patch(i, { content: e.target.value })} />
        </div>
      ))}
      <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
        <Button onClick={add}>添加页面</Button>
        <Button type="primary" onClick={onSave}>提交</Button>
      </div>
    </div>
  );
}

/** 功能配置：只保留真正生效的开关 */
export function FeaturesView({ cfg, onChange, onSave }: { cfg: Cfg; onChange: (next: Cfg) => void; onSave: () => void }) {
  const register = String(cfg['用户注册服务'] ?? '开启') === '关闭' ? '关闭' : '开启';
  return (
    <div style={panelStyle}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '6px 0' }}>
        <span style={{ width: 220, fontSize: 13, color: 'rgba(0,0,0,.72)' }}>用户注册服务</span>
        <Select style={{ width: 160 }} value={register} onChange={(v) => onChange({ ...cfg, 用户注册服务: v })}
          options={[{ value: '开启', label: '开启' }, { value: '关闭', label: '关闭' }]} />
        <span style={{ fontSize: 12, color: 'rgba(0,0,0,.45)' }}>关闭后前台注册接口直接拒绝</span>
      </div>
      <Button type="primary" style={{ marginTop: 16 }} onClick={onSave}>保存配置</Button>
    </div>
  );
}

interface LinkItem { name: string; url: string; icon: string; sort: number }

export function LinksView({ cfg, onChange, onSave }: { cfg: Cfg; onChange: (next: Cfg) => void; onSave: () => void }) {
  const links = (Array.isArray(cfg.links) ? cfg.links : []) as LinkItem[];
  const patch = (index: number, part: Partial<LinkItem>) =>
    onChange({ ...cfg, links: links.map((l, i) => (i === index ? { ...l, ...part } : l)) });
  const add = () => onChange({ ...cfg, links: [...links, { name: '', url: '', icon: '', sort: links.length }] });
  const remove = (index: number) => onChange({ ...cfg, links: links.filter((_, i) => i !== index) });

  return (
    <div style={panelStyle}>
      <div style={{ color: 'rgba(0,0,0,.45)', fontSize: 13, marginBottom: 12 }}>保存后前台页脚展示，按排序值从小到大排列</div>
      {links.map((l, i) => (
        <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
          <Input placeholder="链接名称" style={{ width: 180 }} value={l.name} onChange={(e) => patch(i, { name: e.target.value })} />
          <Input placeholder="链接地址" style={{ width: 300 }} value={l.url} onChange={(e) => patch(i, { url: e.target.value })} />
          <Input placeholder="图标地址" style={{ width: 220 }} value={l.icon} onChange={(e) => patch(i, { icon: e.target.value })} />
          <InputNumber placeholder="排序" style={{ width: 100 }} value={l.sort} onChange={(v) => patch(i, { sort: Number(v ?? 0) })} />
          <Button danger onClick={() => remove(i)}>删除</Button>
        </div>
      ))}
      <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
        <Button onClick={add}>添加链接</Button>
        <Button type="primary" onClick={onSave}>提交</Button>
      </div>
    </div>
  );
}

export function MailView({ cfg, onChange, onSave, onDelete }: {
  cfg: Cfg;
  onChange: (next: Cfg) => void;
  onSave: () => void;
  onDelete: () => void;
}) {
  const [testing, setTesting] = useState(false);
  const [recipient, setRecipient] = useState('');
  const test = async () => {
    if (!recipient.trim()) return toast.error('请填写测试收件邮箱');
    setTesting(true);
    const r = await post(API.mailTest, { recipient: recipient.trim() });
    setTesting(false);
    if (r.code === 200) toast.success(r.msg ?? '测试邮件已发送');
    else toast.error(r.msg ?? '测试发送失败');
  };

  return (
    <div style={panelStyle}>
      <div style={{ color: 'rgba(0,0,0,.45)', fontSize: 13, marginBottom: 12 }}>支持 Resend / MailChannels，保存后注册验证码与找回密码将使用该配置</div>
      {['供应商', 'API Key', '发件人'].map((f) => (
        <div key={f} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid #fafafa' }}>
          <span style={{ width: 220, color: 'rgba(0,0,0,.72)', fontSize: 13 }}>{f}</span>
          <Input
            style={{ maxWidth: 460 }}
            placeholder={f === '供应商' ? 'Resend / MailChannels' : f === '发件人' ? 'noreply@example.com' : ''}
            value={String(cfg[f] ?? '')}
            onChange={(e) => onChange({ ...cfg, [f]: e.target.value })}
          />
        </div>
      ))}
      <div style={{ display: 'flex', gap: 8, marginTop: 16, flexWrap: 'wrap' }}>
        <Button type="primary" onClick={onSave}>保存配置</Button>
        <Popconfirm title="确定删除邮件配置？" onConfirm={onDelete}>
          <Button danger>删除配置</Button>
        </Popconfirm>
        <Button onClick={() => setTesting(true)}>测试发送</Button>
      </div>
      <Modal open={testing} title="测试发送" onCancel={() => setTesting(false)} onOk={test} okText="发送" confirmLoading={testing} destroyOnHidden>
        <Input placeholder="测试收件邮箱" value={recipient} onChange={(e) => setRecipient(e.target.value)} style={{ marginTop: 12 }} />
      </Modal>
    </div>
  );
}

export function CrudToolbar({ page, draft, onDraft, onAdd }: {
  page: ConsolePage;
  draft: Record<string, unknown>;
  onDraft: (next: Record<string, unknown>) => void;
  onAdd: () => void;
}) {
  const fields = formFieldsOf(page.table);
  const canAdd = fields.length > 0 && Boolean(page.addLabel);
  if (!canAdd) return null;
  return (
    <div style={{ ...panelStyle, marginBottom: 12, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      {fields.map((f) => (
        <Input
          key={f}
          placeholder={columnLabel(page.table, f)}
          style={{ width: 180 }}
          value={String(draft[f] ?? '')}
          onChange={(e) => onDraft({ ...draft, [f]: e.target.value })}
        />
      ))}
      <Button type="primary" onClick={onAdd}>{page.addLabel ?? '新增'}</Button>
    </div>
  );
}

export function BackupView({ onExport }: { onExport: () => void }) {
  return (
    <div style={panelStyle}>
      <Button type="primary" onClick={onExport}>导出全站备份</Button>
      <div style={{ marginTop: 16 }}>
        <input
          type="file"
          accept="application/json"
          style={{ display: 'none' }}
          id="backup-file"
          onChange={async (e) => {
            const el = e.currentTarget;
            const f = el.files?.[0];
            el.value = '';
            if (!f) return;
            try {
              const data = JSON.parse(await f.text());
              const { post: postJson } = await import('../api/client');
              const r = await postJson<{ restored: number }>(API.backup, data);
              toast[r.code === 200 ? 'success' : 'error'](r.code === 200 ? `已恢复 ${r.data.restored} 条记录` : r.msg ?? '恢复失败');
            } catch { toast.error('文件格式不正确'); }
          }}
        />
        <Button onClick={() => (document.getElementById('backup-file') as HTMLInputElement | null)?.click()}>
          选择备份文件恢复
        </Button>
      </div>
    </div>
  );
}

/** 时间列：key 即行字段名（registerTime 来自 userInfo，其余为表内 ISO 字符串） */
const DATE_KEYS = new Set(['registerTime', 'created_at', 'updated_at', 'submitted_at']);

export function DataTable({ page, rows, loading, renderActions }: {
  page: ConsolePage;
  rows: Row[];
  loading: boolean;
  renderActions?: (row: Row) => React.ReactNode;
}) {
  const review = isReviewPage(page.key);
  const columns = (page.columns ?? []).map((col) => ({
    title: col.label,
    key: col.key,
    render: (_: unknown, r: Row) => {
      if (col.key === 'actions') return renderActions?.(r) ?? null;
      if (col.key === 'userType') return <Tag color={Number(r.userType) === 1 ? 'gold' : 'default'}>{Number(r.userType) === 1 ? '管理员' : '普通'}</Tag>;
      if (col.key === 'status' || col.key === 'enabled') {
        const v = statusOf(r);
        const text = v === 1 ? (review ? '已通过' : '启用') : v === 2 ? '已驳回' : (review ? '待审核' : '停用');
        const color = v === 1 ? 'green' : v === 2 ? 'red' : 'default';
        return <Tag color={color}>{text}</Tag>;
      }
      if (col.key === 'preview') {
        const u = String(r.url ?? '');
        return u.startsWith('http')
          ? <img src={u} alt="" style={{ height: 32, width: 48, objectFit: 'cover', borderRadius: 4 }} />
          : '—';
      }
      if (col.key === 'sex') {
        const sex = Number(r.sex ?? 0);
        return ['保密', '男', '女'][sex] ?? '保密';
      }
      const v = r[col.key];
      if (v === undefined || v === null || v === '') return '—';
      // 时间列统一显示成本地时间，避免直接暴露 ISO 字符串
      if (DATE_KEYS.has(col.key)) {
        const at = new Date(String(v));
        return Number.isNaN(at.getTime()) ? String(v) : at.toLocaleString('zh-CN', { hour12: false });
      }
      return String(v).slice(0, 60);
    },
  }));
  return (
    <div style={{ ...panelStyle, padding: 6 }}>
      <Table
        size="small"
        rowKey={(r) => String(r.id ?? r.user_id ?? r.userId ?? Math.random())}
        loading={loading}
        dataSource={rows}
        columns={columns}
        scroll={{ x: 'max-content' }}
        locale={{ emptyText: '暂无数据' }}
      />
    </div>
  );
}

export function ConfirmButton({ title, onConfirm, children }: { title: string; onConfirm: () => void; children: React.ReactNode }) {
  return (
    <Popconfirm title={title} onConfirm={onConfirm}>
      <Button size="small" danger>{children}</Button>
    </Popconfirm>
  );
}
