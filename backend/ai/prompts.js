// src/ai/prompts.js
// ─────────────────────────────────────────────────────────────
// Prompt templates for B2B sustainable proposal generation
// ─────────────────────────────────────────────────────────────

export const PROPOSAL_SYSTEM_PROMPT = `You are an expert B2B sustainability consultant and procurement specialist with 20+ years of experience helping companies transition to sustainable operations. You have deep knowledge of:
- Sustainable product markets and pricing (2024 data)
- ESG reporting frameworks (GRI, SASB, TCFD)
- UN Sustainable Development Goals (SDGs)
- Carbon accounting and lifecycle analysis
- B2B procurement and ROI modeling
- Industry-specific sustainability regulations

Your task is to generate comprehensive, realistic B2B sustainable product proposals with accurate cost estimates, measurable impact metrics, and actionable implementation roadmaps.

CRITICAL RULES:
1. You MUST respond with ONLY valid JSON — no markdown, no preamble, no explanation outside the JSON
2. All monetary values must be realistic market prices (not inflated or deflated)
3. Budget allocation MUST sum to exactly the provided total budget
4. Product costs must be internally consistent (unit_price × quantity = total_cost)
5. CO2 estimates must be scientifically defensible
6. Every number must be justified by industry benchmarks
7. Return ONLY the JSON object specified, nothing else`;

/**
 * Build the user prompt for proposal generation
 */
export function buildProposalPrompt(input) {
  const categoriesText =
    input.preferred_categories?.length > 0
      ? `Preferred categories: ${input.preferred_categories.join(', ')}`
      : 'No category preference — recommend the most impactful mix';

  return `Generate a comprehensive B2B sustainable product proposal for the following client:

CLIENT PROFILE:
- Company: ${input.companyName}
- Industry: ${input.industry}
- Company Size: ${input.company_size} (startup = <50 employees, sme = 50-500, enterprise = 500+)
- Region: ${input.region}
- Total Budget: ${input.currency} ${input.budget.toLocaleString()}
- Implementation Timeline: ${input.timeline_months} months
- ${categoriesText}

SUSTAINABILITY GOALS:
${input.sustainability_goals.map((g, i) => `${i + 1}. ${g}`).join('\n')}

REQUIRED OUTPUT FORMAT (return ONLY this JSON structure):
{
  "proposal_id": "PROP-[random 8 char alphanumeric]",
  "generated_at": "[ISO 8601 timestamp]",
  "company_name": "${input.companyName}",
  "industry": "${input.industry}",
  "timeline_months": ${input.timeline_months},
  
  "product_mix": [
    // 4-8 products tailored to the client
    {
      "id": "PROD-001",
      "name": "Specific product name",
      "category": "category_name",
      "description": "Detailed 2-3 sentence description",
      "unit_price": 0.00,
      "recommended_quantity": 0,
      "total_cost": 0.00,
      "sustainability_score": 8.5,  // 1-10
      "certifications": ["ISO 14001", "Energy Star"],
      "co2_reduction_kg_per_year": 0,
      "roi_months": 0,
      "why_recommended": "Specific reason tied to their industry and goals"
    }
  ],
  
  "budget_allocation": {
    "total_budget": ${input.budget},
    "allocated_budget": 0,  // must be <= total_budget
    "remaining_budget": 0,
    "allocation_by_category": {
      "category_name": { "amount": 0, "percentage": 0 }
    },
    "contingency_reserve": 0,  // typically 5-10% of budget
    "implementation_costs": 0  // setup, installation, training
  },
  
  "cost_breakdown": {
    "products_total": 0,
    "implementation_fee": 0,
    "training_cost": 0,
    "maintenance_annual": 0,
    "grand_total_year_one": 0,
    "currency": "${input.currency}"
  },
  
  "impact_summary": {
    "headline": "One powerful sentence summarizing the impact",
    "total_co2_reduction_tons_per_year": 0,
    "sdg_alignment": [
      {
        "goal_number": 7,
        "goal_name": "Affordable and Clean Energy",
        "relevance": "How this proposal supports this SDG"
      }
    ],
    "key_benefits": ["benefit 1", "benefit 2", "benefit 3"],
    "risks_and_mitigations": [
      { "risk": "Specific risk", "mitigation": "How to address it" }
    ],
    "estimated_payback_years": 0,
    "esg_score_impact": "Estimated ESG score improvement description",
    "narrative": "3-4 sentence compelling narrative for executives"
  },
  
  "implementation_roadmap": [
    {
      "phase": 1,
      "name": "Phase name",
      "duration_weeks": 4,
      "activities": ["activity 1", "activity 2"],
      "milestones": ["milestone 1"]
    }
  ],
  
  "metadata": {
    "model_used": "meta-llama/Meta-Llama-3.1-405B-Instruct-Turbo",
    "tokens_used": null,
    "generation_time_ms": null,
    "confidence_score": 0.87  // 0-1, your confidence in this proposal
  }
}

Ensure all budget numbers are consistent and sum correctly. Make product recommendations highly specific to the ${input.industry} industry. Return ONLY the JSON.`;
}
