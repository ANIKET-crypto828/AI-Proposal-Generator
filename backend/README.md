# AI B2B Proposal Generator

> Generates comprehensive, structured B2B sustainable product proposals using **Llama 3.1 405B** via Together AI.

---

## Features

| Feature | Description |
|---|---|
| 🤖 **Llama 3.1 405B** | State-of-the-art model via Together AI |
| 🌱 **Sustainable Product Mix** | 4–8 tailored products per proposal |
| 💰 **Budget Allocation** | Intelligent budget distribution with reconciliation |
| 📊 **Cost Breakdown** | Products, implementation, training, maintenance |
| 🌍 **Impact Positioning** | CO2 reduction, SDG alignment, ESG narrative |
| 📋 **Structured JSON** | Fully typed, validated output every time |
| 📝 **Prompt Logging** | Every AI interaction logged with full context |
| 🔒 **Input Validation** | Zod schemas for both request and response |
| ⚡ **Error Handling** | Typed errors, retries, partial recovery |

---

## Architecture

```
src/
├── config/
│   └── env.js              # Environment-based config (all keys in one place)
├── ai/                     # ── AI LAYER (isolated) ──
│   ├── llama-client.js     # Together AI HTTP client, retries, timeout
│   ├── prompts.js          # Prompt templates (system + user)
│   └── proposal-ai-service.js  # Orchestrates: prompt → LLM → parse → validate
├── business/               # ── BUSINESS LOGIC LAYER (isolated) ──
│   └── proposal-service.js # Input validation, budget rules, financial reconciliation
├── routes/
│   └── proposal.routes.js  # Express route handlers + error mapping
├── utils/
│   ├── logger.js           # Winston logger + dedicated AI interaction logger
│   └── schemas.js          # Zod schemas for request and response
└── server.js               # Express app setup + middleware
```

**Key Design Principle**: AI logic (`src/ai/`) and business logic (`src/business/`) are completely separated. The business service calls the AI service, but the AI service has no knowledge of business rules.

---

## Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment
```bash
cp .env.example .env
```

Edit `.env` and set your **Together AI API key**:
```env
TOGETHER_API_KEY=your_key_from_api.together.xyz
```

Get a free API key at [api.together.xyz](https://api.together.xyz/)

### 3. Start the server
```bash
npm run dev      # Development (auto-reload)
npm start        # Production
```

### 4. Run tests
```bash
npm test
```

---

## API Reference

### `POST /api/proposals/generate`

Generate a complete B2B sustainable proposal.

**Request Body:**
```json
{
  "companyName": "GreenTech Solutions Inc.",
  "industry": "Manufacturing",
  "budget": 75000,
  "currency": "USD",
  "company_size": "sme",
  "region": "North America",
  "timeline_months": 12,
  "sustainability_goals": [
    "Reduce carbon footprint by 30%",
    "Achieve zero waste to landfill by 2026"
  ],
  "preferred_categories": ["renewable_energy", "waste_reduction"]
}
```

**Preferred Categories (optional):**
`renewable_energy` | `waste_reduction` | `water_conservation` | `sustainable_packaging` | `carbon_offset` | `green_transport` | `eco_materials` | `energy_efficiency` | `biodiversity` | `social_impact`

**Response:**
```json
{
  "success": true,
  "requestId": "uuid",
  "proposal": {
    "proposal_id": "PROP-A1B2C3D4",
    "product_mix": [...],
    "budget_allocation": {...},
    "cost_breakdown": {...},
    "impact_summary": {...},
    "implementation_roadmap": [...],
    "metadata": { "tokens_used": 3241, "generation_time_ms": 12400 }
  }
}
```

### `GET /api/proposals/health`
Server and model health check.

### `GET /api/proposals/schema`
Full request schema documentation.

---

## Logging

Three log files are created in `./logs/`:

| File | Contents |
|---|---|
| `app.log` | All application events |
| `error.log` | Errors only |
| `ai-interactions.log` | Every AI prompt + response (audit trail) |

---

## Error Codes

| Code | HTTP | Description |
|---|---|---|
| `VALIDATION_ERROR` | 400 | Invalid request input |
| `AUTH_ERROR` | 503 | Invalid or missing API key |
| `RATE_LIMIT` | 429 | Too many requests to AI provider |
| `TIMEOUT` | 504 | AI request timed out (default: 60s) |
| `PARSE_ERROR` | 502 | AI returned invalid JSON |
| `RATE_LIMIT_EXCEEDED` | 429 | API rate limit reached |
