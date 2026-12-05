import { useEffect } from 'react';
import { Form, Input, InputNumber, Modal, Select, Button, Slider } from 'antd';
import { createCardId, useApp } from '../model/store';
import { DEFAULT_ICON, DEFAULT_OPEN_TARGET, DEFAULT_SHOW_TYPE, DEFAULT_SIZE, OPEN_TARGET_OPTIONS, SHOW_TYPE_OPTIONS, sizeToWH } from '../model/constants';
import { post as apiPost } from '../api/client';
import { hostOf } from '../layout/cards/cardLink';
import type { CardItem } from '../model/types';
import { toast } from '../ui/toast';

interface Props {
  open: boolean;
  card: CardItem | null;
  onClose: () => void;
}

const DEFAULT_CHILD = { label: '', link: '', icon: DEFAULT_ICON };

/** 子卡片在列表编辑里只维护标题/链接/图标，其余字段保留原值或回退默认。 */
const normalizeChild = (child: Partial<CardItem>): CardItem => ({
  id: child.id ?? createCardId(),
  type: 'link',
  label: child.label ?? '',
  description: child.description ?? '',
  link: child.link ?? '',
  icon: child.icon || DEFAULT_ICON,
  w: child.w ?? 2,
  h: child.h ?? 1,
  showType: child.showType ?? DEFAULT_SHOW_TYPE,
  openTarget: child.openTarget ?? DEFAULT_OPEN_TARGET,
  backgroundColor: child.backgroundColor,
  fontColor: child.fontColor,
  iconPadding: child.iconPadding,
  internalLink: child.internalLink,
  network: child.network,
});

export function CardModal({ open, card, onClose }: Props) {
  const [form] = Form.useForm();
  const addCard = useApp((s) => s.addCard);
  const updateCards = useApp((s) => s.updateCards);
  const more = useApp((s) => s.settings.more);
  const cardType = Form.useWatch('type', form) ?? card?.type ?? 'link';

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue(
      card ?? {
        type: 'link', label: '', description: '', link: '', icon: DEFAULT_ICON, internalLink: '',
        ...sizeToWH(more.defaultSize ?? DEFAULT_SIZE), showType: more.defaultShow, openTarget: DEFAULT_OPEN_TARGET, iconPadding: 1,
        backgroundColor: undefined, fontColor: undefined, children: [],
      }
    );
  }, [open, card, form, more.defaultShow, more.defaultSize]);

  const submit = async () => {
    const v = await form.validateFields();
    const type = (v.type ?? 'link') as CardItem['type'];
    // 标题不再用域名兜底：留空就留空，由「获取信息」写入官方标题
    const label = String(v.label ?? '').trim() || (type === 'folder' ? '文件夹' : '');
    const icon = String(v.icon ?? '').trim() || '/logo.svg';
    const payload: Omit<CardItem, 'id'> = {
      type,
      label,
      description: String(v.description ?? ''),
      link: type === 'link' ? String(v.link ?? '') : '',
      icon,
      w: Number(v.w ?? 2),
      h: Number(v.h ?? 1),
      showType: v.showType ?? 'icon-h',
      openTarget: type === 'folder' ? 'global' : (v.openTarget ?? 'global'),
      iconPadding: typeof v.iconPadding === 'number' ? v.iconPadding : undefined,
      internalLink: type === 'folder' ? undefined : (String(v.internalLink ?? '').trim() || undefined),
      network: type === 'folder' ? undefined : v.network,
    };
    if (type === 'folder') payload.children = ((v.children ?? []) as Partial<CardItem>[]).map(normalizeChild);
    else payload.children = undefined;

    if (card) updateCards([card.id], payload);
    else addCard(payload);
    toast.success(card ? '已保存' : '已添加');
    onClose();
  };

  const fetchInfo = async () => {
    const url = form.getFieldValue('link');
    if (!url) return toast.warning('请先填写链接');
    if (more.fetchInfoSource === 'server') {
      const r = await apiPost<{ title: string; description: string; icon: string }>('/api/tools/getWebsiteInfo', { url });
      if (r.code !== 200 || !r.data) {
        toast.error(r.msg ?? '获取失败');
        return;
      }
      // 取到什么就覆盖什么：旧值只在本次没取到对应字段时保留
      const patch: Record<string, string> = {};
      const title = (r.data.title ?? '').trim();
      const desc = (r.data.description ?? '').trim();
      const icon = (r.data.icon || '').trim();
      if (title) patch.label = title;
      if (desc) patch.description = desc;
      if (icon) patch.icon = icon;
      form.setFieldsValue(patch);
      toast[title ? 'success' : 'warning'](title ? '已更新网站信息' : '只取到图标/描述，标题被站点拦截');
      return;
    }
    const host = hostOf(String(url));
    if (!host) {
      toast.error('无法解析链接域名');
      return;
    }
    if (more.fetchInfoSource === 'local') {
      form.setFieldsValue({
        label: form.getFieldValue('label') || '',
        description: form.getFieldValue('description') || `本地解析：${host}`,
        icon: `https://${host}/favicon.ico`,
      });
      toast.success('已用本地规则填充');
      return;
    }
    form.setFieldsValue({
      label: form.getFieldValue('label') || '',
      description: form.getFieldValue('description') || `网络获取：${host}`,
      icon: `https://${host}/favicon.ico`,
    });
    toast.success('已用网络图标填充');
  };

  return (
    <Modal open={open} title={card ? '编辑卡片' : '添加卡片'} onCancel={onClose} onOk={submit} okText="保存" cancelText="取消" destroyOnHidden width={560}>
      <Form form={form} layout="vertical" style={{ marginTop: 12 }}>
        <Form.Item label="卡片类型" name="type">
          <Select options={[
            { value: 'link', label: '普通链接' },
            { value: 'folder', label: '文件夹' },
          ]} />
        </Form.Item>
        {cardType !== 'folder' && (
          <>
            <Form.Item
              name="link"
              label="链接"
              rules={[{
                validator: (_, value) => (String(value ?? '').trim() ? Promise.resolve() : Promise.reject(new Error('请填写链接'))),
              }]}
            >
              <Input placeholder="https://example.com" addonAfter={<a onClick={fetchInfo}>获取信息</a>} />
            </Form.Item>
            <Form.Item name="internalLink" label="内部链接" extra="内网地址；网络模式为「内网优先」时优先使用">
              <Input placeholder="http://192.168.1.10:8080" />
            </Form.Item>
          </>
        )}
        <Form.Item name="label" label="标题" extra={cardType === 'folder' ? '留空会自动使用「文件夹」' : '留空会自动使用域名'}>
          <Input placeholder="卡片标题" />
        </Form.Item>
        <Form.Item name="description" label="描述">
          <Input placeholder="可选" />
        </Form.Item>
        <Form.Item name="icon" label="图标" extra="支持内置图标路径或外链 URL，留空回退 /logo.svg">
          <Input placeholder="/logo.svg" />
        </Form.Item>
        <div style={{ display: 'flex', gap: 12 }}>
          <Form.Item label="跨列 w" name="w" style={{ flex: 1 }}>
            <InputNumber min={1} max={4} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item label="跨行 h" name="h" style={{ flex: 1 }}>
            <InputNumber min={1} max={2} style={{ width: '100%' }} />
          </Form.Item>
        </div>
        <Form.Item label="展示样式" name="showType">
          <Select options={SHOW_TYPE_OPTIONS} />
        </Form.Item>
        <Form.Item label="图标内边距" name="iconPadding">
          <Slider min={0} max={4} marks={{ 0: '0', 2: '2', 4: '4' }} />
        </Form.Item>
        {cardType !== 'folder' && (
          <>
            <Form.Item label="打开方式" name="openTarget">
              <Select options={OPEN_TARGET_OPTIONS} />
            </Form.Item>
            <Form.Item label="网络模式" name="network" extra="不设置则跟随全局设置">
              <Select allowClear placeholder="跟随全局" options={[
                { value: 'public', label: '公网优先' },
                { value: 'private', label: '内网优先' },
              ]} />
            </Form.Item>
          </>
        )}
        {cardType === 'folder' && (
          <Form.Item label="子卡片">
            <Form.List name="children">
              {(fields, { add, remove }) => (
                <div className="folder-children">
                  {fields.map(({ key, name, ...restField }) => (
                    <div className="folder-child-row" key={key}>
                      <Form.Item {...restField} name={[name, 'label']} noStyle>
                        <Input placeholder="标题" />
                      </Form.Item>
                      <Form.Item {...restField} name={[name, 'link']} noStyle>
                        <Input placeholder="链接" />
                      </Form.Item>
                      <Form.Item {...restField} name={[name, 'icon']} noStyle>
                        <Input placeholder="图标" />
                      </Form.Item>
                      <Button size="small" danger type="text" onClick={() => remove(name)}>删除</Button>
                    </div>
                  ))}
                  <Button size="small" type="dashed" block onClick={() => add({ ...DEFAULT_CHILD })}>添加子卡片</Button>
                </div>
              )}
            </Form.List>
          </Form.Item>
        )}
      </Form>
    </Modal>
  );
}
