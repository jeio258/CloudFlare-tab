import { Button, Input, Popconfirm } from 'antd';
import { useApp } from '../../model/store';

export function Groups() {
  const groups = useApp((s) => s.groups);
  const add = useApp((s) => s.addGroup);
  const rename = useApp((s) => s.renameGroup);
  const remove = useApp((s) => s.removeGroup);
  return (
    <>
      <h4>分组</h4>
      {groups.map((g) => (
        <div className="row" key={g.id}>
          <Input value={g.name} style={{ width: 200 }} onChange={(e) => rename(g.id, e.target.value)} />
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span className="hint">{g.cards.length} 张卡片</span>
            <Popconfirm title="删除该分组及其卡片？" onConfirm={() => remove(g.id)}>
              <Button size="small" danger>删除</Button>
            </Popconfirm>
          </div>
        </div>
      ))}
      <Button style={{ marginTop: 12 }} onClick={() => add(`分组 ${groups.length + 1}`)}>新增分组</Button>
    </>
  );
}
