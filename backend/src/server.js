// src/server.js
// ─────────────────────────────────────────────────────────────
// Express server entry point
// Sets up middleware, routes, and starts the server
// ─────────────────────────────────────────────────────────────
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { config } from '../config/env.js';
import { logger } from '../utils/logger.js';
import { proposalRouter } from '../routes/proposal.routes.js';

const app = express();

// ── Security Middleware ────────────────────────────────────────
app.use(helmet());
app.use(
  cors({
    origin: config.server.isDev ? '*' : process.env.ALLOWED_ORIGINS?.split(','),
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// ── Rate Limiting ──────────────────────────────────────────────
const limiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: 'RATE_LIMIT_EXCEEDED',
    message: `Too many requests. Limit: ${config.rateLimit.max} per ${config.rateLimit.windowMs / 60000} minutes.`,
  },
});
app.use('/api/', limiter);

// ── Body Parsing ───────────────────────────────────────────────
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// ── Request Logging ────────────────────────────────────────────
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    logger.info(`${req.method} ${req.path}`, {
      status: res.statusCode,
      duration: `${Date.now() - start}ms`,
      ip: req.ip,
    });
  });
  next();
});

// ── Routes ─────────────────────────────────────────────────────
app.use('/api/proposals', proposalRouter);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    name: 'AI B2B Proposal Generator',
    version: '1.0.0',
    model: config.ai.model,
    docs: '/api/proposals/schema',
    health: '/api/proposals/health',
  });
});

// ── 404 Handler ────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'NOT_FOUND',
    message: `Route ${req.method} ${req.path} not found`,
  });
});

// ── Global Error Handler ───────────────────────────────────────
app.use((err, req, res, next) => {
  logger.error('Unhandled error in middleware', { error: err.message });
  res.status(500).json({
    success: false,
    error: 'UNHANDLED_ERROR',
    message: 'An unexpected error occurred',
  });
});

// ── Start Server ───────────────────────────────────────────────
app.listen(config.server.port, () => {
  logger.info('🚀 AI B2B Proposal Generator started', {
    port: config.server.port,
    env: config.server.nodeEnv,
    model: config.ai.model,
    docs: `http://localhost:${config.server.port}/api/proposals/schema`,
  });
});

export default app;
