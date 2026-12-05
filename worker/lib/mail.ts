// 发信统一入口：优先读控制台保存的邮件配置（site_settings: mail），再回退到环境变量。
// 只走 HTTP 邮件 API（Resend / MailChannels），CF 上不可用 SMTP。
import { parseJson } from './http';

type MailEnv = { DB: D1Database; MAIL_API_KEY?: string; MAIL_FROM?: string };
export type MailResult = { ok: true } | { ok: false; reason: string };

interface MailConfig {
  provider: string;
  apiKey: string;
  sender: string;
}

async function readConfig(env: MailEnv): Promise<MailConfig> {
  const row = await env.DB.prepare("select value from site_settings where key = 'mail'").first<{ value: string }>();
  const cfg = parseJson<Record<string, unknown>>(row?.value, {});
  return {
    provider: String(cfg['供应商'] ?? '').trim().toLowerCase(),
    apiKey: String(cfg['API Key'] ?? '').trim() || env.MAIL_API_KEY || '',
    sender: String(cfg['发件人'] ?? '').trim() || env.MAIL_FROM || '',
  };
}

export async function sendMail(
  env: MailEnv,
  msg: { to: string; subject: string; text: string }
): Promise<MailResult> {
  const { provider, apiKey, sender } = await readConfig(env);
  if (!sender) return { ok: false, reason: '未配置邮件服务' };
  const mailChannels = provider.includes('mailchannels');
  if (!mailChannels && !apiKey) return { ok: false, reason: '未配置邮件服务' };
  if (!mailChannels && provider && !provider.includes('resend')) return { ok: false, reason: '暂只支持 Resend / MailChannels' };

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 10_000);
  try {
    const resp = mailChannels
      ? await fetch('https://api.mailchannels.net/tx/v1/send', {
        method: 'POST', signal: ctrl.signal, headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          personalizations: [{ to: [{ email: msg.to }] }],
          from: { email: sender },
          subject: msg.subject,
          content: [{ type: 'text/plain', value: msg.text }],
        }),
      })
      : await fetch('https://api.resend.com/emails', {
        method: 'POST', signal: ctrl.signal,
        headers: { 'content-type': 'application/json', authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({ from: sender, to: msg.to, subject: msg.subject, text: msg.text }),
      });
    if (resp.ok) return { ok: true };
    const detail = (await resp.text().catch(() => '')).slice(0, 160);
    return { ok: false, reason: `发送失败（HTTP ${resp.status}）${detail ? `：${detail}` : ''}` };
  } catch (e) {
    return { ok: false, reason: (e as Error)?.name === 'AbortError' ? '发送超时（10s）' : '邮件服务不可达' };
  } finally {
    clearTimeout(timer);
  }
}
