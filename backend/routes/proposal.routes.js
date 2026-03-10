// src/routes/proposal.routes.js
// ─────────────────────────────────────────────────────────────
// REST API routes for the B2B Proposal Generator
// ─────────────────────────────────────────────────────────────
import { Router } from 'express';
import { proposalService, ValidationError } from '../business/proposal-service.js';
import { AIError } from '../ai/llama-client.js';
import { logger } from '../utils/logger.js';
import { config } from '../config/env.js';

export const proposalRouter = Router();

// ── POST /api/proposals/generate ──────────────────────────────
// Main endpoint: generate a complete B2B sustainable proposal
proposalRouter.post('/generate', async (req, res) => {
  const startTime = Date.now();

  try {
    logger.info('POST /api/proposals/generate', {
      ip: req.ip,
      body: {
        companyName: req.body.companyName,
        industry: req.body.industry,
        budget: req.body.budget,
      },
    });

    const result = await proposalService.createProposal(req.body);

    const duration = Date.now() - startTime;
    logger.info('Proposal generated successfully', {
      requestId: result.requestId,
      duration,
    });

    return res.status(200).json({
      ...result,
      _response_time_ms: duration,
    });
  } catch (error) {
    return handleError(error, res, startTime);
  }
});

// ── GET /api/proposals/health ──────────────────────────────────
// Health check endpoint
proposalRouter.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    model: config.ai.model,
    timestamp: new Date().toISOString(),
    environment: config.server.nodeEnv,
  });
});

// ── GET /api/proposals/schema ──────────────────────────────────
// Returns the expected request schema for API consumers
proposalRouter.get('/schema', (req, res) => {
  res.json({
    description: 'AI B2B Sustainable Proposal Generator — Request Schema',
    endpoint: 'POST /api/proposals/generate',
    required_fields: {
      companyName: { type: 'string', example: 'GreenTech Solutions Inc.' },
      industry: { type: 'string', example: 'Manufacturing' },
      budget: {
        type: 'number',
        min: config.proposal.minBudget,
        max: config.proposal.maxBudget,
        example: 50000,
      },
      company_size: {
        type: 'enum',
        values: ['startup', 'sme', 'enterprise'],
        example: 'sme',
      },
      sustainability_goals: {
        type: 'array<string>',
        min_items: 1,
        max_items: 10,
        example: ['Reduce carbon footprint by 30%', 'Achieve zero waste to landfill'],
      },
    },
    optional_fields: {
      currency: { type: 'string', default: 'USD', example: 'EUR' },
      region: { type: 'string', default: 'Global', example: 'North America' },
      timeline_months: { type: 'number', default: 12, min: 1, max: 60 },
      preferred_categories: {
        type: 'array<string>',
        values: [
          'renewable_energy', 'waste_reduction', 'water_conservation',
          'sustainable_packaging', 'carbon_offset', 'green_transport',
          'eco_materials', 'energy_efficiency', 'biodiversity', 'social_impact',
        ],
      },
    },
  });
});

// ── Error Handler ──────────────────────────────────────────────
function handleError(error, res, startTime) {
  const duration = Date.now() - startTime;

  if (error instanceof ValidationError) {
    logger.warn('Validation error in proposal request', {
      message: error.message,
      errors: error.errors,
    });
    return res.status(400).json({
      success: false,
      error: 'VALIDATION_ERROR',
      message: error.message,
      errors: error.errors,
      _response_time_ms: duration,
    });
  }

  if (error instanceof AIError) {
    logger.error('AI service error', {
      code: error.code,
      message: error.message,
    });

    const statusCode =
      error.code === 'AUTH_ERROR'
        ? 503
        : error.code === 'RATE_LIMIT'
        ? 429
        : error.code === 'TIMEOUT'
        ? 504
        : 502;

    return res.status(statusCode).json({
      success: false,
      error: error.code,
      message:
        statusCode === 503
          ? 'AI service configuration error. Check API key.'
          : `AI service error: ${error.message}`,
      _response_time_ms: duration,
    });
  }

  // Unexpected error
  logger.error('Unexpected server error', {
    error: error.message,
    stack: error.stack,
  });

  return res.status(500).json({
    success: false,
    error: 'INTERNAL_SERVER_ERROR',
    message: 'An unexpected error occurred. Please try again.',
    _response_time_ms: duration,
  });
}
