import { useEffect } from 'react';
import { Form, Input, InputNumber, Modal, Select } from 'antd';

export interface ModalField {
  name: string;
  label: string;
  type?: 'text' | 'password' | 'number' | 'select' | 'textarea';
  options?: Array<{ label: string; value: string | number }>;
  placeholder?: string;
  required?: boolean;
}

type Values = Record<string, unknown>;

const control = (f: ModalField) => {
  if (f.type === 'number') return <InputNumber style={{ width: '100%' }} placeholder={f.placeholder} />;
  if (f.type === 'select') return <Select options={f.options} placeholder={f.placeholder ?? `请选择${f.label}`} />;
  if (f.type === 'textarea') return <Input.TextArea rows={3} placeholder={f.placeholder} />;
  if (f.type === 'password') return <Input.Password placeholder={f.placeholder} />;
  return <Input placeholder={f.placeholder} />;
};

/** 通用表单弹窗：编辑行 / 新建用户 / 编辑资料共用 */
export function FieldModal({ open, title, fields, initialValues, onCancel, onSubmit, confirmLoading }: {
  open: boolean;
  title: string;
  fields: ModalField[];
  initialValues?: Values;
  onCancel: () => void;
  onSubmit: (values: Values) => void;
  confirmLoading?: boolean;
}) {
  const [form] = Form.useForm();

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue(initialValues ?? {});
  }, [open, form, initialValues]);

  return (
    <Modal
      open={open}
      title={title}
      onCancel={onCancel}
      confirmLoading={confirmLoading}
      okText="保存"
      cancelText="取消"
      destroyOnHidden
      onOk={async () => {
        const values = (await form.validateFields()) as Values;
        onSubmit(values);
      }}
    >
      <Form form={form} layout="vertical" style={{ marginTop: 12 }}>
        {fields.map((f) => (
          <Form.Item
            key={f.name}
            name={f.name}
            label={f.label}
            rules={f.required ? [{ required: true, message: `请输入${f.label}` }] : undefined}
          >
            {control(f)}
          </Form.Item>
        ))}
      </Form>
    </Modal>
  );
}
