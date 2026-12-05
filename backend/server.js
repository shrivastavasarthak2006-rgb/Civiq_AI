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
  'http://127.0.0.1:5500,http://localhost:5500,https://civiq-ai-orcin.vercel.app'
).split(',').map(origin => origin.trim()).filter(Boolean);

// Vercel ke saare preview URLs (civiq-xxxx-...vercel.app) bhi allowed
const vercelPattern = /^https:\/\/[a-z0-9-]+\.vercel\.app$/i;

const corsOptions = {
  origin(origin, callback) {
    // origin nahi hota jab curl/Postman ya server-to-server call ho (jaise ElevenLabs webhook)
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin) || vercelPattern.test(origin)) return callback(null, true);
    console.warn(`CORS blocked for origin: ${origin}`);
    return callback(null, false); // error throw nahi karte, bas header nahi lagta
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  optionsSuccessStatus: 204
};

// cors() preflight (OPTIONS) request ko khud handle kar leta hai
app.use(cors(corsOptions));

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

// Ab asli status code aur message frontend tak jayega (pehle har error 500 ban jaata tha)
app.use((error, _req, res, _next) => {
  console.error('API error:', error);
  const status = error.status || 500;
  res.status(status).json({
    success: false,
    message: status === 500 ? 'Internal server error' : error.message,
    detail: process.env.NODE_ENV === 'development' ? error.message : undefined
  });
});

await connectDB();
app.listen(PORT, () => console.log(`🚀 CIVIQ AI backend running at http://localhost:${PORT}`));