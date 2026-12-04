import { Router } from 'express';
import { receiveElevenLabs, receiveExotel } from '../controllers/webhookController.js';
import { ElevenLabsClient } from '@elevenlabs/elevenlabs-js';
import multer from 'multer';

const parseMultipart = multer().none();

const router = Router();

// Keep the raw request body for ElevenLabs HMAC signature verification.
router.post('/elevenlabs', async (req, res, next) => {
  try {
    const rawBody = req.body.toString('utf8');
    const secret = process.env.ELEVENLABS_WEBHOOK_SECRET;
    const signature = req.get('elevenlabs-signature');

    if (secret) {
      if (!signature) return res.status(401).json({ success: false, message: 'Missing ElevenLabs-Signature header' });
      const client = new ElevenLabsClient({ apiKey: process.env.ELEVENLABS_API_KEY || 'webhook-verification-only' });
      try {
        req.elevenLabsEvent = await client.webhooks.constructEvent(rawBody, signature, secret);
      } catch {
        return res.status(401).json({ success: false, message: 'Invalid ElevenLabs webhook signature' });
      }
    } else {
      const allowUnsigned = process.env.NODE_ENV !== 'production' && process.env.ALLOW_UNSIGNED_ELEVENLABS_WEBHOOKS === 'true';
      if (!allowUnsigned) return res.status(503).json({ success: false, message: 'Configure ELEVENLABS_WEBHOOK_SECRET before accepting webhooks' });
      req.elevenLabsEvent = JSON.parse(rawBody);
      console.warn('⚠️ Accepted unsigned ElevenLabs webhook (local demo mode).');
    }
    return receiveElevenLabs(req, res, next);
  } catch (error) { next(error); }
});

router.post('/exotel', parseMultipart, (req, res, next) => {
  const expected = process.env.EXOTEL_WEBHOOK_TOKEN;
  if (expected && req.query.token !== expected) {
    return res.status(401).json({ success: false, message: 'Invalid Exotel callback token' });
  }
  return receiveExotel(req, res, next);
});

export default router;
