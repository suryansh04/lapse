import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

const isEmailConfigured = Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);

const transporter = isEmailConfigured
  ? nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    })
  : null;

// No SMTP in dev or tests: skip the email, in-app alerts still work.
export async function sendEmail({ to, subject, text }) {
  if (!transporter) return { sent: false, reason: 'Email is not configured' };
  await transporter.sendMail({ from: env.MAIL_FROM, to, subject, text });
  return { sent: true };
}
