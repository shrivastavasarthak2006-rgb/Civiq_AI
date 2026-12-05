import crypto from 'node:crypto';
import nodemailer from 'nodemailer';
import { saveUser, findUserById } from '../services/userStore.js';
import { createSessionToken } from '../middleware/authMiddleware.js';

const otpStore = new Map();
const sendAttempts = new Map();
const OTP_TTL_MS = 5 * 60 * 1000;
const RESEND_WAIT_MS = 60 * 1000;
const normalizeEmail = (value = '') => String(value).trim().toLowerCase();
const validPhone = (value = '') => /^\+?[0-9\s()-]{10,18}$/.test(String(value).trim()) && String(value).replace(/\D/g, '').length >= 10;
const nameFromEmail = (email) => {
  const local = email.split('@')[0].replace(/[._-]+/g, ' ').replace(/[0-9]+/g, ' ').trim();
  return local ? local.replace(/\b\w/g, (c) => c.toUpperCase()) : 'CIVIQ User';
};

// DEMO_OTP=123456 set karne par mail bheje bina login chalega (sirf demo ke liye)
function getDemoOtp() {
  const value = String(process.env.DEMO_OTP || '').trim();
  return /^\d{6}$/.test(value) ? value : null;
}

function makeTransport() {
  const email = process.env.SMTP_EMAIL;
  const password = process.env.SMTP_APP_PASSWORD;
  if (!email || !password) return null;
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT || 465),
    secure: String(process.env.SMTP_SECURE || 'true') === 'true',
    auth: { user: email, pass: password },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000
  });
}

// Brevo (HTTPS API): Render par SMTP block hone par yeh chalta hai
async function sendViaBrevo({ to, subject, text, html }) {
  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': process.env.BREVO_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sender: { name: 'CIVIQ AI', email: process.env.MAIL_FROM_EMAIL },
      to: [{ email: to }],
      subject,
      textContent: text,
      htmlContent: html
    })
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(`Brevo ${response.status}: ${data.message || 'send failed'}`);
  }
}

export async function sendOtp(req, res) {
  try {
    const email = normalizeEmail(req.body.email);
    const phoneNumber = String(req.body.phoneNumber || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
    if (!validPhone(phoneNumber)) return res.status(400).json({ success: false, message: 'Please enter a valid phone number (at least 10 digits).' });
    const now = Date.now();
    const previous = sendAttempts.get(email);
    if (previous && now - previous < RESEND_WAIT_MS) return res.status(429).json({ success: false, message: 'Please wait 60 seconds before requesting another OTP.' });

    const demoOtp = getDemoOtp();
    const useBrevo = Boolean(process.env.BREVO_API_KEY && process.env.MAIL_FROM_EMAIL);
    const transport = demoOtp || useBrevo ? null : makeTransport();
    if (!demoOtp && !useBrevo && !transport) {
      return res.status(503).json({ success: false, message: 'Email OTP is not configured yet.' });
    }

    const otp = demoOtp || String(crypto.randomInt(100000, 1000000));
    const hash = crypto.createHash('sha256').update(`${email}:${otp}:${process.env.AUTH_TOKEN_SECRET || 'civiq-otp'}`).digest('hex');
    otpStore.set(email, { hash, phoneNumber, expiresAt: now + OTP_TTL_MS, attempts: 0 });
    sendAttempts.set(email, now);

    if (demoOtp) {
      console.log(`DEMO OTP mode: mail skipped for ${email}`);
      return res.json({ success: true, message: 'Demo mode: please enter the demo OTP shared with you.' });
    }

    const mail = {
      to: email,
      subject: 'Your CIVIQ AI login OTP',
      text: `Your CIVIQ AI verification code is ${otp}. It is valid for 5 minutes. Do not share this code with anyone.`,
      html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:28px;color:#172033"><h2 style="margin-bottom:8px">CIVIQ AI</h2><p>Use this one-time password to sign in:</p><div style="font-size:32px;font-weight:700;letter-spacing:8px;padding:18px;background:#f3f5f7;border-radius:12px;text-align:center">${otp}</div><p>This code expires in 5 minutes. Do not share it with anyone.</p><p style="color:#687386;font-size:12px">Samjho. Bachho. Aage badho.</p></div>`
    };

    if (useBrevo) {
      await sendViaBrevo(mail);
    } else {
      await transport.sendMail({
        from: process.env.SMTP_FROM || `CIVIQ AI <${process.env.SMTP_EMAIL}>`,
        ...mail
      });
    }
    return res.json({ success: true, message: `OTP sent to ${email}. Please check your inbox and spam folder.` });
  } catch (error) {
    console.error('Send OTP failed:', error.message);
    return res.status(502).json({ success: false, message: 'Could not send the OTP email. Please try again.' });
  }
}

export async function verifyOtp(req, res) {
  try {
    const email = normalizeEmail(req.body.email);
    const otp = String(req.body.otp || '').trim();
    const record = otpStore.get(email);
    if (!record) return res.status(400).json({ success: false, message: 'OTP not found. Please request a new OTP.' });
    if (Date.now() > record.expiresAt) { otpStore.delete(email); return res.status(400).json({ success: false, message: 'OTP expired. Please request a new one.' }); }
    if (!/^\d{6}$/.test(otp)) return res.status(400).json({ success: false, message: 'Enter the 6-digit OTP.' });
    record.attempts += 1;
    const submittedHash = crypto.createHash('sha256').update(`${email}:${otp}:${process.env.AUTH_TOKEN_SECRET || 'civiq-otp'}`).digest('hex');
    const a = Buffer.from(record.hash); const b = Buffer.from(submittedHash);
    if (record.attempts > 5) { otpStore.delete(email); return res.status(429).json({ success: false, message: 'Too many incorrect attempts. Request a new OTP.' }); }
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return res.status(400).json({ success: false, message: 'Incorrect OTP. Please try again.' });

    const user = await saveUser({ email, name: nameFromEmail(email), phoneNumber: record.phoneNumber });
    otpStore.delete(email);
    const token = createSessionToken(user._id);
    return res.json({ success: true, message: 'Email verified. Welcome to CIVIQ AI!', token, user: { id: user._id, email: user.email, name: user.name, phoneNumber: user.phoneNumber, phoneVerified: false } });
  } catch (error) {
    console.error('Verify OTP failed:', error.message);
    return res.status(500).json({ success: false, message: 'Could not verify OTP. Please try again.' });
  }
}

export async function getMe(req, res) {
  try {
    const user = await findUserById(req.authUserId);
    if (!user) return res.status(404).json({ success: false, message: 'User account not found.' });
    return res.json({ success: true, user: { id: user._id, email: user.email, name: user.name, phoneNumber: user.phoneNumber, phoneVerified: Boolean(user.phoneVerified) } });
  } catch (error) { return res.status(500).json({ success: false, message: 'Could not load your profile.' }); }
}