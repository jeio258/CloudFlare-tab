import { useEffect } from 'react';
import { Form, InputNumber, Modal, Select } from 'antd';
import { useApp } from '../../model/store';
import type { CardItem, OpenTarget, ShowType } from '../../model/types';
import { OPEN_TARGET_OPTIONS, SHOW_TYPE_OPTIONS } from '../../model/constants';
import './cards.css';
import { toast } from '../../ui/toast';

interface Props {
  open: boolean;
  ids: string[];
  onClose: () => void;
  /** 应用成功后由调用方退出多选状态 */
  onApplied: () => void;
}

interface BatchFormValues {
  showType?: ShowType;
  w?: number | null;
  h?: number | null;
  iconPadding?: number | null;
  openTarget?: OpenTarget;
}

/** 真批量：只有显式选择的字段才会写入选中卡片，留空/清空 = 不修改。 */
export function BatchEditModal({ open, ids, onClose, onApplied }: Props) {
  const [form] = Form.useForm<BatchFormValues>();
  const updateCards = useApp((s) => s.updateCards);

  useEffect(() => {
    if (open) form.resetFields();
  }, [open, form]);

  const submit = async () => {
    const v = await form.validateFields();
    const patch: Partial<CardItem> = {};
    if (v.showType) patch.showType = v.showType;
    if (typeof v.w === 'number') patch.w = v.w;
    if (typeof v.h === 'number') patch.h = v.h;
    if (typeof v.iconPadding === 'number') patch.iconPadding = v.iconPadding;
    if (v.openTarget) patch.openTarget = v.openTarget;

    const count = Object.keys(patch).length;
    if (!count) {
      toast.info('未选择要修改的字段');
      return;
    }
    updateCards(ids, patch);
    toast.success(`已批量编辑 ${ids.length} 张卡片（${count} 项字段）`);
    onApplied();
  };

  return (
    <Modal
      open={open}
      title={`批量编辑（已选 ${ids.length} 张）`}
      onCancel={onClose}
      onOk={submit}
      okText="应用"
      cancelText="取消"
      destroyOnHidden
    >
      <Form form={form} layout="vertical" style={{ marginTop: 12 }}>
        <Form.Item label="展示样式" name="showType">
          <Select allowClear placeholder="不修改" options={SHOW_TYPE_OPTIONS} />
        </Form.Item>
        <Form.Item label="跨列 w" name="w" extra="1~4 列">
          <InputNumber min={1} max={4} placeholder="不修改" style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item label="跨行 h" name="h" extra="1~2 行">
          <InputNumber min={1} max={2} placeholder="不修改" style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item label="图标内边距" name="iconPadding" extra="0~4">
          <InputNumber min={0} max={4} placeholder="不修改" style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item label="打开方式" name="openTarget">
          <Select allowClear placeholder="不修改" options={OPEN_TARGET_OPTIONS} />
        </Form.Item>
      </Form>
    </Modal>
  );
}
