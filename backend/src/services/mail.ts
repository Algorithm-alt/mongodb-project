import nodemailer from 'nodemailer';
import { config } from '../config/env.js';

export type Message = { to: string; subject: string; html: string; text: string };
export type Mailer = (message: Message) => Promise<void>;

function smtpTransport() {
  const { SMTP_HOST:host, SMTP_USER:user, SMTP_PASS:pass, MAIL_FROM:from } = process.env;
  const port = Number(process.env.SMTP_PORT || 587);
  const secure = (process.env.SMTP_SECURE || 'false') === 'true';
  if (!host || !user || !pass || !from || !Number.isInteger(port) || port < 1 || port > 65535) return undefined;
  return nodemailer.createTransport({ host, port, secure, requireTLS: !secure, auth:{user,pass},
    tls: { minVersion:'TLSv1.2', rejectUnauthorized:true }, logger:false, debug:false,
    connectionTimeout:10000, greetingTimeout:10000, socketTimeout:20000,
    disableFileAccess:true, disableUrlAccess:true });
}

export async function verifySmtpConnection() {
  const transport = smtpTransport();
  if (!transport) throw new Error('SMTP configuration is incomplete');
  await transport.verify();
}

export function smtpMailer(): Mailer | undefined {
  if (config.nodeEnv === 'test') return undefined;
  const transport = smtpTransport();
  const from = process.env.MAIL_FROM;
  if (!transport || !from) return undefined;
  return async message => {
    const result = await transport.sendMail({ ...message, from:{name:'Inventra',address:from}, to: [{ name:'', address:message.to }] });
    if (result.accepted.length !== 1 || result.rejected.length) throw new Error('Provider did not accept message');
  };
}

function escapeHtml(value: string) {
  return value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
}

function template(to:string, name:string, subject:string, paragraphs:string[], code?:string): Message {
  const greeting = `Hello ${name},`;
  const text = ['Inventra | Inventory. Simplified.',subject,greeting,code,...paragraphs].filter(Boolean).join('\n\n');
  const html = `<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width,initial-scale=1"></head>
    <body style="margin:0;background:#f1f5f9;color:#172b25;font:16px/1.55 Arial,sans-serif;padding:16px">
    <div style="max-width:520px;margin:0 auto;background:white;border-radius:14px;overflow:hidden">
    <div style="background:#092e27;color:#ecfdf5;padding:22px;font-size:22px"><b>Inventra</b> <span style="color:#a7f3d0;font-size:13px">Inventory. Simplified.</span></div>
    <div style="padding:24px"><h1 style="font-size:21px;margin:0 0 16px">${subject}</h1><p>${escapeHtml(greeting)}</p>
    ${code ? `<div style="padding:16px 4px;text-align:center;color:#065f46;background:#ecfdf5;letter-spacing:5px;font:bold 28px monospace">${code}</div>` : ''}
    ${paragraphs.map(p => `<p>${escapeHtml(p)}</p>`).join('')}</div></div></body></html>`;
  return { to, subject, text, html };
}

export function resetMail(email:string, name:string, code:string) {
  return template(email,name,'Reset your Inventra password',[
    'Enter this code in Inventra within 15 minutes. Only the latest requested code is valid.',
    'Never share your code, even with someone claiming to be an administrator.',
    'If you didn’t request a reset, ignore this email. Your password is unchanged.',
  ],code);
}

export function changedMail(email:string, name:string, at:Date) {
  return template(email,name,'Your Inventra password has been changed',[
    `Your password was changed on ${at.toUTCString()}. Your previous sessions have ended.`,
    'If you didn’t make this change, contact your Inventra administrator immediately.',
  ]);
}
