import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

let transporter = null;

function getTransporter() {
  if (!env.smtp.host || !env.smtp.user || !env.smtp.pass) {
    throw new Error('SMTP is not configured. Set SMTP_HOST, SMTP_USER, and SMTP_PASS in .env');
  }

  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.secure,
      auth: {
        user: env.smtp.user,
        pass: env.smtp.pass,
      },
    });
  }
  return transporter;
}

export async function sendMagicLinkEmail({ to, magicLink, mode = 'login' }) {
  const mailer = getTransporter();
  const isSignup = mode === 'signup';
  const subject = isSignup ? 'Confirm your G&J account' : 'Your G&J sign-in link';
  const actionText = isSignup ? 'Complete sign up' : 'Sign in to G&J';

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 480px; margin: 0 auto; padding: 32px 24px; background: #FAF8F5; color: #0A0A0A; border-radius: 16px;">
      <h2 style="margin: 0 0 12px; font-size: 22px;">G&amp;J</h2>
      <p style="margin: 0 0 24px; font-size: 15px; line-height: 1.5; color: #444;">
        ${isSignup ? 'Welcome to G&amp;J! Click below to verify your email and set up your shared space.' : 'Click the button below to sign in to your G&amp;J space.'}
      </p>
      <a href="${magicLink}" style="display: inline-block; padding: 12px 24px; background: #0A0A0A; color: #FAF8F5; text-decoration: none; border-radius: 999px; font-weight: 600; font-size: 14px;">
        ${actionText}
      </a>
      <p style="margin: 24px 0 0; font-size: 12px; color: #888;">
        If you did not request this email, you can safely ignore it.
      </p>
    </div>
  `;

  return mailer.sendMail({
    from: env.smtp.from,
    to,
    subject,
    text: `${actionText}: ${magicLink}`,
    html,
  });
}
