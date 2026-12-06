import { useEffect, useState } from 'react';
import { Button, Divider, Form, Input, Modal, Select, Tabs, Tag } from 'antd';
import { useApp } from '../model/store';
import { post as apiPost } from '../api/client';
import { toast } from '../ui/toast';
import { pullCloud, pushCloud } from '../api/cloud';
import { loadSiteConfig } from '../api/site';
import { CONSOLE_PATH } from '../shared/paths';
import { CODE_RE, EMAIL_RE, MSG, PASSWORD_MAX, PASSWORD_MIN, USERNAME_RE } from '../shared/rules';

type ProfileValues = { nickname: string; sex: number; phone?: string; birthday?: string };
type PasswordValues = { oldPassword: string; newPassword: string };
type BindValues = { email: string; code: string };
type ForgotValues = { email: string; code: string; newPassword: string };

const sexOptions = [
  { value: 0, label: '保密' },
  { value: 1, label: '男' },
  { value: 2, label: '女' },
];

export function UserPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, login, register, logout } = useApp();
  const refreshMe = useApp((s) => s.refreshMe);
  const [tab, setTab] = useState('login');
  const [userTab, setUserTab] = useState('overview');
  // 注册开关由控制台「功能配置」控制：关闭时隐藏注册页签
  const [registerEnabled, setRegisterEnabled] = useState(true);
  useEffect(() => { void loadSiteConfig().then((cfg) => setRegisterEnabled(cfg.features.registerEnabled)); }, []);
  const [loading, setLoading] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [sendingBind, setSendingBind] = useState(false);
  const [savingBind, setSavingBind] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [profileForm] = Form.useForm<ProfileValues>();
  const [bindForm] = Form.useForm<BindValues>();
  const [forgotForm] = Form.useForm<ForgotValues>();

  // 用户信息变化（登录/刷新）后回填资料表单
  useEffect(() => {
    if (!open || !user) return;
    profileForm.setFieldsValue({
      nickname: user.nickname || '',
      sex: Number(user.sex) || 0,
      phone: user.phone || '',
      birthday: user.birthday || '',
    });
  }, [open, user, profileForm]);

  const doLogin = async (v: { username: string; password: string }) => {
    setLoading(true);
    const err = await login(v.username, v.password);
    setLoading(false);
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
    onClose();
  };

  const doRegister = async (v: { username: string; password: string; email?: string }) => {
    setLoading(true);
    const err = await register(v.username, v.password, v.email);
    setLoading(false);
    if (err) toast.error(err);
    else { toast.success('注册并登录成功'); onClose(); }
  };

  const sync = async (dir: 'push' | 'pull') => {
    if (dir === 'push') {
      const r = await pushCloud();
      toast[r.code === 200 ? 'success' : 'error'](r.code === 200 ? '已推送云端' : r.msg ?? '推送失败');
      return;
    }
    const r = await pullCloud();
    if (!r.ok) { toast.warning(r.msg ?? '拉取失败'); return; }
    toast.success('已从云端恢复');
    // 小组件内容是本地存储，写入后需要刷新一次才能被组件读到
    if (r.changedWidgets) window.setTimeout(() => window.location.reload(), 700);
  };

  const doSaveProfile = async (v: ProfileValues) => {
    setSavingProfile(true);
    const r = await apiPost('/api/account/profile', {
      nickname: v.nickname ?? '',
      sex: Number(v.sex) || 0,
      phone: v.phone ?? '',
      birthday: v.birthday ?? '',
    });
    setSavingProfile(false);
    if (r.code === 200) {
      toast.success('资料已保存');
      await refreshMe();
    } else toast.error(r.msg ?? '保存失败');
  };

  const doChangePassword = async (v: PasswordValues) => {
    setSavingPassword(true);
    const r = await apiPost('/api/account/change-password', { oldPassword: v.oldPassword, newPassword: v.newPassword });
    setSavingPassword(false);
    if (r.code === 200) toast.success('密码已修改');
    else toast.error(r.msg ?? '修改失败');
  };

  const sendBindCode = async () => {
    const email = String(bindForm.getFieldValue('email') ?? '').trim();
    if (!EMAIL_RE.test(email)) { toast.error('请输入正确的邮箱'); return; }
    setSendingBind(true);
    const r = await apiPost('/api/account/send-email-code', { email, purpose: 'bind' });
    setSendingBind(false);
    toast[r.code === 200 ? 'success' : 'error'](r.code === 200 ? '验证码已发送' : r.msg ?? '发送失败');
  };

  const doBindEmail = async (v: BindValues) => {
    setSavingBind(true);
    const r = await apiPost('/api/account/bind-email', { email: v.email.trim(), code: v.code.trim() });
    setSavingBind(false);
    if (r.code === 200) {
      toast.success('邮箱已绑定');
      bindForm.resetFields();
      await refreshMe();
    } else toast.error(r.msg ?? '绑定失败');
  };

  const sendResetCode = async () => {
    const email = String(forgotForm.getFieldValue('email') ?? '').trim();
    if (!EMAIL_RE.test(email)) { toast.error('请输入正确的邮箱'); return; }
    setSendingReset(true);
    const r = await apiPost('/api/account/send-email-code', { email, purpose: 'reset' });
    setSendingReset(false);
    toast[r.code === 200 ? 'success' : 'error'](r.code === 200 ? '验证码已发送' : r.msg ?? '发送失败');
  };

  const doResetPassword = async (v: ForgotValues) => {
    setResetting(true);
    const r = await apiPost('/api/account/reset-password', {
      email: v.email.trim(),
      code: v.code.trim(),
      newPassword: v.newPassword,
    });
    setResetting(false);
    if (r.code === 200) {
      toast.success('密码已重置，请用新密码登录');
      setTab('login');
      forgotForm.resetFields();
    } else toast.error(r.msg ?? '重置失败');
  };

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
        <Button onClick={() => sync('push')}>推送云端</Button>
        <Button onClick={() => sync('pull')}>拉取云端</Button>
        {user.userType === 1 && <Button type="primary" onClick={() => (location.href = CONSOLE_PATH)}>管理后台</Button>}
        <Button danger onClick={() => { logout(); toast.success('已退出'); }}>退出登录</Button>
      </div>
      <div style={{ fontSize: 12, color: 'rgba(0,0,0,.45)', marginTop: 8 }}>
        云端同步内容：全部分组与卡片（含链接/图标/文件夹/小组件）、当前分组、所有设置项、搜索引擎列表、便签/倒计时/内嵌页/搜索历史。
      </div>
      <div style={{ fontSize: 12, color: 'rgba(0,0,0,.35)', marginTop: 2 }}>
        上次同步：{useApp.getState().cloudSyncedAt ? new Date(useApp.getState().cloudSyncedAt).toLocaleString('zh-CN', { hour12: false }) : '本设备尚未同步'}
      </div>
    </div>
  );

  return (
    <Modal open={open} onCancel={onClose} footer={null} width={420} title={user ? '用户中心' : '登录 / 注册'}>
      {user ? (
        <Tabs
          activeKey={userTab}
          onChange={setUserTab}
          items={[
            { key: 'overview', label: '概览', children: overview },
            {
              key: 'profile', label: '资料',
              children: (
                <Form form={profileForm} layout="vertical" onFinish={doSaveProfile}>
                  <Form.Item name="nickname" label="昵称"><Input maxLength={32} /></Form.Item>
                  <Form.Item name="sex" label="性别"><Select options={sexOptions} /></Form.Item>
                  <Form.Item name="phone" label="手机号"><Input maxLength={20} /></Form.Item>
                  <Form.Item name="birthday" label="生日"><Input placeholder="YYYY-MM-DD" maxLength={10} /></Form.Item>
                  <Button type="primary" htmlType="submit" loading={savingProfile} block>保存资料</Button>
                </Form>
              ),
            },
            {
              key: 'security', label: '安全',
              children: (
                <div>
                  <Form layout="vertical" onFinish={doChangePassword}>
                    <Form.Item name="oldPassword" label="原密码" rules={[{ required: true }]}>
                      <Input.Password autoComplete="current-password" />
                    </Form.Item>
                    <Form.Item name="newPassword" label="新密码" rules={[{ required: true, min: PASSWORD_MIN, max: PASSWORD_MAX }]}>
                      <Input.Password autoComplete="new-password" />
                    </Form.Item>
                    <Button type="primary" htmlType="submit" loading={savingPassword} block>修改密码</Button>
                  </Form>
                  <Divider style={{ margin: '20px 0 12px' }}>绑定邮箱</Divider>
                  <Form form={bindForm} layout="vertical" onFinish={doBindEmail}>
                    <Form.Item label="邮箱" required style={{ marginBottom: 0 }}>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <Form.Item name="email" noStyle rules={[{ required: true, pattern: EMAIL_RE, message: MSG.email }]}>
                          <Input placeholder={user.email || '邮箱地址'} />
                        </Form.Item>
                        <Button onClick={sendBindCode} loading={sendingBind}>发送验证码</Button>
                      </div>
                    </Form.Item>
                    <Form.Item name="code" label="验证码" rules={[{ required: true, pattern: CODE_RE, message: '请输入 6 位验证码' }]}>
                      <Input maxLength={6} />
                    </Form.Item>
                    <Button type="primary" htmlType="submit" loading={savingBind} block>绑定邮箱</Button>
                  </Form>
                </div>
              ),
            },
          ]}
        />
      ) : (
        <Tabs
          activeKey={tab}
          onChange={setTab}
          items={[
            {
              key: 'login', label: '登录',
              children: (
                <Form layout="vertical" onFinish={doLogin}>
                  <Form.Item name="username" label="用户名 / 邮箱" rules={[{ required: true }]}><Input autoComplete="username" /></Form.Item>
                  <Form.Item name="password" label="密码" rules={[{ required: true }]}><Input.Password autoComplete="current-password" /></Form.Item>
                  <Button type="primary" htmlType="submit" loading={loading} block>登录</Button>
                </Form>
              ),
            },
            ...(registerEnabled ? [{
              key: 'register', label: '注册',
              children: (
                <Form layout="vertical" onFinish={doRegister}>
                  <Form.Item name="username" label="用户名" rules={[{ required: true, pattern: USERNAME_RE, message: '字母开头，3-20 位' }]}><Input /></Form.Item>
                  <Form.Item name="password" label="密码" rules={[{ required: true, min: PASSWORD_MIN, max: PASSWORD_MAX }]}><Input.Password /></Form.Item>
                  <Form.Item name="email" label="邮箱（可选）"><Input /></Form.Item>
                  <Button type="primary" htmlType="submit" loading={loading} block>注册并登录</Button>
                </Form>
              ),
            }] : []),
            {
              key: 'forgot', label: '忘记密码',
              children: (
                <Form form={forgotForm} layout="vertical" onFinish={doResetPassword}>
                  <Form.Item label="邮箱" required style={{ marginBottom: 0 }}>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <Form.Item name="email" noStyle rules={[{ required: true, pattern: EMAIL_RE, message: MSG.email }]}>
                        <Input placeholder="注册邮箱" />
                      </Form.Item>
                      <Button onClick={sendResetCode} loading={sendingReset}>发送验证码</Button>
                    </div>
                  </Form.Item>
                  <Form.Item name="code" label="验证码" rules={[{ required: true, pattern: CODE_RE, message: '请输入 6 位验证码' }]}>
                    <Input maxLength={6} />
                  </Form.Item>
                  <Form.Item name="newPassword" label="新密码" rules={[{ required: true, min: PASSWORD_MIN, max: PASSWORD_MAX }]}>
                    <Input.Password autoComplete="new-password" />
                  </Form.Item>
                  <Button type="primary" htmlType="submit" loading={resetting} block>重置密码</Button>
                </Form>
              ),
            },
          ]}
        />
      )}
    </Modal>
  );
}
