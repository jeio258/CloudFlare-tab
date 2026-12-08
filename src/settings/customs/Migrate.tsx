import { useRef, useState, type ChangeEvent } from 'react';
import { Button, Modal, Popconfirm } from 'antd';
import { useApp } from '../../model/store';
import { newId } from '../../model/constants';
import { createCard } from '../../model/defaults';
import type { CardItem } from '../../model/types';
import { toast } from '../../ui/toast';
import { pullCloud, pushCloud } from '../../api/cloud';
import {
  fetchWebsiteInfo,
  parseBackup,
  parseLegacyGroups,
  runPool,
  type BackupData,
  type ImportCard,
  type ImportGroup,
  type SiteInfo,
} from '../../api/importHelpers';

/** 解析 Chrome/Edge 导出的书签 HTML（Netscape 格式） */
function parseBookmarks(html: string): ImportGroup[] {
  const out: ImportGroup[] = [];
  let cur: ImportGroup = { name: '书签', cards: [] };
  out.push(cur);
  const re = /<DT>\s*<H3[^>]*>([\s\S]*?)<\/H3>|<DT>\s*<A[^>]*HREF="([^"]+)"[^>]*>([\s\S]*?)<\/A>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    if (m[1] !== undefined) {
      cur = { name: m[1].replace(/<[^>]+>/g, '').trim() || '分组', cards: [] };
      out.push(cur);
    } else if (m[2]) {
      cur.cards.push({
        label: m[3].replace(/<[^>]+>/g, '').trim(),
        link: m[2],
        icon: '/logo.svg',
        description: '',
      });
    }
  }
  return out.filter((g) => g.cards.length);
}

type EnrichMode = 'bookmark' | 'fill';

interface EnrichStatus {
  title: string;
  done: number;
  total: number;
  failed: CardItem[];
  running: boolean;
  mode: EnrichMode;
  imported: number;
}

export function Migrate() {
  const importData = useApp((s) => s.importData);
  const reset = useApp((s) => s.reset);
  // 导入后的卡片形态：默认「图片卡片」（方形图标 + 下方名称），与截图一致
  const [importShowType, setImportShowType] = useState<'icon' | 'icon-h'>('icon');
  const bookmarkRef = useRef<HTMLInputElement>(null);
  const backupRef = useRef<HTMLInputElement>(null);
  const legacyRef = useRef<HTMLInputElement>(null);
  const cancelRef = useRef(false);
  const runningRef = useRef(false);
  const [enrich, setEnrich] = useState<EnrichStatus | null>(null);
  const [pendingBackup, setPendingBackup] = useState<{ data: BackupData; fileName: string } | null>(null);

  // 卡片工厂（model/defaults）是唯一默认值来源；导入只覆盖形态与图标来源
  const toCardItem = (c: ImportCard): CardItem => createCard({
    label: c.label,
    link: c.link,
    description: c.description,
    icon: c.icon || (c.link ? `${new URL(c.link.startsWith('http') ? c.link : `https://${c.link}`).origin}/favicon.ico` : ''),
    // 形态由「导入后的卡片形态」决定：图片卡片=1 列方形（名称在下方），图文卡片=2 列
    w: importShowType === 'icon' ? 1 : 2,
    showType: importShowType,
  });

  /** 按分组名合并、按链接去重；append 模式保留重复链接（书签导入） */
  const mergeParsed = (incoming: ImportGroup[], mode: 'merge' | 'append'): CardItem[] => {
    const st = useApp.getState();
    const groups = st.groups.map((g) => ({ ...g, cards: [...g.cards] }));
    const used = new Set(groups.flatMap((g) => g.cards.map((c) => c.link)));
    const added: CardItem[] = [];
    for (const inc of incoming) {
      const cards: CardItem[] = [];
      for (const c of inc.cards) {
        if (mode === 'merge' && used.has(c.link)) continue;
        used.add(c.link);
        cards.push(toCardItem(c));
      }
      if (!cards.length) continue;
      added.push(...cards);
      const exist = groups.find((g) => g.name === inc.name);
      if (exist) exist.cards.push(...cards);
      else groups.push({ id: newId(), name: inc.name, cards });
    }
    if (added.length) {
      const activeGroup = groups.some((g) => g.id === st.activeGroup) ? st.activeGroup : groups[0].id;
      importData({ groups, activeGroup, settings: st.settings });
    }
    return added;
  };

  /** JSON 备份合并：保留卡片完整配置，按分组名合并、按链接去重 */
  const mergeBackup = (data: BackupData): number => {
    const st = useApp.getState();
    const groups = st.groups.map((g) => ({ ...g, cards: [...g.cards] }));
    const used = new Set(groups.flatMap((g) => g.cards.map((c) => c.link)));
    let added = 0;
    for (const inc of data.groups) {
      const cards: CardItem[] = [];
      for (const c of inc.cards) {
        if (!c.link || used.has(c.link)) continue;
        used.add(c.link);
        added += 1;
        cards.push({ ...c, id: newId() });
      }
      if (!cards.length) continue;
      const exist = groups.find((g) => g.name === inc.name);
      if (exist) exist.cards.push(...cards);
      else groups.push({ id: newId(), name: inc.name, cards });
    }
    if (added) importData({ groups, activeGroup: st.activeGroup, settings: st.settings });
    return added;
  };

  const overwriteBackup = (data: BackupData): void => {
    const activeGroup = data.activeGroup && data.groups.some((g) => g.id === data.activeGroup)
      ? data.activeGroup
      : data.groups[0].id;
    importData({ groups: data.groups, activeGroup, settings: data.settings });
  };

  const applySiteInfo = (cardId: string, info: SiteInfo): void => {
    const card = useApp.getState().groups.flatMap((g) => g.cards).find((c) => c.id === cardId);
    if (!card) return;
    // 补全即覆盖：站点返回了什么就用什么，旧内容不再拦截更新
    const patch: Partial<CardItem> = {};
    const title = (info.title ?? '').trim();
    if (title) patch.label = title;
    const description = (info.description ?? '').trim();
    if (description) patch.description = description;
    const nextIcon = (info.icon ?? '').trim();
    if (nextIcon) patch.icon = nextIcon;
    if (Object.keys(patch).length) useApp.getState().updateCards([cardId], patch);
  };

  const runEnrich = async (cards: CardItem[], opts: { title: string; mode: EnrichMode; imported: number }): Promise<void> => {
    if (runningRef.current) {
      toast.warning('正在补全中，请稍候');
      return;
    }
    if (!cards.length) {
      toast.warning('没有需要补全的卡片');
      return;
    }
    runningRef.current = true;
    cancelRef.current = false;
    setEnrich({ ...opts, done: 0, total: cards.length, failed: [], running: true });
    const result = await runPool(
      cards,
      4,
      async (card) => {
        const info = await fetchWebsiteInfo(card.link);
        if (!info) return false;
        applySiteInfo(card.id, info);
        return true;
      },
      (done, failed) => setEnrich((s) => (s ? { ...s, done, failed } : s)),
      () => cancelRef.current,
    );
    runningRef.current = false;
    const cancelled = cancelRef.current;
    setEnrich((s) => (s ? { ...s, done: result.done, failed: result.failed, running: false } : s));
    if (cancelled) {
      toast.info(`已取消补全，完成 ${result.done}/${cards.length}`);
      return;
    }
    if (opts.mode === 'bookmark') {
      toast.success(`已导入 ${opts.imported} 条，补全 ${result.ok} 条`);
      if (result.failed.length) toast.warning(`${result.failed.length} 条补全失败，可点击「重试失败项」`);
    } else {
      toast.success(`已补全 ${result.ok} 张卡片`);
      if (result.failed.length) toast.warning(`${result.failed.length} 张补全失败，可点击「重试失败项」`);
    }
  };

  const retryFailed = (): void => {
    if (!enrich || enrich.running || !enrich.failed.length) return;
    void runEnrich(enrich.failed, { title: enrich.title, mode: enrich.mode, imported: enrich.imported });
  };

  const fillAllCards = (): void => {
    const cards = useApp.getState().groups.flatMap((g) => g.cards).filter((c) => {
      if (!c.link.trim()) return false;
      const icon = (c.icon ?? '').trim();
      return !icon || icon === '/logo.svg' || !(c.description ?? '').trim();
    });
    if (!cards.length) {
      toast.success('所有卡片信息已完整');
      return;
    }
    void runEnrich(cards, { title: '一键补全', mode: 'fill', imported: 0 });
  };

  const handleBookmark = async (e: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const el = e.currentTarget;
    const file = el.files?.[0];
    el.value = '';
    if (!file) return;
    try {
      const parsed = parseBookmarks(await file.text());
      if (!parsed.length) {
        toast.warning('没有解析到书签链接');
        return;
      }
      const added = mergeParsed(parsed, 'append');
      if (!added.length) {
        toast.warning('没有新增书签');
        return;
      }
      toast.info(`已导入 ${added.length} 条，开始补全信息`);
      await runEnrich(added, { title: '书签补全', mode: 'bookmark', imported: added.length });
    } catch (err) {
      toast.error('书签导入失败：' + (err as Error).message);
    }
  };

  const handleBackup = async (e: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const el = e.currentTarget;
    const file = el.files?.[0];
    el.value = '';
    if (!file) return;
    try {
      const data = parseBackup(await file.text());
      if (!data) {
        toast.error('导入失败：文件需包含有效的 { groups, settings }');
        return;
      }
      setPendingBackup({ data, fileName: file.name });
    } catch (err) {
      toast.error('读取文件失败：' + (err as Error).message);
    }
  };

  const handleLegacy = async (e: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const el = e.currentTarget;
    const file = el.files?.[0];
    el.value = '';
    if (!file) return;
    try {
      const groups = parseLegacyGroups(await file.text());
      if (!groups.length) {
        toast.error('未解析到旧版数据（支持 listData、groups 或 persist:appData）');
        return;
      }
      const added = mergeParsed(groups, 'merge');
      if (!added.length) toast.warning('没有新增链接（已按链接去重）');
      else toast.success(`已迁入 ${added.length} 条链接`);
    } catch (err) {
      toast.error('旧版数据导入失败：' + (err as Error).message);
    }
  };

  const importLocalLegacy = (): void => {
    try {
      const raw = localStorage.getItem('persist:appData');
      if (!raw) {
        toast.warning('当前站没有可读取的旧版缓存');
        return;
      }
      const groups = parseLegacyGroups(raw);
      const added = mergeParsed(groups, 'merge');
      if (!added.length) toast.warning('当前站缓存中没有新增链接');
      else toast.success(`已从当前站缓存迁入 ${added.length} 条链接`);
    } catch {
      toast.warning('读取当前站缓存失败');
    }
  };

  const confirmOverwrite = (): void => {
    if (!pendingBackup) return;
    overwriteBackup(pendingBackup.data);
    setPendingBackup(null);
    toast.success(`已覆盖导入 ${pendingBackup.data.groups.length} 个分组`);
  };

  const confirmMergeBackup = (): void => {
    if (!pendingBackup) return;
    const added = mergeBackup(pendingBackup.data);
    setPendingBackup(null);
    if (added) toast.success(`已合并导入 ${added} 条链接`);
    else toast.warning('没有新增链接（已按链接去重）');
  };

  const exportJson = (): void => {
    const { groups, activeGroup, settings } = useApp.getState();
    const blob = new Blob([JSON.stringify({ groups, activeGroup, settings }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `cloudflare-tab-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast.success('已导出备份 JSON');
  };

  const cloud = async (act: 'push' | 'pull'): Promise<void> => {
    if (act === 'push') {
      const r = await pushCloud();
      toast[r.code === 200 ? 'success' : 'error'](r.code === 200 ? '已推送云端' : r.msg ?? '失败');
      return;
    }
    const r = await pullCloud();
    if (!r.ok) { toast.warning(r.msg ?? '拉取失败'); return; }
    toast.success('已从云端拉取');
    if (r.changedWidgets) window.setTimeout(() => window.location.reload(), 700);
  };

  const busy = Boolean(enrich?.running);

  return (
    <>
      <h4>导入</h4>
      <div className="row">
        <div>
          <div className="label">导入后的卡片形态</div>
          <div className="hint">默认「图片卡片」：方形图标 + 下方名称</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Button type={importShowType === 'icon' ? 'primary' : 'default'} size="small" onClick={() => setImportShowType('icon')}>图片卡片</Button>
          <Button type={importShowType === 'icon-h' ? 'primary' : 'default'} size="small" onClick={() => setImportShowType('icon-h')}>图文卡片</Button>
        </div>
      </div>
      <div className="row">
        <div><div className="label">导入浏览器书签</div><div className="hint">Chrome/Edge 导出的 .html，导入后自动补全描述与图标</div></div>
        <Button disabled={busy} onClick={() => bookmarkRef.current?.click()}>选择书签文件</Button>
        <input ref={bookmarkRef} type="file" accept=".html,text/html" style={{ display: 'none' }} onChange={handleBookmark} />
      </div>
      <div className="row">
        <div><div className="label">导入 JSON 备份</div><div className="hint">可选覆盖当前数据，或按分组名合并</div></div>
        <Button disabled={busy} onClick={() => backupRef.current?.click()}>选择 JSON 文件</Button>
        <input ref={backupRef} type="file" accept=".json,application/json" style={{ display: 'none' }} onChange={handleBackup} />
      </div>
      <div className="row">
        <div><div className="label">迁入旧版 GoTab 数据</div><div className="hint">上传旧站导出的 JSON、页面复制的 persist:appData</div></div>
        <Button disabled={busy} onClick={() => legacyRef.current?.click()}>选择旧版数据文件</Button>
        <Button disabled={busy} onClick={importLocalLegacy}>读取当前站缓存</Button>
        <input ref={legacyRef} type="file" accept=".json,application/json,.txt,text/plain" style={{ display: 'none' }} onChange={handleLegacy} />
      </div>

      <h4>卡片信息</h4>
      <div className="row">
        <div><div className="label">一键补全所有卡片信息</div><div className="hint">补全图标为空、/logo.svg 或描述为空的卡片</div></div>
        <Button disabled={busy} onClick={fillAllCards}>一键补全</Button>
      </div>
      {enrich && (
        <div className="row">
          <div>
            <div className="label">{enrich.title}</div>
            <div className="hint">
              {enrich.running
                ? `补全中 ${enrich.done}/${enrich.total}`
                : `完成 ${enrich.done}/${enrich.total}，失败 ${enrich.failed.length} 条`}
            </div>
          </div>
          {enrich.running
            ? <Button size="small" danger onClick={() => { cancelRef.current = true; toast.info('正在停止补全…'); }}>取消</Button>
            : enrich.failed.length > 0 && <Button size="small" onClick={retryFailed}>重试失败项</Button>}
        </div>
      )}

      <h4>导出与云端</h4>
      <div className="row"><div className="label">导出备份 JSON</div><Button onClick={exportJson}>导出</Button></div>
      <div className="row"><div className="label">推送云端</div><Button onClick={() => cloud('push')}>推送</Button></div>
      <div className="row"><div className="label">拉取云端</div><Button onClick={() => cloud('pull')}>拉取</Button></div>
      <div className="row"><div className="hint">同步内容：分组与卡片（含链接/图标/文件夹/小组件）、当前分组、全部设置、搜索引擎、便签/倒计时/内嵌页</div></div>

      <h4>重置</h4>
      <div className="row">
        <div className="label">重置为默认</div>
        <Popconfirm title="确认重置？" onConfirm={() => { reset(); toast.success('已重置'); }}><Button danger>重置</Button></Popconfirm>
      </div>

      <Modal
        open={pendingBackup !== null}
        title="导入 JSON 备份"
        onCancel={() => setPendingBackup(null)}
        footer={[
          <Button key="cancel" onClick={() => setPendingBackup(null)}>取消</Button>,
          <Button key="merge" onClick={confirmMergeBackup}>合并导入</Button>,
          <Button key="overwrite" type="primary" danger onClick={confirmOverwrite}>覆盖当前数据</Button>,
        ]}
      >
        <p>文件：{pendingBackup?.fileName}</p>
        <p>
          包含 {pendingBackup?.data.groups.length ?? 0} 个分组、
          {pendingBackup?.data.groups.reduce((n, g) => n + g.cards.length, 0) ?? 0} 张卡片。
        </p>
        <p>「覆盖」会用备份替换当前全部分组与设置；「合并」会按分组名合并并按链接去重，保留当前设置。</p>
      </Modal>
    </>
  );
}
