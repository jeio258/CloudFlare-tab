import { useState } from 'react';
import { Button, Switch } from 'antd';
import type { ConsolePage } from './menus';
import { ConfirmButton } from './views';
import { FieldModal, type ModalField } from './forms';
import { formFieldsOf, isReviewPage, rowId, statusOf, tableOf } from './meta';
import { columnLabel } from '../shared/tables';
import { get, post } from '../api/client';
import { toast } from '../ui/toast';
import { API } from './api';
import { usePending } from '../ui/usePending';

type Row = Record<string, unknown>;
type Values = Record<string, unknown>;

/** 统一行操作：用户 / 公告 / 默认数据 / 通用 CRUD（审核或管理），成功后刷新 */
export function RowActions({ page, row, reload }: { page: ConsolePage; row: Row; reload: () => void }) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const { pending, busy, run } = usePending();
  const done = (r: { code: number; msg?: string }, ok: string, close = false) => {
    if (r.code === 200) { toast.success(ok); if (close) setEditing(false); reload(); }
    else toast.error(r.msg ?? '操作失败');
  };

  if (page.mode === 'users') {
    const userId = String(row.userId ?? '');
    const isAdmin = Number(row.userType) === 1;
    const enabled = statusOf(row) === 1;
    const fields: ModalField[] = [
      { name: 'nickname', label: '昵称', type: 'text' },
      { name: 'sex', label: '性别', type: 'select', options: [{ label: '保密', value: 0 }, { label: '男', value: 1 }, { label: '女', value: 2 }] },
      { name: 'email', label: '邮箱', type: 'text' },
      { name: 'phone', label: '手机号', type: 'text' },
      { name: 'role', label: '角色', type: 'select', options: [{ label: '普通用户', value: 'user' }, { label: '管理员', value: 'admin' }] },
    ];
    return (
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        <Button size="small" disabled={busy} onClick={() => setEditing(true)}>编辑资料</Button>
        <Button size="small" loading={pending === 'role'} disabled={busy} onClick={() => void run('role', () => post(API.user, { userId, action: 'setRole', type: isAdmin ? 0 : 1 }).then((r) => done(r, '已更新角色')))}>
          {isAdmin ? '取消管理员' : '设为管理员'}
        </Button>
        <Button size="small" loading={pending === 'status'} disabled={busy} onClick={() => void run('status', () => post(API.user, { userId, action: enabled ? 'disable' : 'enable' }).then((r) => done(r, enabled ? '已禁用' : '已启用')))}>
          {enabled ? '禁用' : '启用'}
        </Button>
        <ConfirmButton title="删除该用户及其云数据？" onConfirm={() => post(API.user, { userId, action: 'delete' }).then((r) => done(r, '已删除'))}>删除</ConfirmButton>
        <FieldModal open={editing} title="编辑资料" fields={fields}
          initialValues={{ nickname: row.nickname, sex: Number(row.sex ?? 0), email: row.email, phone: row.phone, role: isAdmin ? 'admin' : 'user' }}
          onCancel={() => setEditing(false)}
          onSubmit={(values: Values) => {
            setSaving(true);
            void post(API.user, { userId, action: 'update', ...values }).then((r) => done(r, '资料已更新', true)).finally(() => setSaving(false));
          }}
          confirmLoading={saving} />
      </div>
    );
  }

  if (page.mode === 'notice') {
    const id = rowId(undefined, row);
    const fields: ModalField[] = [
      { name: 'title', label: '标题', required: true },
      { name: 'content', label: '内容', type: 'textarea' },
    ];
    return (
      <div style={{ display: 'flex', gap: 6 }}>
        <Button size="small" disabled={busy} onClick={() => setEditing(true)}>编辑</Button>
        <Button size="small" loading={pending === 'publish'} disabled={busy} onClick={() => void run('publish', () => post(API.notice, { action: 'confirm', id }).then((r) => done(r, '已发布')))}>发布</Button>
        <ConfirmButton title="删除公告？" onConfirm={() => post(API.notice, { action: 'delete', id }).then((r) => done(r, '已删除'))}>删除</ConfirmButton>
        <FieldModal open={editing} title="编辑公告" fields={fields}
          initialValues={{ title: row.title, content: row.content }}
          onCancel={() => setEditing(false)}
          onSubmit={(values: Values) => {
            setSaving(true);
            void post(API.notice, { action: 'edit', id, ...values }).then((r) => done(r, '已保存', true)).finally(() => setSaving(false));
          }}
          confirmLoading={saving} />
      </div>
    );
  }

  if (page.mode === 'defaultData') {
    const id = rowId(undefined, row);
    return (
      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
        <Switch size="small" checked={Number(row.enabled) === 1}
          disabled={busy}
          onChange={(v) => void run('toggle', () => post(API.defaultData, { action: v ? 'enable' : 'disable', id }).then((r) => done(r, '已更新')))} />
        <ConfirmButton title="删除该快照？" onConfirm={() => post(API.defaultData, { action: 'delete', id }).then((r) => done(r, '已删除'))}>删除</ConfirmButton>
      </div>
    );
  }

  if (page.mode !== 'crud') return null;

  const review = isReviewPage(page.key);
  const spec = tableOf(page.key);
  const table = page.table;
  const id = rowId(table, row);
  const fields: ModalField[] = formFieldsOf(table).map((f) => ({
    name: f, label: columnLabel(table, f), type: f === 'sort' ? 'number' : f === 'description' ? 'textarea' : 'text',
  }));
  const act = (key: string, body: Values, ok: string) =>
    run(key, () => post(API.crud, { table, id, ...body }).then((r) => done(r, ok)));
  const move = (direction: 'up' | 'down') => act('sort', { action: 'sort', direction }, direction === 'up' ? '已上移' : '已下移');
  const on = statusOf(row) === 1;

  return (
    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
      <Button size="small" disabled={busy} onClick={() => setEditing(true)}>编辑</Button>
      {review ? (
        <>
          <Button size="small" type="primary" disabled={busy} onClick={() => act('review', { action: 'review', value: 1 }, '已通过')}>通过</Button>
          <Button size="small" danger disabled={busy} onClick={() => act('review', { action: 'review', value: 2 }, '已驳回')}>驳回</Button>
        </>
      ) : null}
      {spec?.sortCol ? (
        <>
          <Button size="small" loading={pending === 'sort'} disabled={busy} onClick={() => move('up')}>上移</Button>
          <Button size="small" loading={pending === 'sort'} disabled={busy} onClick={() => move('down')}>下移</Button>
        </>
      ) : null}
      {spec?.statusCol && !review ? (
        <Button size="small" loading={pending === 'status'} disabled={busy} onClick={() => act('status', { action: 'setStatus', value: on ? 0 : 1 }, '已更新')}>{on ? '停用' : '启用'}</Button>
      ) : null}
      {table === 'wallpaper_sources' ? (
        <Button size="small" disabled={busy} onClick={() => void testWallpaper(String(row.url ?? ''))}>测试拉取</Button>
      ) : null}
      <ConfirmButton title="确认删除？" onConfirm={() => act('remove', { action: 'delete' }, '已删除')}>删除</ConfirmButton>
      <FieldModal open={editing} title={`编辑${page.label}`} fields={fields}
        initialValues={Object.fromEntries(fields.map((f) => [f.name, f.type === 'number' ? Number(row[f.name] ?? 0) : row[f.name] ?? '']))}
        onCancel={() => setEditing(false)}
        onSubmit={(values: Values) => {
          setSaving(true);
          void act('update', { action: 'update', ...values }, '已保存').finally(() => setSaving(false));
        }}
        confirmLoading={saving} />
    </div>
  );
}

/** 壁纸源拉取测试：服务端代理，附带 HTTP 状态与 Content-Type */
async function testWallpaper(url: string) {
  if (!url) return toast.error('该行没有壁纸地址');
  const r = await get<{ ok: boolean; status: number; contentType: string }>(`${API.wallpaperTest}?url=${encodeURIComponent(url)}`);
  if (r.code !== 200) return toast.error(r.msg ?? '拉取测试失败');
  const info = `HTTP ${r.data.status}${r.data.contentType ? ` · ${r.data.contentType}` : ''}`;
  return r.data.ok ? toast.success(`拉取成功：${info}`) : toast.error(`拉取失败：${info}`);
}
