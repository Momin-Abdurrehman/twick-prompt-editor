import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { mkdirSync } from 'fs';

import uploadRouter from './routes/upload';
import editRouter from './routes/edit';
import renderRouter from './routes/render';

// Ensure storage directories exist on startup
mkdirSync('./uploads', { recursive: true });
mkdirSync('./outputs', { recursive: true });

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware — allow all localhost origins (Vite dev server uses 5173,
// @twick/renderer's internal Vite server uses 9000+, preview uses 4173)
app.use(cors({
  origin: (origin, cb) => {
    if (!origin || /^https?:\/\/localhost(:\d+)?$/.test(origin)) cb(null, true);
    else cb(new Error('CORS: not allowed'));
  },
}));
app.use(express.json({ limit: '50mb' }));

// Static file serving
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));
app.use('/outputs', express.static(path.join(process.cwd(), 'outputs')));

// API routes
app.use('/api/upload', uploadRouter);
app.use('/api/edit', editRouter);
app.use('/api/render', renderRouter);

// Health check
app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

app.listen(PORT, () => {
  console.log(`\n🎬 Twick Prompt Editor server running at http://localhost:${PORT}\n`);
  if (!process.env.ANTHROPIC_API_KEY) {
    console.warn('⚠️  ANTHROPIC_API_KEY not set — /api/edit will fail\n');
  }
});
