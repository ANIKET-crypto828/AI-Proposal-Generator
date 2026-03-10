// src/utils/logger.js
// ─────────────────────────────────────────────────────────────
// Structured logger with prompt + response capture
// ─────────────────────────────────────────────────────────────
import winston from 'winston';
import { config } from '../config/env.js';
import path from 'path';
import fs from 'fs';

// Ensure log directory exists
if (!fs.existsSync(config.logging.dir)) {
  fs.mkdirSync(config.logging.dir, { recursive: true });
}

const { combine, timestamp, json, colorize, printf, errors } = winston.format;

// Human-readable format for dev
const devFormat = printf(({ level, message, timestamp, ...meta }) => {
  const metaStr = Object.keys(meta).length
    ? `\n${JSON.stringify(meta, null, 2)}`
    : '';
  return `[${timestamp}] ${level.toUpperCase()}: ${message}${metaStr}`;
});

// Create main application logger
export const logger = winston.createLogger({
  level: config.logging.level,
  format: combine(errors({ stack: true }), timestamp()),
  transports: [
    // Console output
    new winston.transports.Console({
      format: config.server.isDev
        ? combine(colorize(), timestamp({ format: 'HH:mm:ss' }), devFormat)
        : combine(timestamp(), json()),
    }),

    // Application log file
    new winston.transports.File({
      filename: path.join(config.logging.dir, 'app.log'),
      format: combine(timestamp(), json()),
      maxsize: 10 * 1024 * 1024, // 10MB
      maxFiles: 5,
    }),

    // Error log file
    new winston.transports.File({
      filename: path.join(config.logging.dir, 'error.log'),
      level: 'error',
      format: combine(timestamp(), json()),
    }),
  ],
});

// Dedicated AI interaction logger (prompt + response logging)
export const aiLogger = winston.createLogger({
  level: 'info',
  format: combine(timestamp(), json()),
  transports: [
    new winston.transports.File({
      filename: path.join(config.logging.dir, 'ai-interactions.log'),
      maxsize: 50 * 1024 * 1024, // 50MB
      maxFiles: 10,
    }),
    // Also log to console in dev mode
    ...(config.server.isDev
      ? [
          new winston.transports.Console({
            format: combine(
              colorize(),
              timestamp({ format: 'HH:mm:ss' }),
              printf(({ level, message, timestamp, ...meta }) => {
                return `[${timestamp}] 🤖 AI ${level.toUpperCase()}: ${message}`;
              })
            ),
          }),
        ]
      : []),
  ],
});

/**
 * Log an AI prompt + response interaction with full context
 */
export function logAIInteraction({
  requestId,
  operation,
  prompt,
  systemPrompt,
  response,
  tokensUsed,
  durationMs,
  error,
}) {
  const entry = {
    requestId,
    operation,
    model: config.ai.model,
    tokensUsed: tokensUsed ?? null,
    durationMs: durationMs ?? null,
    prompt: {
      system: systemPrompt
        ? systemPrompt.substring(0, 500) + '...[truncated]'
        : null,
      user: prompt ? prompt.substring(0, 1000) + '...[truncated]' : null,
      fullLength: {
        system: systemPrompt?.length ?? 0,
        user: prompt?.length ?? 0,
      },
    },
    response: response
      ? {
          preview: JSON.stringify(response).substring(0, 500) + '...',
          keys: Object.keys(response),
        }
      : null,
    error: error
      ? { message: error.message, stack: error.stack?.split('\n')[0] }
      : null,
    success: !error,
  };

  if (error) {
    aiLogger.error('AI interaction failed', entry);
  } else {
    aiLogger.info('AI interaction completed', entry);
  }
}
