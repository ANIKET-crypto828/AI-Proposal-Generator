// src/ai/llama-client.js
// ─────────────────────────────────────────────────────────────
// Llama 3.1 405B client via Together AI API
// Handles requests, retries, and response parsing
// ─────────────────────────────────────────────────────────────
import { config } from '../config/env.js';
import { logger, logAIInteraction } from '../utils/logger.js';

const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 2000;

class LlamaClient {
  constructor() {
    this.baseUrl = config.ai.baseUrl;
    this.apiKey = config.ai.apiKey;
    this.model = config.ai.model;
    this.timeout = config.ai.timeout;
  }

  /**
   * Send a chat completion request to Llama 3.1 405B
   */
  async complete({ systemPrompt, userPrompt, requestId, temperature, maxTokens }) {
    const startTime = Date.now();
    let lastError;

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      try {
        logger.info(`AI request attempt ${attempt}/${MAX_RETRIES}`, { requestId });

        const response = await this._fetchWithTimeout({
          systemPrompt,
          userPrompt,
          temperature: temperature ?? config.ai.temperature,
          maxTokens: maxTokens ?? config.ai.maxTokens,
        });

        const durationMs = Date.now() - startTime;
        const content = response.choices[0]?.message?.content;
        const tokensUsed = response.usage?.total_tokens;

        if (!content) {
          throw new AIError('Empty response from model', 'EMPTY_RESPONSE');
        }

        logAIInteraction({
          requestId,
          operation: 'complete',
          prompt: userPrompt,
          systemPrompt,
          response: { preview: content.substring(0, 200) },
          tokensUsed,
          durationMs,
        });

        logger.info('AI request succeeded', { requestId, durationMs, tokensUsed });

        return {
          content,
          tokensUsed,
          durationMs,
          model: response.model,
        };
      } catch (error) {
        lastError = error;

        if (error instanceof AIError && !error.retryable) {
          break;
        }

        if (attempt < MAX_RETRIES) {
          const delay = RETRY_DELAY_MS * attempt;
          logger.warn(`AI request failed, retrying in ${delay}ms`, {
            requestId,
            attempt,
            error: error.message,
          });
          await sleep(delay);
        }
      }
    }

    logAIInteraction({
      requestId,
      operation: 'complete',
      prompt: userPrompt,
      systemPrompt,
      durationMs: Date.now() - startTime,
      error: lastError,
    });

    throw lastError;
  }

  /**
   * Internal fetch with timeout and error handling
   */
  async _fetchWithTimeout({ systemPrompt, userPrompt, temperature, maxTokens }) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const res = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
          'User-Agent': 'AI-B2B-Proposal-Generator/1.0',
        },
        body: JSON.stringify({
          model: this.model,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          max_tokens: maxTokens,
          temperature,
          top_p: 0.9,
          repetition_penalty: 1.1,
          stop: ['<|eot_id|>', '<|end_of_text|>'],
          stream: false,
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const errorBody = await res.text().catch(() => 'Unknown error');
        throw new AIError(
          `API request failed: ${res.status} ${res.statusText} - ${errorBody}`,
          this._classifyHttpError(res.status),
          res.status >= 500 // retryable for server errors
        );
      }

      return res.json();
    } catch (error) {
      if (error.name === 'AbortError') {
        throw new AIError(
          `Request timed out after ${this.timeout}ms`,
          'TIMEOUT',
          true
        );
      }
      throw error;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  _classifyHttpError(status) {
    if (status === 401) return 'AUTH_ERROR';
    if (status === 429) return 'RATE_LIMIT';
    if (status === 400) return 'BAD_REQUEST';
    if (status >= 500) return 'SERVER_ERROR';
    return 'HTTP_ERROR';
  }
}

export class AIError extends Error {
  constructor(message, code = 'AI_ERROR', retryable = false) {
    super(message);
    this.name = 'AIError';
    this.code = code;
    this.retryable = retryable;
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Export singleton instance
export const llamaClient = new LlamaClient();
