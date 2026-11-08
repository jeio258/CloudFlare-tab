// 书签导入分区：导入结果提示 + 文件选择（网页版走文件解析，无需扩展）
import { useRef } from 'react';
import { ImportOutlined } from '@ant-design/icons';
import type { CardManagerApi } from './useCardManager';
import { focusRing } from '../panels/ui';

export function BookmarkImport({ m }: { m: CardManagerApi }) {
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <>
      {m.imported > 0 && (
        <div className="rounded-2xl border border-[color:var(--accent-weak)] bg-[color:var(--accent-weak)] px-3 py-2 text-xs fg">
          已导入 {m.imported} 个书签（来自浏览器书签文件），可在下方列表中编辑或删除。
        </div>
      )}

      {/* 书签导入（对齐参考 importBookmark：网页版走文件解析，无需扩展） */}
      <div className="glass rounded-2xl p-4">
        <div className="mb-1 text-[13px] font-semibold fg">导入书签</div>
        <p className="mb-3 text-xs leading-5 fg-faint">
          支持 Chrome / Firefox / Safari 导出的 HTML 或 JSON 书签文件，按链接去重后加入卡片；标题最长 50 字符，超出自动截断
        </p>
        <input
          ref={fileRef}
          type="file"
          accept=".html,.htm,.json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) m.onImport(f);
            if (fileRef.current) fileRef.current.value = '';
          }}
        />
        <button type="button" onClick={() => fileRef.current?.click()} className={`btn-ghost ${focusRing}`}>
          <ImportOutlined /> 选择书签文件
        </button>
      </div>
    </>
  );
}
