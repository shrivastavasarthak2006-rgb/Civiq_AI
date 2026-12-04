import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { connectDB } from './config/db.js';
import callRoutes from './routes/callRoutes.js';
import webhookRoutes from './routes/webhookRoutes.js';
import authRoutes from './routes/authRoutes.js';
import documentRoutes from './routes/documentRoutes.js';

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const allowedOrigins = (
  process.env.FRONTEND_ORIGIN ||
  'http://127.0.0.1:5500,http://localhost:5500,https://civiq-ai-orcin.vercel.app,https://civiq-74pbj8zfm-shrivastavasarthak2006-8032s-projects.vercel.app'
).split(',').map(origin => origin.trim());

app.use(cors({ origin(origin, callback) {
  if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
  return callback(new Error(`CORS blocked for origin: ${origin}`));
} }));

app.use('/api/webhooks/elevenlabs', express.raw({ type: 'application/json', limit: '10mb' }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.get('/', (_req, res) => res.json({ name: 'CIVIQ AI API', status: 'running' }));
app.get('/api/health', (_req, res) => res.json({
  success: true,
  service: 'CIVIQ AI backend',
  database: process.env.MONGODB_URI ? 'MongoDB configured' : 'Local JSON demo storage',
  timestamp: new Date().toISOString()
}));
app.use('/api/auth', authRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/calls', callRoutes);
app.use('/api/webhooks', webhookRoutes);

app.use((error, _req, res, _next) => {
  console.error('API error:', error);
  res.status(500).json({ success: false, message: 'Internal server error', detail: process.env.NODE_ENV === 'development' ? error.message : undefined });
});

await connectDB();
app.listen(PORT, () => console.log(`🚀 CIVIQ AI backend running at http://localhost:${PORT}`));
