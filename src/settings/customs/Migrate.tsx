import { useRef, useState, type ChangeEvent } from 'react';
import { Button, Modal } from 'antd';
import { useApp } from '../../model/store';
import type { CardItem, Settings } from '../../model/types';
import {
  buildOverwriteGroups,
  mergeBackupGroups,
  mergeEngines,
  mergeImportGroups,
  resolveOverwriteData,
  type BackupData,
  type ImportGroup,
  type LegacyImport,
} from '../../model/transfer';
import { faviconFallbackUrl } from '../../shared/icons';
import { toast } from '../../ui/toast';
import { collectLegacyStorageRaw, parseBackup, parseBookmarkHtml, parseLegacyImport } from '../../api/import';
import { fetchWebsiteInfo, type SiteInfo } from '../../api/siteInfo';
import { runPool } from '../../lib/runPool';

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
  const bookmarkRef = useRef<HTMLInputElement>(null);
  const backupRef = useRef<HTMLInputElement>(null);
  const legacyRef = useRef<HTMLInputElement>(null);
  const cancelRef = useRef(false);
  const runningRef = useRef(false);
  const [enrich, setEnrich] = useState<EnrichStatus | null>(null);
  const [pendingBackup, setPendingBackup] = useState<{ data: BackupData; fileName: string } | null>(null);
  const [pendingBookmarks, setPendingBookmarks] = useState<{ fileName: string; groups: ImportGroup[] } | null>(null);
  const [pendingLegacy, setPendingLegacy] = useState<{ fileName: string; parsed: LegacyImport } | null>(null);

  /** 按分组名合并/追加分组卡片，写回 store 并返回新增卡片 */
  const mergeParsed = (incoming: ImportGroup[], mode: 'merge' | 'append'): CardItem[] => {
    const st = useApp.getState();
    const { groups, added } = mergeImportGroups(st.groups, incoming, mode);
    if (added.length) {
      const activeGroup = groups.some((g) => g.id === st.activeGroup) ? st.activeGroup : groups[0].id;
      importData({ groups, activeGroup, settings: st.settings });
    }
    return added;
  };

  /** JSON 备份合并：保留卡片完整配置，按分组名合并、按链接去重 */
  const mergeBackup = (data: BackupData): number => {
    const st = useApp.getState();
    const { groups, added } = mergeBackupGroups(st.groups, data);
    if (added) importData({ groups, activeGroup: st.activeGroup, settings: st.settings });
    return added;
  };

  const overwriteBackup = (data: BackupData): void => {
    importData(resolveOverwriteData(data));
  };

  const applySiteInfo = (cardId: string, info: SiteInfo): void => {
    const card = useApp.getState().groups.flatMap((g) => g.cards).find((c) => c.id === cardId);
    if (!card) return;
    // 补全只覆盖描述与图标（对齐 iori：名称由用户维护，站点标题往往过长）；标题为空时才补
    const patch: Partial<CardItem> = {};
    const title = (info.title ?? '').trim();
    if (title && !(card.label ?? '').trim()) patch.label = title;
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
        if (!info || (!info.title && !info.description)) {
          // 站点抓取失败时至少回退到第三方图标源，避免补全后仍是破图/默认图
          const cur = useApp.getState().groups.flatMap((g) => g.cards).find((c) => c.id === card.id);
          if (cur && (!cur.icon || cur.icon === '/logo.svg')) {
            useApp.getState().updateCards([card.id], { icon: faviconFallbackUrl(card.link) });
          }
          return false;
        }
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
      if (c.type !== 'link' || !c.link.trim()) return false;
      const icon = (c.icon ?? '').trim();
      return !icon || icon === '/logo.svg' || /^http:\/\//i.test(icon) || !(c.description ?? '').trim();
    });
    if (!cards.length) {
      toast.success('所有卡片信息已完整');
      return;
    }
    void runEnrich(cards, { title: '一键补全', mode: 'fill', imported: 0 });
  };

  /** 书签 HTML 解析成功后先给出「导入并补全 / 只导入」两个动作预览 */
  const previewBookmarkText = (text: string, fileName: string): void => {
    const parsed = parseBookmarkHtml(text);
    if (!parsed.length) {
      toast.warning('没有解析到书签链接');
      return;
    }
    setPendingBookmarks({ fileName, groups: parsed });
  };

  const confirmBookmarks = async (withEnrich: boolean): Promise<void> => {
    if (!pendingBookmarks) return;
    const added = mergeParsed(pendingBookmarks.groups, 'append');
    setPendingBookmarks(null);
    if (!added.length) {
      toast.warning('没有新增书签');
      return;
    }
    if (!withEnrich) {
      toast.success(`已导入 ${added.length} 条书签（未补全）`);
      return;
    }
    toast.info(`已导入 ${added.length} 条，开始补全信息`);
    await runEnrich(added, { title: '书签补全', mode: 'bookmark', imported: added.length });
  };

  const handleBackupText = (text: string, fileName: string): boolean => {
    const parsed = parseBackup(text);
    if (!parsed) return false;
    setPendingBackup({ data: parsed, fileName });
    return true;
  };

  const handleBackup = async (e: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const el = e.currentTarget;
    const file = el.files?.[0];
    el.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      if (handleBackupText(text, file.name)) return;
      // 选择的是旧版 GoTab 备份 JSON 时自动转入旧版导入确认
      const legacy = parseLegacyImport(text);
      if (legacy) {
        setPendingLegacy({ fileName: file.name, parsed: legacy });
        return;
      }
      toast.error('导入失败：文件需包含有效的 { groups, settings }');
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
      const text = await file.text();
      const parsed = parseLegacyImport(text);
      if (parsed) {
        setPendingLegacy({ fileName: file.name, parsed });
        return;
      }
      if (handleBackupText(text, file.name)) return;
      toast.error('未识别到旧版 GoTab 数据（支持 GoTab 备份 JSON、persist:appData 缓存或旧版 groups/listData）');
    } catch (err) {
      toast.error('旧版数据导入失败：' + (err as Error).message);
    }
  };

  const importLocalLegacy = (): void => {
    const raw = collectLegacyStorageRaw();
    if (!raw) {
      toast.warning('当前站没有可读取的旧版缓存');
      return;
    }
    const parsed = parseLegacyImport(raw);
    if (!parsed) {
      toast.warning('当前站缓存中没有可识别的旧版数据');
      return;
    }
    setPendingLegacy({ fileName: '当前站旧版缓存', parsed });
  };

  /** 把旧版导入的设置分片与搜索引擎写入当前状态（合并/覆盖都由调用方决定是否先导入分组） */
  const mergeLegacyMeta = (parsed: LegacyImport): void => {
    const st = useApp.getState();
    for (const [section, patch] of Object.entries(parsed.settings)) {
      st.patchSettings(section as keyof Settings, patch as never);
    }
    if (parsed.engines.length) st.setEngines(mergeEngines(st.engines, parsed.engines));
  };

  const confirmLegacy = (mode: 'merge' | 'overwrite'): void => {
    if (!pendingLegacy) return;
    const { parsed } = pendingLegacy;
    setPendingLegacy(null);
    const settingCount = Object.keys(parsed.settings).length;
    if (mode === 'merge') {
      const added = mergeParsed(parsed.groups, 'merge');
      mergeLegacyMeta(parsed);
      if (!added.length && !settingCount && !parsed.engines.length) {
        toast.warning('没有可导入的新内容');
        return;
      }
      toast.success(`已合并 ${added.length} 张卡片、${settingCount} 组设置、${parsed.engines.length} 个搜索引擎`);
      return;
    }
    const { groups, activeGroup } = buildOverwriteGroups(parsed.groups);
    importData({ groups, activeGroup, settings: parsed.settings as unknown as Settings });
    if (parsed.engines.length) useApp.getState().setEngines(parsed.engines);
    toast.success(`已覆盖导入 ${groups.length} 个分组、${settingCount} 组设置`);
  };

  /** 下拉/拖拽统一入口：按内容自动识别书签 HTML、旧版 GoTab 数据或 JSON 备份 */
  const handleAnyFile = async (file: File | null | undefined): Promise<void> => {
    if (!file || busy) return;
    try {
      const text = await file.text();
      const name = file.name.toLowerCase();
      if (/\.html?$/.test(name) || /^\s*(?:<!doctype\s+html|<html|<dl)/i.test(text)) {
        try {
          previewBookmarkText(text, file.name);
        } catch (err) {
          toast.error('书签导入失败：' + (err as Error).message);
        }
        return;
      }
      const legacy = parseLegacyImport(text);
      if (legacy) {
        setPendingLegacy({ fileName: file.name, parsed: legacy });
        return;
      }
      if (handleBackupText(text, file.name)) return;
      toast.error('无法识别文件：支持书签 .html、旧版 GoTab 数据或 JSON 备份');
    } catch (err) {
      toast.error('读取文件失败：' + (err as Error).message);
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

  const busy = Boolean(enrich?.running);
  const parsedLegacy = pendingLegacy?.parsed;

  return (
    <>
      <h4>书签上传与导入</h4>
      <div className="dropzone" role="button" tabIndex={0}
        onClick={() => { if (!busy) bookmarkRef.current?.click(); }}
        onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && !busy) { e.preventDefault(); bookmarkRef.current?.click(); } }}
        onDragOver={(e) => { e.preventDefault(); }}
        onDrop={(e) => { e.preventDefault(); if (!busy) void handleAnyFile(e.dataTransfer.files?.[0]); }}
      >
        <div className="dropzone-ic">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 16V4m0 0L7 9m5-5 5 5"/><path d="M4 16v3a2 2 0 002 2h12a2 2 0 002-2v-3"/></svg>
        </div>
        <b>上传书签 / 备份文件</b>
        <span>拖拽到此，或点击选择文件（自动识别书签 HTML / 旧版 GoTab / JSON 备份）</span>
        <div className="chips"><span className="chip">.html 书签</span><span className="chip">GoTab 旧版备份 / persist:appData</span><span className="chip">JSON 备份</span></div>
        <input ref={bookmarkRef} type="file" accept=".html,.htm,.json,.txt,.data,text/html,application/json,text/plain" style={{ display: 'none' }}
          onChange={(e: ChangeEvent<HTMLInputElement>) => { const f = e.currentTarget.files?.[0]; e.currentTarget.value = ''; void handleAnyFile(f); }} />
      </div>
      {pendingBookmarks && (
        <div className="row">
          <div>
            <div className="label">已解析 {pendingBookmarks.fileName}</div>
            <div className="hint">共 {pendingBookmarks.groups.reduce((n, g) => n + g.cards.length, 0)} 条书签、{pendingBookmarks.groups.length} 个分组</div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Button type="primary" disabled={busy} onClick={() => { void confirmBookmarks(true); }}>导入并补全</Button>
            <Button disabled={busy} onClick={() => { void confirmBookmarks(false); }}>只导入</Button>
            <Button disabled={busy} onClick={() => setPendingBookmarks(null)}>取消</Button>
          </div>
        </div>
      )}
      <div className="row">
        <div><div className="label">导入 JSON 备份</div><div className="hint">可选覆盖当前数据，或按分组名合并</div></div>
        <Button disabled={busy} onClick={() => backupRef.current?.click()}>选择 JSON 文件</Button>
        <input ref={backupRef} type="file" accept=".json,application/json" style={{ display: 'none' }} onChange={handleBackup} />
      </div>
      <div className="row">
        <div><div className="label">迁入旧版 GoTab 数据</div><div className="hint">支持 GoTab 备份 JSON（appData.listData 与设置模块）、persist:appData 缓存、旧版 listData/groups</div></div>
        <Button disabled={busy} onClick={() => legacyRef.current?.click()}>选择旧版数据文件</Button>
        <Button disabled={busy} onClick={importLocalLegacy}>读取当前站缓存</Button>
        <input ref={legacyRef} type="file" accept=".json,.txt,.data,application/json,text/plain" style={{ display: 'none' }} onChange={handleLegacy} />
      </div>
      {pendingLegacy && parsedLegacy && (
        <div className="row">
          <div>
            <div className="label">已识别 {pendingLegacy.fileName}</div>
            <div className="hint">
              {parsedLegacy.groupCount} 个分组、{parsedLegacy.cardCount} 张卡片（含 {parsedLegacy.folderCount} 个文件夹）
              {parsedLegacy.engines.length > 0 ? `、${parsedLegacy.engines.length} 个搜索引擎` : ''}
              {Object.keys(parsedLegacy.settings).length > 0 ? `、${Object.keys(parsedLegacy.settings).length} 组设置` : ''}
              {parsedLegacy.modules.length > 0 ? ` · 模块：${parsedLegacy.modules.join('、')}` : ''}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Button type="primary" disabled={busy} onClick={() => confirmLegacy('merge')}>合并导入</Button>
            <Button disabled={busy} onClick={() => confirmLegacy('overwrite')}>覆盖导入</Button>
            <Button disabled={busy} onClick={() => setPendingLegacy(null)}>取消</Button>
          </div>
        </div>
      )}

      <h4>卡片信息</h4>
      <div className="row">
        <div><div className="label">一键补全所有卡片信息</div><div className="hint">补全图标为空、/logo.svg、http 图标或描述为空的卡片</div></div>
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

      <h4>导出备份</h4>
      <div className="row"><div className="label">导出备份 JSON</div><Button onClick={exportJson}>导出</Button></div>
      <div className="row"><div className="hint">云端推送 / 拉取在「用户中心 → 概览」，重置在「重置回退」。</div></div>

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
