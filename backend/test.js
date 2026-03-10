// tests/test.js
// ─────────────────────────────────────────────────────────────
// Integration tests & sample usage
// Run: node tests/test.js
// ─────────────────────────────────────────────────────────────
import 'dotenv/config';

const BASE_URL = `http://localhost:${process.env.PORT || 3000}`;

// ── Test Helpers ───────────────────────────────────────────────
async function request(method, path, body) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: await res.json() };
}

function pass(msg) { console.log(`  ✅ ${msg}`); }
function fail(msg) { console.log(`  ❌ ${msg}`); }
function section(msg) { console.log(`\n📋 ${msg}`); }

// ── Test Cases ─────────────────────────────────────────────────
async function testHealthCheck() {
  section('Health Check');
  const { status, data } = await request('GET', '/api/proposals/health');
  status === 200 ? pass('Health endpoint returns 200') : fail(`Expected 200, got ${status}`);
  data.status === 'healthy' ? pass('Status is healthy') : fail('Status not healthy');
}

async function testSchema() {
  section('Schema Endpoint');
  const { status, data } = await request('GET', '/api/proposals/schema');
  status === 200 ? pass('Schema endpoint returns 200') : fail(`Expected 200, got ${status}`);
  data.required_fields ? pass('Schema has required fields') : fail('Missing required_fields');
}

async function testValidationErrors() {
  section('Validation Error Handling');

  // Missing required fields
  const { status: s1, data: d1 } = await request('POST', '/api/proposals/generate', {});
  s1 === 400 ? pass('Empty body returns 400') : fail(`Expected 400, got ${s1}`);
  d1.error === 'VALIDATION_ERROR' ? pass('Returns VALIDATION_ERROR code') : fail('Wrong error code');

  // Budget too low
  const { status: s2, data: d2 } = await request('POST', '/api/proposals/generate', {
    companyName: 'Test Co',
    industry: 'Tech',
    budget: 10, // below minimum
    company_size: 'sme',
    sustainability_goals: ['Reduce emissions'],
  });
  s2 === 400 ? pass('Budget below minimum returns 400') : fail(`Expected 400, got ${s2}`);

  // Invalid company_size
  const { status: s3 } = await request('POST', '/api/proposals/generate', {
    companyName: 'Test Co',
    industry: 'Tech',
    budget: 50000,
    company_size: 'mega-corp', // invalid
    sustainability_goals: ['Reduce emissions'],
  });
  s3 === 400 ? pass('Invalid company_size returns 400') : fail(`Expected 400, got ${s3}`);
}

async function testFullProposalGeneration() {
  section('Full Proposal Generation (Live API Test)');
  console.log('  ⏳ Calling Llama 3.1 405B... (may take 30-60 seconds)');

  const payload = {
    companyName: 'Nordic Logistics AS',
    industry: 'Transportation & Logistics',
    budget: 75000,
    currency: 'USD',
    company_size: 'sme',
    region: 'Northern Europe',
    timeline_months: 18,
    sustainability_goals: [
      'Reduce fleet carbon emissions by 40% within 2 years',
      'Achieve ISO 14001 environmental certification',
      'Implement circular economy principles in warehouse operations',
      'Reduce single-use plastic packaging by 80%',
    ],
    preferred_categories: ['green_transport', 'energy_efficiency', 'sustainable_packaging'],
  };

  try {
    const startTime = Date.now();
    const { status, data } = await request('POST', '/api/proposals/generate', payload);
    const duration = Date.now() - startTime;

    status === 200 ? pass(`Proposal generated (${duration}ms)`) : fail(`Expected 200, got ${status}: ${JSON.stringify(data)}`);

    if (status === 200 && data.proposal) {
      const p = data.proposal;
      p.product_mix?.length > 0 ? pass(`Product mix: ${p.product_mix.length} products`) : fail('No products in mix');
      p.budget_allocation ? pass('Budget allocation present') : fail('Missing budget allocation');
      p.cost_breakdown ? pass('Cost breakdown present') : fail('Missing cost breakdown');
      p.impact_summary ? pass('Impact summary present') : fail('Missing impact summary');
      p.implementation_roadmap?.length > 0 ? pass(`Roadmap: ${p.implementation_roadmap.length} phases`) : fail('No roadmap');

      // Financial consistency check
      const productsTotal = p.product_mix.reduce((s, pr) => s + pr.total_cost, 0);
      const breakdown = p.cost_breakdown;
      const diff = Math.abs(productsTotal - breakdown.products_total);
      diff < 1 ? pass(`Financial consistency: products total matches (${productsTotal.toFixed(2)})`) : fail(`Financial mismatch: ${productsTotal} vs ${breakdown.products_total}`);

      console.log('\n  📊 Sample output preview:');
      console.log(`     Company: ${p.company_name}`);
      console.log(`     Products: ${p.product_mix.map(pr => pr.name).join(', ')}`);
      console.log(`     CO2 reduction: ${p.impact_summary?.total_co2_reduction_tons_per_year} tons/year`);
      console.log(`     Grand total: ${breakdown.currency} ${breakdown.grand_total_year_one?.toLocaleString()}`);
      console.log(`     AI tokens used: ${p.metadata?.tokens_used}`);
    }
  } catch (error) {
    fail(`Request failed: ${error.message}`);
  }
}

// ── Run All Tests ──────────────────────────────────────────────
async function runTests() {
  console.log('🧪 AI B2B Proposal Generator — Test Suite');
  console.log('==========================================');

  try {
    await testHealthCheck();
    await testSchema();
    await testValidationErrors();

    // Only run live API test if API key is set
    if (process.env.TOGETHER_API_KEY && process.env.TOGETHER_API_KEY !== 'your_together_api_key_here') {
      await testFullProposalGeneration();
    } else {
      section('Full Proposal Generation (SKIPPED — set TOGETHER_API_KEY to enable)');
    }

    console.log('\n✅ Tests complete\n');
  } catch (error) {
    console.error('\n💥 Test suite failed:', error.message);
    process.exit(1);
  }
}

runTests();
