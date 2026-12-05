/** antd 样式预热：空闲时在不可见容器里渲染一次常用组件，首次打开面板不再付出 cssinjs 生成成本 */
import { Button, Drawer, Form, Input, InputNumber, Modal, Segmented, Select, Slider, Switch, Table, Tag } from 'antd';

const rows = [{ key: 'warm', name: '预热', value: 1 }];

export default function StylePrimer() {
  return (
    <div aria-hidden style={{ position: 'fixed', left: -9999, top: 0, width: 320, opacity: 0, pointerEvents: 'none' }}>
      <Drawer open={false} forceRender width={320} title="预热"><Input /></Drawer>
      <Modal open={false} forceRender title="预热"><Input /></Modal>
      <Switch checked size="small" />
      <Select value="a" options={[{ value: 'a', label: 'A' }]} />
      <Slider value={10} />
      <InputNumber value={1} />
      <Input />
      <Button>预热</Button>
      <Segmented options={['a', 'b']} value="a" />
      <Tag>预热</Tag>
      <Form layout="vertical"><Form.Item label="预热"><Input /></Form.Item></Form>
      <Table size="small" dataSource={rows} columns={[{ title: '预热', dataIndex: 'name' }]} pagination={false} />
    </div>
  );
}
