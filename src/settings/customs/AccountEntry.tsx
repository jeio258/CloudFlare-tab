import { Button } from 'antd';
import { useApp } from '../../model/store';
import { USER_PATH } from '../../shared/paths';

/** 设置 → 主界面顶部：用户中心入口（跳转到独立页面 /user，不再使用弹窗） */
export function AccountEntry() {
  const user = useApp((s) => s.user);
  return (
    <>
      <h4>用户中心</h4>
      <div className="settings-group">
        <div className="row">
          <div>
            <div className="label">用户中心</div>
            <div className="hint">
              {user ? `${user.nickname || user.username} · 资料 / 密码 / 邮箱 / 云同步` : '登录 / 注册 / 找回密码 / 云同步'}
            </div>
          </div>
          <Button type="primary" onClick={() => { window.location.href = USER_PATH; }}>打开用户中心</Button>
        </div>
      </div>
    </>
  );
}
