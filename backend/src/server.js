import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { ensureSeedPasswords } from './db.js';
import { attachRequestId, sendError } from './middleware/auth.js';
import authRoutes from './routes/auth.js';
import clinicalRoutes from './routes/clinical.js';
import pharmacyRoutes from './routes/pharmacy.js';
import financeRoutes from './routes/finance.js';
import portalRoutes from './routes/portal.js';

const app = express();
const PORT = process.env.PORT || 4000;

app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json({ limit: '5mb' }));
app.use(attachRequestId);

// NFR / API Spec: 300 requests per minute per user/IP
app.use('/v1', rateLimit({
  windowMs: 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false
}));

app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'hms-api-v1', time: new Date().toISOString() }));

app.use('/v1/auth', authRoutes);
app.use('/v1', clinicalRoutes);
app.use('/v1', pharmacyRoutes);
app.use('/v1', financeRoutes);
app.use('/v1', portalRoutes);

app.use((req, res) => sendError(req, res, 404, 'not_found', `Endpoint ${req.method} ${req.originalUrl} not found.`));

async function boot() {
  try {
    await ensureSeedPasswords();
    app.listen(PORT, () => console.log(`HMS API v1 listening on port ${PORT}`));
  } catch (err) {
    console.error('Failed to start HMS API:', err);
    process.exit(1);
  }
}

boot();
