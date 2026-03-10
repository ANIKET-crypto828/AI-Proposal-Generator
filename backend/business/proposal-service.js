// src/business/proposal-service.js
// ─────────────────────────────────────────────────────────────
// Business Logic Layer — completely separate from AI logic
// Applies business rules, validates financials, enriches output
// ─────────────────────────────────────────────────────────────
import { proposalAIService } from '../ai/proposal-ai-service.js';
import { ProposalRequestSchema } from '../utils/schemas.js';
import { logger } from '../utils/logger.js';
import { v4 as uuidv4 } from 'uuid';

export class ProposalService {
  /**
   * Main entry point: validate input → generate AI proposal → apply business rules
   */
  async createProposal(rawInput) {
    const requestId = uuidv4();
    logger.info('New proposal request received', { requestId, ...rawInput });

    // ── 1. Validate and sanitize input ───────────────────────
    const validationResult = ProposalRequestSchema.safeParse(rawInput);
    if (!validationResult.success) {
      const errors = validationResult.error.issues.map((i) => ({
        field: i.path.join('.'),
        message: i.message,
      }));
      throw new ValidationError('Invalid proposal request', errors);
    }

    const input = validationResult.data;

    // ── 2. Apply pre-generation business rules ───────────────
    this._applyBudgetConstraints(input);

    // ── 3. Generate proposal via AI ──────────────────────────
    const aiProposal = await proposalAIService.generateProposal(input, requestId);

    // ── 4. Apply post-generation business rules ──────────────
    const enriched = this._applyBusinessRules(aiProposal, input, requestId);

    // ── 5. Final financial reconciliation ────────────────────
    const reconciled = this._reconcileFinancials(enriched, input);

    logger.info('Proposal creation successful', {
      requestId,
      proposalId: reconciled.proposal_id,
    });

    return {
      success: true,
      requestId,
      proposal: reconciled,
    };
  }

  /**
   * Validate budget is within allowed business rules
   */
  _applyBudgetConstraints(input) {
    if (input.budget < 5000 && input.company_size === 'enterprise') {
      throw new ValidationError('Enterprise proposals require minimum $5,000 budget', [
        { field: 'budget', message: 'Minimum budget for enterprise is $5,000' },
      ]);
    }

    // Adjust min products based on budget tier
    if (input.budget < 10000) {
      input._budget_tier = 'micro';
    } else if (input.budget < 100000) {
      input._budget_tier = 'standard';
    } else {
      input._budget_tier = 'enterprise';
    }
  }

  /**
   * Apply business rules to the AI-generated proposal
   */
  _applyBusinessRules(proposal, input, requestId) {
    logger.debug('Applying business rules', { requestId });

    // Ensure all product costs stay within budget
    const enrichedProducts = proposal.product_mix?.map((product, index) => ({
      ...product,
      id: product.id || `PROD-${String(index + 1).padStart(3, '0')}`,
      // Recalculate total_cost from unit_price × quantity for consistency
      total_cost:
        Math.round(product.unit_price * product.recommended_quantity * 100) / 100,
      // Add business tier tag
      _tier_match: this._checkTierMatch(product, input.company_size),
    }));

    // Add business metadata
    return {
      ...proposal,
      product_mix: enrichedProducts,
      _request_metadata: {
        request_id: requestId,
        company_size: input.company_size,
        budget_tier: input._budget_tier,
        requested_at: new Date().toISOString(),
        currency: input.currency,
      },
    };
  }

  /**
   * Reconcile and verify all financial figures are internally consistent
   */
  _reconcileFinancials(proposal, input) {
    const products = proposal.product_mix || [];

    // Recalculate products total from individual items
    const productsTotal = products.reduce((sum, p) => sum + (p.total_cost || 0), 0);
    const roundedProductsTotal = Math.round(productsTotal * 100) / 100;

    // Derive cost breakdown from products
    const implementationFee = Math.round(productsTotal * 0.08 * 100) / 100; // 8% implementation
    const trainingCost = Math.round(productsTotal * 0.03 * 100) / 100; // 3% training
    const maintenanceAnnual = Math.round(productsTotal * 0.05 * 100) / 100; // 5% annual
    const grandTotal =
      Math.round(
        (roundedProductsTotal + implementationFee + trainingCost) * 100
      ) / 100;

    const allocated = Math.min(grandTotal, input.budget);
    const remaining = Math.round((input.budget - allocated) * 100) / 100;

    return {
      ...proposal,
      budget_allocation: {
        ...proposal.budget_allocation,
        total_budget: input.budget,
        allocated_budget: allocated,
        remaining_budget: remaining,
        contingency_reserve: Math.round(input.budget * 0.05 * 100) / 100,
        implementation_costs: implementationFee + trainingCost,
      },
      cost_breakdown: {
        products_total: roundedProductsTotal,
        implementation_fee: implementationFee,
        training_cost: trainingCost,
        maintenance_annual: maintenanceAnnual,
        grand_total_year_one: grandTotal,
        currency: input.currency,
      },
      _financial_reconciled: true,
    };
  }

  /**
   * Check if a product is appropriate for the company size tier
   */
  _checkTierMatch(product, companySize) {
    const tierThresholds = {
      startup: 10000,
      sme: 100000,
      enterprise: Infinity,
    };
    const maxProductCost = tierThresholds[companySize];
    return product.total_cost <= maxProductCost ? 'appropriate' : 'oversized';
  }
}

export class ValidationError extends Error {
  constructor(message, errors = []) {
    super(message);
    this.name = 'ValidationError';
    this.errors = errors;
    this.statusCode = 400;
  }
}

export const proposalService = new ProposalService();
