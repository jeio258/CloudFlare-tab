// 数据同步（独立面板，smoke 依赖「上传到云端」按钮与「已同步到云端」文案）
import { CloudDownloadOutlined, CloudUploadOutlined } from '@ant-design/icons';
import { useSite } from '../../../store/site';
import { Pane, Section, Group, Row, Hint, Toggle, GlassBtn } from './ui';

export function SyncPanel() {
  const { syncState, syncMsg, pull, push, cloudTime, settings, updateSettings } = useSite();
  return (
    <Pane>
      <Section
        title="数据同步"
        desc={
          <>
            {syncMsg || '登录后自动拉取云端；修改数据后手动上传。'}
            {cloudTime > 0 && ` 上次云端时间 ${new Date(cloudTime).toLocaleString()}`}
            <span className="ml-1">
              {syncState === 'syncing' && '同步中…'}
              {syncState === 'pushed' && '✓'}
              {syncState === 'pulled' && '⬇'}
            </span>
          </>
        }
      >
        <div className="flex flex-wrap items-center gap-2">
          <GlassBtn onClick={pull} disabled={syncState === 'syncing'}>
            <CloudDownloadOutlined />
            拉取云端
          </GlassBtn>
          <GlassBtn variant="primary" onClick={push} disabled={syncState === 'syncing'}>
            <CloudUploadOutlined />
            上传到云端
          </GlassBtn>
        </div>
      </Section>
      <Section title="自动同步">
        <Group>
          <Row label="变更自动推送云端">
            <Toggle checked={settings.autoSync} onChange={(v) => updateSettings({ autoSync: v })} />
          </Row>
        </Group>
        <Hint>开启后，登录状态下设置与卡片的每次修改将自动上传保存到云端（约 2 秒延迟防抖）。</Hint>
      </Section>
    </Pane>
  );
}
