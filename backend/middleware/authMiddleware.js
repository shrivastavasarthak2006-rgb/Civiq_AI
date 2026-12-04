import crypto from 'node:crypto';

function safeEqual(a, b) {
  const aa = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  return aa.length === bb.length && crypto.timingSafeEqual(aa, bb);
}

export function createSessionToken(userId) {
  const secret = process.env.AUTH_TOKEN_SECRET;
  if (!secret) throw new Error('AUTH_TOKEN_SECRET is not configured');
  const payload = Buffer.from(JSON.stringify({ sub: String(userId), exp: Date.now() + 7 * 24 * 60 * 60 * 1000 })).toString('base64url');
  const signature = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  const [payload, signature] = token.split('.');
  if (!payload || !signature || !process.env.AUTH_TOKEN_SECRET) {
    return res.status(401).json({ success: false, message: 'Please log in to continue.' });
  }
  const expected = crypto.createHmac('sha256', process.env.AUTH_TOKEN_SECRET).update(payload).digest('base64url');
  if (!safeEqual(signature, expected)) return res.status(401).json({ success: false, message: 'Your session is invalid. Please log in again.' });
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data.sub || !data.exp || data.exp < Date.now()) return res.status(401).json({ success: false, message: 'Your session has expired. Please log in again.' });
    req.authUserId = data.sub;
    next();
  } catch {
    return res.status(401).json({ success: false, message: 'Your session is invalid. Please log in again.' });
  }
}
