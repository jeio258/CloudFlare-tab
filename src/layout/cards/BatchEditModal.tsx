import { useEffect } from 'react';
import { Form, Modal, Select } from 'antd';
import { AntdTheme } from '../../ui/antdTheme';
import { useApp } from '../../model/store';
import type { CardItem, OpenTarget } from '../../model/types';
import { OPEN_TARGET_OPTIONS } from '../../model/constants';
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
  openTarget?: OpenTarget;
}

/** 批量编辑：打开方式 */
export function BatchEditModal({ open, ids, onClose, onApplied }: Props) {
  const [form] = Form.useForm<BatchFormValues>();
  const updateCards = useApp((s) => s.updateCards);

  useEffect(() => {
    if (open) form.resetFields();
  }, [open, form]);

  const submit = async () => {
    const v = await form.validateFields();
    const patch: Partial<CardItem> = {};
    if (v.openTarget) patch.openTarget = v.openTarget;
    if (!Object.keys(patch).length) {
      toast.info('未选择要修改的字段');
      return;
    }
    updateCards(ids, patch);
    toast.success(`已批量编辑 ${ids.length} 张卡片`);
    onApplied();
  };

  return (
    <AntdTheme>
      <Modal
        className="batch-edit-modal"
        open={open}
        title={`批量编辑（已选 ${ids.length} 张）`}
        onCancel={onClose}
        onOk={submit}
        okText="应用"
        cancelText="取消"
        destroyOnHidden
      >
        <Form form={form} layout="vertical" style={{ marginTop: 12 }}>
          <Form.Item label="打开方式" name="openTarget">
            <Select allowClear placeholder="不修改" options={OPEN_TARGET_OPTIONS} />
          </Form.Item>
        </Form>
      </Modal>
    </AntdTheme>
  );
}
