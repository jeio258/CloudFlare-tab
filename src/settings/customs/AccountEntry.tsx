import { useState } from 'react';
import { Modal } from 'antd';
import { useApp } from '../../model/store';
import { UserCenter } from '../../pages/UserCenter';
import { CONSOLE_PATH } from '../../shared/paths';
import { toast } from '../../ui/toast';

type AccountModalMode = 'login' | 'forgot' | 'profile' | 'security' | 'sync';

/** 设置 → 主界面顶部：用户中心紧凑区块，具体表单通过弹窗承载 */
export function AccountEntry() {
  const user = useApp((s) => s.user);
  const logout = useApp((s) => s.logout);
  const [modalOpen, setModalOpen] = useState(false);
  const [mode, setMode] = useState<AccountModalMode>('login');

  const open = (next: AccountModalMode) => {
    setMode(next);
    setModalOpen(true);
  };

  const initialTab = mode === 'forgot' ? 'forgot' : 'login';
  const initialUserTab = mode === 'profile' ? 'profile' : mode === 'security' ? 'security' : 'overview';
  const modalTitle = mode === 'forgot' ? '找回密码' : mode === 'login' ? '登录 / 注册'
    : mode === 'profile' ? '资料设置' : mode === 'security' ? '安全设置' : '云端同步';

  return (
    <>
      <h4>用户中心</h4>
      <div className="account-block">
        {user ? (
          <>
            <div className="account-main">
              <span className="account-avatar">{user.username.slice(0, 1).toUpperCase()}</span>
              <div className="account-copy">
                <div className="account-name">
                  {user.nickname || user.username}
                  {user.userType === 1 && <em className="account-role">管理员</em>}
                </div>
                <div className="account-sub">{user.email || '未绑定邮箱'}</div>
              </div>
              <span className="account-state">已登录</span>
            </div>
            <div className="account-actions">
              <button type="button" className="account-btn" onClick={() => open('profile')}>资料设置</button>
              <button type="button" className="account-btn" onClick={() => open('security')}>安全设置</button>
              <button type="button" className="account-btn" onClick={() => open('sync')}>云端同步</button>
              {user.userType === 1 && (
                <button type="button" className="account-btn" onClick={() => { window.location.href = CONSOLE_PATH; }}>管理后台</button>
              )}
              <button type="button" className="account-btn danger" onClick={() => { logout(); toast.success('已退出'); }}>退出登录</button>
            </div>
          </>
        ) : (
          <>
            <div className="account-main">
              <span className="account-avatar ghost">?</span>
              <div className="account-copy">
                <div className="account-name">未登录</div>
                <div className="account-sub">登录后可同步卡片与设置到云端</div>
              </div>
              <span className="account-state off">未登录</span>
            </div>
            <div className="account-actions">
              <button type="button" className="account-btn primary" onClick={() => open('login')}>登录 / 注册</button>
              <button type="button" className="account-btn ghost" onClick={() => open('forgot')}>找回密码</button>
            </div>
          </>
        )}
      </div>

      <Modal
        open={modalOpen}
        title={modalTitle}
        footer={null}
        onCancel={() => setModalOpen(false)}
        width={520}
        className="account-center-modal"
        destroyOnHidden
      >
        <UserCenter embedded initialTab={initialTab} initialUserTab={initialUserTab} />
      </Modal>
    </>
  );
}
