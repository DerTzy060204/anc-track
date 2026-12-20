import nodemailer from 'nodemailer';

interface PasswordResetEmailConfig {
  host: string;
  port: number;
  secure: boolean;
  user?: string;
  password?: string;
  from: string;
  publicAppUrl: URL;
}

function getConfig(): PasswordResetEmailConfig | null {
  const host = process.env.SMTP_HOST?.trim();
  const from = process.env.SMTP_FROM?.trim();
  const publicAppUrl = process.env.PUBLIC_APP_URL?.trim();
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER?.trim();
  const password = process.env.SMTP_PASSWORD;

  if (!host || !from || !publicAppUrl || !Number.isInteger(port) || port < 1 || port > 65535) {
    return null;
  }
  if (!!user !== !!password) return null;

  let appUrl: URL;
  try {
    appUrl = new URL(publicAppUrl);
  } catch {
    return null;
  }
  if (!['http:', 'https:'].includes(appUrl.protocol)) return null;

  return {
    host,
    port,
    secure: process.env.SMTP_SECURE === 'true' || port === 465,
    user: user || undefined,
    password: password || undefined,
    from,
    publicAppUrl: appUrl,
  };
}

export function isPasswordResetEmailConfigured(): boolean {
  return getConfig() !== null;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character] as string);
}

export async function sendPasswordResetEmail(email: string, name: string, token: string): Promise<void> {
  const config = getConfig();
  if (!config) throw new Error('SMTP password reset email is not configured.');

  const resetUrl = new URL('/reset-password', config.publicAppUrl);
  resetUrl.searchParams.set('token', token);

  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    ...(config.user && config.password ? { auth: { user: config.user, pass: config.password } } : {}),
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
  const escapedName = escapeHtml(name);

  await transporter.sendMail({
    from: config.from,
    to: email,
    subject: 'Reset your ANC-Track password',
    text: `Hello ${name},\n\nUse this link to reset your ANC-Track password. It expires in 30 minutes:\n${resetUrl.toString()}\n\nIf you did not request this, you can ignore this email.`,
    html: `<p>Hello ${escapedName},</p><p>Use the link below to reset your ANC-Track password. It expires in 30 minutes.</p><p><a href="${escapeHtml(resetUrl.toString())}">Reset password</a></p><p>If you did not request this, you can ignore this email.</p>`,
  });
}
