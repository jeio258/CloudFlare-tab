import { Button, Input } from 'antd';
import { useApp } from '../../model/store';
import { newId } from '../../model/constants';

export function Engines() {
  const engines = useApp((s) => s.engines);
  const add = useApp((s) => s.addEngine);
  const upd = useApp((s) => s.updateEngine);
  const rm = useApp((s) => s.removeEngine);
  return (
    <>
      <h4>搜索引擎列表</h4>
      {engines.map((e) => (
        <div className="row" key={e.key}>
          <div style={{ display: 'flex', gap: 8 }}>
            <Input value={e.name} style={{ width: 100 }} onChange={(ev) => upd(e.key, { name: ev.target.value })} />
            <Input value={e.url} style={{ width: 260 }} placeholder="用 %s 代替搜索词" onChange={(ev) => upd(e.key, { url: ev.target.value })} />
            <Input value={e.icon} style={{ width: 140 }} placeholder="图标地址" onChange={(ev) => upd(e.key, { icon: ev.target.value })} />
          </div>
          <Button size="small" danger onClick={() => rm(e.key)}>删除</Button>
        </div>
      ))}
      <Button style={{ marginTop: 12 }} onClick={() => add({ key: newId(), name: '新引擎', url: 'https://www.baidu.com/s?wd=', icon: '/engines/baidu.svg' })}>新增</Button>
    </>
  );
}
