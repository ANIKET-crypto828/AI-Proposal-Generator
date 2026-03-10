// src/config/env.js
// ─────────────────────────────────────────────────────────────
// Environment-based configuration with validation
// ─────────────────────────────────────────────────────────────
import 'dotenv/config';

function requireEnv(key) {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

function optionalEnv(key, defaultValue) {
  return process.env[key] ?? defaultValue;
}

export const config = {
  server: {
    port: parseInt(optionalEnv('PORT', '3000'), 10),
    nodeEnv: optionalEnv('NODE_ENV', 'development'),
    isDev: optionalEnv('NODE_ENV', 'development') === 'development',
  },

  ai: {
    apiKey: requireEnv('TOGETHER_API_KEY'),
    baseUrl: optionalEnv('TOGETHER_BASE_URL', 'https://api.together.xyz/v1'),
    model: optionalEnv(
      'TOGETHER_MODEL',
      'meta-llama/Meta-Llama-3.1-405B-Instruct-Turbo'
    ),
    maxTokens: parseInt(optionalEnv('AI_MAX_TOKENS', '4096'), 10),
    temperature: parseFloat(optionalEnv('AI_TEMPERATURE', '0.3')),
    timeout: parseInt(optionalEnv('AI_TIMEOUT_MS', '60000'), 10),
  },

  logging: {
    level: optionalEnv('LOG_LEVEL', 'info'),
    dir: optionalEnv('LOG_DIR', './logs'),
  },

  rateLimit: {
    windowMs: parseInt(optionalEnv('RATE_LIMIT_WINDOW_MS', '900000'), 10),
    max: parseInt(optionalEnv('RATE_LIMIT_MAX_REQUESTS', '50'), 10),
  },

  proposal: {
    maxBudget: parseInt(optionalEnv('MAX_BUDGET', '1000000'), 10),
    minBudget: parseInt(optionalEnv('MIN_BUDGET', '1000'), 10),
    defaultCurrency: optionalEnv('DEFAULT_CURRENCY', 'USD'),
  },
};
