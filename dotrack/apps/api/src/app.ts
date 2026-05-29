import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { errorMiddleware } from './middleware/error.middleware';
import routes from './routes';

const app = express();

// Security
app.use(helmet());
app.use(cors({ origin: process.env.WEB_URL, credentials: true }));

// Rate limiting — generous in dev, strict on auth endpoints in prod
const isDev = process.env.NODE_ENV !== 'production';
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: isDev ? 2000 : 300, standardHeaders: true, legacyHeaders: false }));
// Strict rate limit on auth endpoints only (SEC-02)
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, standardHeaders: true, legacyHeaders: false });
app.use('/api/v1/auth/login', authLimiter);
app.use('/api/v1/auth/signup', authLimiter);

// Body parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/v1', routes);

// Health check
app.get('/health', (_req, res) => res.json({ status: 'ok' }));

// Error handler (must be last)
app.use(errorMiddleware);

export default app;
