import { useEffect, useState } from 'react';
import { Button, Divider, Form, Input, Select, Tabs, Tag } from 'antd';
import { useApp } from '../model/store';
import { post as apiPost } from '../api/client';
import { toast } from '../ui/toast';
import { pullCloud, pushCloud } from '../api/cloud';
import { loadSiteConfig } from '../api/site';
import { CONSOLE_PATH } from '../shared/paths';
import { CODE_RE, EMAIL_RE, MSG, PASSWORD_MAX, PASSWORD_MIN, USERNAME_RE } from '../shared/rules';
import { usePending } from '../ui/usePending';
import { useIsMobile } from '../lib/useMediaQuery';

type ProfileValues = { nickname: string; sex: number; phone?: string; birthday?: string };
type PasswordValues = { oldPassword: string; newPassword: string };
type BindValues = { email: string; code: string };
type ForgotValues = { email: string; code: string; newPassword: string };

const sexOptions = [
  { value: 0, label: '保密' },
  { value: 1, label: '男' },
  { value: 2, label: '女' },
];

const pageStyle: React.CSSProperties = {
  minHeight: '100vh',
  background: '#f4f6fb',
  padding: '22px 16px 40px',
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'flex-start',
};

const wrapStyle: React.CSSProperties = { width: '100%', maxWidth: 560 };

/** 用户中心：嵌在设置主界面紧凑区块的弹窗中使用，桌面端与移动端共用账号与云同步逻辑 */
export function UserCenter({ embedded = false, initialTab = 'login', initialUserTab = 'overview' }: { embedded?: boolean; initialTab?: string; initialUserTab?: string } = {}) {
  const user = useApp((s) => s.user);
  const groups = useApp((s) => s.groups);
  const login = useApp((s) => s.login);
  const register = useApp((s) => s.register);
  const logout = useApp((s) => s.logout);
  const refreshMe = useApp((s) => s.refreshMe);
  const cloudSyncedAt = useApp((s) => s.cloudSyncedAt);
  const { pending, run } = usePending();
  const mobile = useIsMobile();
  const [tab, setTab] = useState(initialTab);
  const [userTab, setUserTab] = useState(initialUserTab);
  // 注册开关由控制台「功能配置」控制：关闭时隐藏注册页签
  const [registerEnabled, setRegisterEnabled] = useState(true);
  useEffect(() => { void loadSiteConfig().then((cfg) => setRegisterEnabled(cfg.features.registerEnabled)); }, []);
  const [profileForm] = Form.useForm<ProfileValues>();
  const [bindForm] = Form.useForm<BindValues>();
  const [forgotForm] = Form.useForm<ForgotValues>();

  useEffect(() => { setTab(initialTab); }, [initialTab]);
  useEffect(() => { setUserTab(initialUserTab); }, [initialUserTab]);

  // 用户信息变化（登录/刷新）后回填资料表单
  useEffect(() => {
    if (!user) return;
    profileForm.setFieldsValue({
      nickname: user.nickname || '',
      sex: Number(user.sex) || 0,
      phone: user.phone || '',
      birthday: user.birthday || '',
    });
  }, [user, profileForm]);

  const doLogin = (v: { username: string; password: string }) => run('auth', async () => {
    const err = await login(v.username, v.password);
    if (err) { toast.error(err); return; }
    toast.success('登录成功');
    // 新设备（本机从未同步过）登录后自动拉取云端，避免手动点一次才有多端数据
    if (useApp.getState().cloudSyncedAt === 0) {
      const pulled = await pullCloud();
      if (pulled.ok) {
        toast.success('已自动同步云端数据');
        if (pulled.changedWidgets) window.setTimeout(() => window.location.reload(), 700);
      }
    }
  });

  const doRegister = (v: { username: string; password: string; email?: string }) => run('auth', async () => {
    const err = await register(v.username, v.password, v.email);
    if (err) toast.error(err);
    else toast.success('注册并登录成功');
  });

  const doPushCloud = () => run('push', async () => {
    const r = await pushCloud();
    if (r.code === 200) toast.success('已推送到云端');
    else toast.error(r.msg ?? '推送失败');
  });

  const doPullCloud = () => run('pull', async () => {
    const pulled = await pullCloud();
    if (!pulled.ok) {
      toast.error(pulled.msg ?? '拉取失败');
      return;
    }
    toast.success('已从云端拉取数据');
    if (pulled.changedWidgets) window.setTimeout(() => window.location.reload(), 700);
  });

  const doSaveProfile = (v: ProfileValues) => run('profile', async () => {
    const r = await apiPost('/api/account/profile', {
      nickname: v.nickname ?? '',
      sex: Number(v.sex) || 0,
      phone: v.phone ?? '',
      birthday: v.birthday ?? '',
    });
    if (r.code === 200) {
      toast.success('资料已保存');
      await refreshMe();
    } else toast.error(r.msg ?? '保存失败');
  });

  const doChangePassword = (v: PasswordValues) => run('password', async () => {
    const r = await apiPost('/api/account/change-password', { oldPassword: v.oldPassword, newPassword: v.newPassword });
    if (r.code === 200) toast.success('密码已修改');
    else toast.error(r.msg ?? '修改失败');
  });

  const sendBindCode = () => {
    const email = String(bindForm.getFieldValue('email') ?? '').trim();
    if (!EMAIL_RE.test(email)) { toast.error('请输入正确的邮箱'); return; }
    void run('bind-code', async () => {
      const r = await apiPost('/api/account/send-email-code', { email, purpose: 'bind' });
      toast[r.code === 200 ? 'success' : 'error'](r.code === 200 ? '验证码已发送' : r.msg ?? '发送失败');
    });
  };

  const doBindEmail = (v: BindValues) => run('bind', async () => {
    const r = await apiPost('/api/account/bind-email', { email: v.email.trim(), code: v.code.trim() });
    if (r.code === 200) {
      toast.success('邮箱已绑定');
      bindForm.resetFields();
      await refreshMe();
    } else toast.error(r.msg ?? '绑定失败');
  });

  const sendResetCode = () => {
    const email = String(forgotForm.getFieldValue('email') ?? '').trim();
    if (!EMAIL_RE.test(email)) { toast.error('请输入正确的邮箱'); return; }
    void run('reset-code', async () => {
      const r = await apiPost('/api/account/send-email-code', { email, purpose: 'reset' });
      toast[r.code === 200 ? 'success' : 'error'](r.code === 200 ? '验证码已发送' : r.msg ?? '发送失败');
    });
  };

  const doResetPassword = (v: ForgotValues) => run('reset', async () => {
    const r = await apiPost('/api/account/reset-password', {
      email: v.email.trim(),
      code: v.code.trim(),
      newPassword: v.newPassword,
    });
    if (r.code === 200) {
      toast.success('密码已重置，请用新密码登录');
      setTab('login');
      forgotForm.resetFields();
    } else toast.error(r.msg ?? '重置失败');
  });

  const profileFormEl = (
    <Form form={profileForm} layout="vertical" onFinish={doSaveProfile}>
      <Form.Item name="nickname" label="昵称"><Input maxLength={32} /></Form.Item>
      <Form.Item name="sex" label="性别"><Select options={sexOptions} /></Form.Item>
      <Form.Item name="phone" label="手机号"><Input maxLength={20} /></Form.Item>
      <Form.Item name="birthday" label="生日"><Input placeholder="YYYY-MM-DD" maxLength={10} /></Form.Item>
      <Button type="primary" htmlType="submit" loading={pending === 'profile'} block>保存资料</Button>
    </Form>
  );

  const securityFormEl = (
    <div>
      <Form layout="vertical" onFinish={doChangePassword}>
        <Form.Item name="oldPassword" label="原密码" rules={[{ required: true }]}>
          <Input.Password autoComplete="current-password" />
        </Form.Item>
        <Form.Item name="newPassword" label="新密码" rules={[{ required: true, min: PASSWORD_MIN, max: PASSWORD_MAX }]}>
          <Input.Password autoComplete="new-password" />
        </Form.Item>
        <Button type="primary" htmlType="submit" loading={pending === 'password'} block>修改密码</Button>
      </Form>
      <Divider style={{ margin: '20px 0 12px' }}>绑定邮箱</Divider>
      <Form form={bindForm} layout="vertical" onFinish={doBindEmail}>
        <Form.Item label="邮箱" required style={{ marginBottom: 0 }}>
          <div className="um-inline">
            <Form.Item name="email" noStyle rules={[{ required: true, pattern: EMAIL_RE, message: MSG.email }]}>
              <Input placeholder={user?.email || '邮箱地址'} />
            </Form.Item>
            <Button onClick={sendBindCode} loading={pending === 'bind-code'}>发送验证码</Button>
          </div>
        </Form.Item>
        <Form.Item name="code" label="验证码" rules={[{ required: true, pattern: CODE_RE, message: '请输入 6 位验证码' }]}>
          <Input maxLength={6} />
        </Form.Item>
        <Button type="primary" htmlType="submit" loading={pending === 'bind'} block>绑定邮箱</Button>
      </Form>
    </div>
  );

  const loginFormEl = (
    <Form layout="vertical" onFinish={doLogin}>
      <Form.Item name="username" label="用户名 / 邮箱" rules={[{ required: true }]}><Input autoComplete="username" /></Form.Item>
      <Form.Item name="password" label="密码" rules={[{ required: true }]}><Input.Password autoComplete="current-password" /></Form.Item>
      <Button type="primary" htmlType="submit" loading={pending === 'auth'} block>登录</Button>
    </Form>
  );

  const registerFormEl = (
    <Form layout="vertical" onFinish={doRegister}>
      <Form.Item name="username" label="用户名" rules={[{ required: true, pattern: USERNAME_RE, message: '字母开头，3-20 位' }]}><Input /></Form.Item>
      <Form.Item name="password" label="密码" rules={[{ required: true, min: PASSWORD_MIN, max: PASSWORD_MAX }]}><Input.Password /></Form.Item>
      <Form.Item name="email" label="邮箱（可选）"><Input /></Form.Item>
      <Button type="primary" htmlType="submit" loading={pending === 'auth'} block>注册并登录</Button>
    </Form>
  );

  const forgotFormEl = (
    <Form form={forgotForm} layout="vertical" onFinish={doResetPassword}>
      <Form.Item label="邮箱" required style={{ marginBottom: 0 }}>
        <div className="um-inline">
          <Form.Item name="email" noStyle rules={[{ required: true, pattern: EMAIL_RE, message: MSG.email }]}>
            <Input placeholder="注册邮箱" />
          </Form.Item>
          <Button onClick={sendResetCode} loading={pending === 'reset-code'}>发送验证码</Button>
        </div>
      </Form.Item>
      <Form.Item name="code" label="验证码" rules={[{ required: true, pattern: CODE_RE, message: '请输入 6 位验证码' }]}>
        <Input maxLength={6} />
      </Form.Item>
      <Form.Item name="newPassword" label="新密码" rules={[{ required: true, min: PASSWORD_MIN, max: PASSWORD_MAX }]}>
        <Input.Password autoComplete="new-password" />
      </Form.Item>
      <Button type="primary" htmlType="submit" loading={pending === 'reset'} block>重置密码</Button>
    </Form>
  );

  const overview = user && (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
        <div style={{ width: 44, height: 44, borderRadius: '50%', background: '#e6f4ff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600 }}>
          {user.username.slice(0, 1).toUpperCase()}
        </div>
        <div>
          <div style={{ fontWeight: 600 }}>{user.nickname || user.username}</div>
          <div style={{ fontSize: 12, color: 'rgba(0,0,0,.45)' }}>{user.email || '未绑定邮箱'}</div>
        </div>
        {user.userType === 1 && <Tag color="gold" style={{ marginLeft: 'auto' }}>管理员</Tag>}
      </div>
      <Divider style={{ margin: '12px 0' }} />
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {user.userType === 1 && <Button type="primary" onClick={() => (location.href = CONSOLE_PATH)}>管理后台</Button>}
        <Button danger onClick={() => { logout(); toast.success('已退出'); }}>退出登录</Button>
      </div>
      <Divider style={{ margin: '14px 0 10px' }}>云端同步</Divider>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <Button type="primary" loading={pending === 'push'} disabled={!!pending} onClick={() => { void doPushCloud(); }}>推送至云端</Button>
        <Button loading={pending === 'pull'} disabled={!!pending} onClick={() => { void doPullCloud(); }}>从云端拉取</Button>
      </div>
      <div style={{ fontSize: 12, color: 'rgba(0,0,0,.45)', marginTop: 10 }}>
        云端同步内容：全部分组与卡片（含链接/图标/文件夹/小组件）、当前分组、所有设置项、搜索引擎列表、便签/倒计时/内嵌页/搜索历史/待办清单。新设备登录会自动拉取一次。
      </div>
      <div style={{ fontSize: 12, color: 'rgba(0,0,0,.35)', marginTop: 2 }}>
        上次同步：{cloudSyncedAt ? new Date(cloudSyncedAt).toLocaleString('zh-CN', { hour12: false }) : '本设备尚未同步'}
      </div>
    </div>
  );

  if (mobile) {
    const cardCount = groups.reduce((n, g) => n + g.cards.length, 0);
    const widgetCount = groups.reduce((n, g) => n + g.cards.filter((c) => c.type === 'widget').length, 0);
    const goHome = () => { window.location.href = '/'; };
    const authTabs = [
      { key: 'login', label: '登录' },
      ...(registerEnabled ? [{ key: 'register', label: '注册' }] : []),
      { key: 'forgot', label: '忘记密码' },
    ];
    return (
      <div style={embedded ? { ...pageStyle, padding: 0, background: 'transparent', minHeight: 0 } : pageStyle}
        className={`user-center-page${embedded ? ' user-center-embedded' : ''}`}>
        <div style={wrapStyle} className="user-center-wrap">
          {!embedded && (
            <div className="um-head">
              <button type="button" className="um-back" onClick={goHome} aria-label="返回主页">‹</button>
              <h1>{user ? '用户中心' : '登录 / 注册'}</h1>
              <span className="um-head-gap" />
            </div>
          )}

          {user ? (
            <>
              <div className="um-profile">
                <span className="um-avatar">{user.username.slice(0, 1).toUpperCase()}</span>
                <div className="um-profile-copy">
                  <div className="um-name">{user.nickname || user.username}</div>
                  <div className="um-email">{user.email || '未绑定邮箱'}</div>
                </div>
                {user.userType === 1 && <em className="um-role">管理员</em>}
              </div>
              <div className="um-tabs" role="tablist">
                {[
                  { key: 'overview', label: '概览' },
                  { key: 'profile', label: '资料' },
                  { key: 'security', label: '安全' },
                ].map((t) => (
                  <button key={t.key} type="button" role="tab" aria-selected={userTab === t.key}
                    className={userTab === t.key ? 'on' : ''} onClick={() => setUserTab(t.key)}>{t.label}</button>
                ))}
              </div>
              {userTab === 'overview' && (
                <div className="um-content">
                  <div className="um-stats">
                    <div className="um-stat"><b>{groups.length}</b><small>分组</small></div>
                    <div className="um-stat"><b>{cardCount}</b><small>卡片</small></div>
                    <div className="um-stat"><b>{widgetCount}</b><small>小组件</small></div>
                  </div>
                  <div className="um-card">
                    <div className="um-card-title">云端同步</div>
                    <div className="um-row">
                      <div className="um-row-copy">
                        <b>推送至云端</b>
                        <small>上次同步：{cloudSyncedAt ? new Date(cloudSyncedAt).toLocaleString('zh-CN', { hour12: false }) : '本设备尚未同步'}</small>
                      </div>
                      <Button type="primary" loading={pending === 'push'} disabled={!!pending} onClick={() => { void doPushCloud(); }}>推送</Button>
                    </div>
                    <div className="um-row">
                      <div className="um-row-copy">
                        <b>从云端拉取</b>
                        <small>新设备登录会自动拉取一次</small>
                      </div>
                      <Button loading={pending === 'pull'} disabled={!!pending} onClick={() => { void doPullCloud(); }}>拉取</Button>
                    </div>
                  </div>
                  <div className="um-note">
                    云端保存全部分组与卡片、当前分组、设置项、搜索引擎与小组件文本数据；新设备登录后自动拉取一次。
                  </div>
                  {user.userType === 1 && (
                    <button type="button" className="um-ghost-btn" onClick={() => { window.location.href = CONSOLE_PATH; }}>管理后台</button>
                  )}
                  <button type="button" className="um-logout" onClick={() => { logout(); toast.success('已退出'); }}>退出登录</button>
                </div>
              )}
              {userTab === 'profile' && <div className="um-content um-panel">{profileFormEl}</div>}
              {userTab === 'security' && <div className="um-content um-panel">{securityFormEl}</div>}
            </>
          ) : (
            <>
              <div className="um-tabs" role="tablist">
                {authTabs.map((t) => (
                  <button key={t.key} type="button" role="tab" aria-selected={tab === t.key}
                    className={tab === t.key ? 'on' : ''} onClick={() => setTab(t.key)}>{t.label}</button>
                ))}
              </div>
              <div className="um-content um-panel">
                {tab === 'login' && loginFormEl}
                {tab === 'register' && registerEnabled && registerFormEl}
                {tab === 'forgot' && forgotFormEl}
              </div>
              <div className="um-note">登录后可使用云端同步与分享功能。</div>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div style={embedded ? { ...pageStyle, padding: 0, background: 'transparent', minHeight: 0 } : pageStyle}
      className={`user-center-page${embedded ? ' user-center-embedded' : ''}`}>
      <div style={wrapStyle} className="user-center-wrap">
        {!embedded && (
          <div className="user-center-head" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 14 }}>
            <div>
              <div style={{ fontSize: 18, fontWeight: 700, letterSpacing: '-.02em' }}>{user ? '用户中心' : '登录 / 注册'}</div>
              <div style={{ fontSize: 12, color: 'rgba(0,0,0,.45)', marginTop: 2 }}>
                {user ? '账号资料、安全设置与云端同步' : '登录后可使用云端同步与分享功能'}
              </div>
            </div>
            <Button onClick={() => (window.location.href = '/')}>返回主页</Button>
          </div>
        )}
        <div className="user-center-card" style={{ background: '#fff', border: '1px solid #e7eaf1', borderRadius: 14, padding: '14px 18px', boxShadow: '0 1px 2px rgb(0 0 0 / 4%)' }}>
          {user ? (
            <Tabs
              activeKey={userTab}
              onChange={setUserTab}
              items={[
                { key: 'overview', label: '概览', children: overview },
                { key: 'profile', label: '资料', children: profileFormEl },
                { key: 'security', label: '安全', children: securityFormEl },
              ]}
            />
          ) : (
            <Tabs
              activeKey={tab}
              onChange={setTab}
              items={[
                { key: 'login', label: '登录', children: loginFormEl },
                ...(registerEnabled ? [{ key: 'register', label: '注册', children: registerFormEl }] : []),
                { key: 'forgot', label: '忘记密码', children: forgotFormEl },
              ]}
            />
          )}
        </div>
      </div>
    </div>
  );
}
