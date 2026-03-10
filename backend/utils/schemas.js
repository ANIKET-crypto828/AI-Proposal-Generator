// src/utils/schemas.js
// ─────────────────────────────────────────────────────────────
// Zod schemas for request validation and response typing
// ─────────────────────────────────────────────────────────────
import { z } from 'zod';
import { config } from '../config/env.js';

// ── Input Schemas ──────────────────────────────────────────────

export const ProposalRequestSchema = z.object({
  companyName: z
    .string()
    .min(2, 'Company name must be at least 2 characters')
    .max(100),

  industry: z
    .string()
    .min(2, 'Industry must be at least 2 characters')
    .max(100),

  budget: z
    .number()
    .min(config.proposal.minBudget, `Minimum budget is ${config.proposal.minBudget}`)
    .max(config.proposal.maxBudget, `Maximum budget is ${config.proposal.maxBudget}`),

  currency: z
    .string()
    .length(3)
    .default(config.proposal.defaultCurrency)
    .transform((v) => v.toUpperCase()),

  sustainability_goals: z
    .array(z.string().min(3).max(200))
    .min(1, 'At least one sustainability goal is required')
    .max(10, 'Maximum 10 sustainability goals'),

  company_size: z.enum(['startup', 'sme', 'enterprise']),

  region: z
    .string()
    .min(2)
    .max(100)
    .optional()
    .default('Global'),

  preferred_categories: z
    .array(
      z.enum([
        'renewable_energy',
        'waste_reduction',
        'water_conservation',
        'sustainable_packaging',
        'carbon_offset',
        'green_transport',
        'eco_materials',
        'energy_efficiency',
        'biodiversity',
        'social_impact',
      ])
    )
    .optional()
    .default([]),

  timeline_months: z
    .number()
    .int()
    .min(1)
    .max(60)
    .optional()
    .default(12),
});

// ── Output Schemas (what AI must return) ──────────────────────

export const ProductItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  category: z.string(),
  description: z.string(),
  unit_price: z.number().positive(),
  recommended_quantity: z.number().int().positive(),
  total_cost: z.number().positive(),
  sustainability_score: z.number().min(1).max(10),
  certifications: z.array(z.string()),
  co2_reduction_kg_per_year: z.number().nonnegative(),
  roi_months: z.number().positive(),
  why_recommended: z.string(),
});

export const BudgetAllocationSchema = z.object({
  total_budget: z.number(),
  allocated_budget: z.number(),
  remaining_budget: z.number(),
  allocation_by_category: z.record(
    z.object({
      amount: z.number(),
      percentage: z.number(),
    })
  ),
  contingency_reserve: z.number(),
  implementation_costs: z.number(),
});

export const ImpactSummarySchema = z.object({
  headline: z.string(),
  total_co2_reduction_tons_per_year: z.number(),
  sdg_alignment: z.array(
    z.object({
      goal_number: z.number().int().min(1).max(17),
      goal_name: z.string(),
      relevance: z.string(),
    })
  ),
  key_benefits: z.array(z.string()),
  risks_and_mitigations: z.array(
    z.object({
      risk: z.string(),
      mitigation: z.string(),
    })
  ),
  estimated_payback_years: z.number().positive(),
  esg_score_impact: z.string(),
  narrative: z.string(),
});

export const ProposalOutputSchema = z.object({
  proposal_id: z.string(),
  generated_at: z.string(),
  company_name: z.string(),
  industry: z.string(),
  timeline_months: z.number(),
  product_mix: z.array(ProductItemSchema),
  budget_allocation: BudgetAllocationSchema,
  cost_breakdown: z.object({
    products_total: z.number(),
    implementation_fee: z.number(),
    training_cost: z.number(),
    maintenance_annual: z.number(),
    grand_total_year_one: z.number(),
    currency: z.string(),
  }),
  impact_summary: ImpactSummarySchema,
  implementation_roadmap: z.array(
    z.object({
      phase: z.number().int(),
      name: z.string(),
      duration_weeks: z.number(),
      activities: z.array(z.string()),
      milestones: z.array(z.string()),
    })
  ),
  metadata: z.object({
    model_used: z.string(),
    tokens_used: z.number().optional(),
    generation_time_ms: z.number(),
    confidence_score: z.number().min(0).max(1),
  }),
});
