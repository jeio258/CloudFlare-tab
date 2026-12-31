import { useEffect } from 'react';
import { Form, Input, Modal, Select, Button } from 'antd';
import { AntdTheme } from '../ui/antdTheme';
import { createCardId, useApp } from '../model/store';
import { createCard } from '../model/defaults';
import { DEFAULT_ICON, DEFAULT_OPEN_TARGET, OPEN_TARGET_OPTIONS } from '../model/constants';
import { requestWebsiteInfo } from '../api/siteInfo';
import { hostOf } from '../layout/cards/cardLink';
import { faviconFallbackUrl } from '../shared/icons';
import type { CardItem } from '../model/types';
import { toast } from '../ui/toast';

interface Props {
  open: boolean;
  card: CardItem | null;
  onClose: () => void;
}

const DEFAULT_CHILD = { label: '', link: '', icon: DEFAULT_ICON };

/** 子卡片只维护标题/链接/图标，其余字段保留原值或回退默认。 */
const normalizeChild = (child: Partial<CardItem>): CardItem =>
  createCard({
    id: child.id ?? createCardId(),
    label: child.label ?? '',
    description: child.description ?? '',
    link: child.link ?? '',
    icon: child.icon || DEFAULT_ICON,
    openTarget: child.openTarget ?? DEFAULT_OPEN_TARGET,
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
        openTarget: DEFAULT_OPEN_TARGET,
        children: [],
      }
    );
  }, [open, card, form]);

  const submit = async () => {
    const v = await form.validateFields();
    const type = (v.type ?? 'link') as CardItem['type'];
    const label = String(v.label ?? '').trim() || (type === 'folder' ? '文件夹' : '');
    const icon = String(v.icon ?? '').trim() || '/logo.svg';
    const payload: Omit<CardItem, 'id'> = {
      type,
      label,
      description: String(v.description ?? ''),
      link: type === 'link' ? String(v.link ?? '') : '',
      icon,
      w: 2,
      h: 1,
      openTarget: type === 'folder' ? 'global' : (v.openTarget ?? 'global'),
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
      const r = await requestWebsiteInfo(url);
      if (r.code !== 200 || !r.data) {
        toast.error(r.msg ?? '获取失败');
        return;
      }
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
    form.setFieldsValue({
      label: form.getFieldValue('label') || '',
      description: form.getFieldValue('description') || `站点：${host}`,
      icon: faviconFallbackUrl(`https://${host}/`),
    });
    toast.success('已用本地规则填充');
  };

  return (
    <AntdTheme>
    <Modal open={open} className="card-edit-modal" title={card ? '编辑卡片' : '添加卡片'} onCancel={onClose} onOk={submit} okText="保存" cancelText="取消" destroyOnHidden width={500}>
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
        <Form.Item name="label" label="标题" extra={cardType === 'folder' ? '留空会自动使用「文件夹」' : '留空则显示为空标题，可用「获取信息」补全'}>
          <Input placeholder="卡片标题" />
        </Form.Item>
        <Form.Item name="description" label="描述">
          <Input placeholder="可选" />
        </Form.Item>
        <Form.Item name="icon" label="图标" extra="支持内置图标路径或外链 URL，留空回退 /logo.svg">
          <Input placeholder="/logo.svg" />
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
    </AntdTheme>
  );
}
