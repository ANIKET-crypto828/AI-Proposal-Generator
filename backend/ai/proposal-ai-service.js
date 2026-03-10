// src/ai/proposal-ai-service.js
// ─────────────────────────────────────────────────────────────
// AI logic layer — separated from business logic
// Handles: prompt construction, LLM invocation, JSON parsing,
//          schema validation, and output enrichment
// ─────────────────────────────────────────────────────────────
import { llamaClient, AIError } from './llama-client.js';
import { PROPOSAL_SYSTEM_PROMPT, buildProposalPrompt } from './prompts.js';
import { ProposalOutputSchema } from '../utils/schemas.js';
import { logger } from '../utils/logger.js';
import { config } from '../config/env.js';

export class ProposalAIService {
  /**
   * Generate a complete B2B sustainable proposal using Llama 3.1 405B
   * This is pure AI logic — business rules are applied separately
   *
   * @param {object} input - Validated proposal request
   * @param {string} requestId - Trace ID for logging
   * @returns {object} Validated proposal JSON
   */
  async generateProposal(input, requestId) {
    logger.info('Starting AI proposal generation', {
      requestId,
      company: input.companyName,
      budget: input.budget,
      industry: input.industry,
    });

    // 1. Build prompt
    const userPrompt = buildProposalPrompt(input);
    logger.debug('Prompt built', {
      requestId,
      promptLength: userPrompt.length,
    });

    // 2. Call Llama 3.1 405B
    const aiResponse = await llamaClient.complete({
      systemPrompt: PROPOSAL_SYSTEM_PROMPT,
      userPrompt,
      requestId,
      temperature: 0.3, // Low temp for consistent JSON output
      maxTokens: 4096,
    });

    // 3. Parse JSON from AI response
    const rawProposal = this._parseJSON(aiResponse.content, requestId);

    // 4. Enrich with actual metadata
    rawProposal.metadata = {
      ...rawProposal.metadata,
      model_used: config.ai.model,
      tokens_used: aiResponse.tokensUsed,
      generation_time_ms: aiResponse.durationMs,
    };

    // 5. Validate against output schema
    const validated = this._validateOutput(rawProposal, requestId);

    logger.info('AI proposal generation complete', {
      requestId,
      productsCount: validated.product_mix.length,
      tokensUsed: aiResponse.tokensUsed,
    });

    return validated;
  }

  /**
   * Parse JSON from AI response, handling common LLM output issues
   */
  _parseJSON(content, requestId) {
    let cleanContent = content.trim();

    // Strip markdown code fences if present
    cleanContent = cleanContent
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();

    // Find JSON boundaries in case of preamble/postamble
    const jsonStart = cleanContent.indexOf('{');
    const jsonEnd = cleanContent.lastIndexOf('}');

    if (jsonStart === -1 || jsonEnd === -1) {
      throw new AIError(
        'AI response did not contain valid JSON object',
        'PARSE_ERROR',
        false
      );
    }

    const jsonStr = cleanContent.substring(jsonStart, jsonEnd + 1);

    try {
      const parsed = JSON.parse(jsonStr);
      logger.debug('JSON parsed successfully', { requestId });
      return parsed;
    } catch (parseError) {
      logger.error('JSON parse failed', {
        requestId,
        error: parseError.message,
        contentPreview: jsonStr.substring(0, 300),
      });
      throw new AIError(
        `Failed to parse AI response as JSON: ${parseError.message}`,
        'PARSE_ERROR',
        false
      );
    }
  }

  /**
   * Validate AI output against the Zod schema
   */
  _validateOutput(raw, requestId) {
    const result = ProposalOutputSchema.safeParse(raw);

    if (!result.success) {
      const issues = result.error.issues.map(
        (i) => `${i.path.join('.')}: ${i.message}`
      );

      logger.warn('AI output schema validation failed', {
        requestId,
        issues: issues.slice(0, 10), // Log first 10 issues
      });

      // Attempt partial recovery — return raw with warnings
      logger.info('Attempting partial recovery of invalid AI output', { requestId });
      return {
        ...raw,
        _validation_warnings: issues,
      };
    }

    return result.data;
  }
}

export const proposalAIService = new ProposalAIService();
