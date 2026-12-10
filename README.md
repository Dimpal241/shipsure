# ShipSure
### AI App Testing & Launch Readiness Copilot

**Build with AI. Test with confidence. Launch with ShipSure.**

[Live Demo](https://shipsure-mqq6.vercel.app) · [GitHub Repository](https://github.com/Dimpal241/shipsure)

## Overview

ShipSure is an AI-powered application testing and release-readiness platform that helps development teams manage software quality throughout the development lifecycle.

It brings requirements, test cases, test execution, bug tracking, quality analytics, and release decisions into a single workspace. Its AI capabilities help generate test cases and identify potential quality risks, while a deterministic readiness engine evaluates whether an application is ready for release.

## Key Features

- **Project Management:** Create and manage projects in a centralized workspace.
- **Requirement Management:** Organize project requirements and track their test coverage.
- **AI Test Generation:** Generate test cases from requirements using Google Gemini, with the ability to review and edit drafts before saving.
- **Test Execution:** Record manual test results as Passed, Failed, or Blocked.
- **Bug Tracking:** Manage defects with severity levels, status, and reproduction steps.
- **Quality Analytics:** Visualize requirement coverage, test outcomes, and bug distribution.
- **Release Readiness:** Calculate a readiness score and determine GO/NO-GO status using deterministic quality rules.
- **AI Quality Intelligence:** Identify potential risks, missing coverage, recurring failures, and improvement recommendations.
- **Quality Reports:** Save, view, and export release-readiness reports.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | Next.js 16, React 19, Tailwind CSS 4 |
| Language | TypeScript |
| Backend | Next.js API Routes |
| Database | Supabase PostgreSQL |
| Authentication | Supabase Auth |
| AI Integration | Google Gemini |
| Validation | Zod |
| Charts | Recharts |
| Deployment | Vercel |

## How Release Readiness Works

ShipSure evaluates release quality using three factors:

- Requirement coverage — 40%
- Test pass rate — 40%
- Bug burden — 20%

The readiness engine produces a score and a GO/NO-GO decision. Unresolved critical bugs block a GO decision, regardless of the overall score.

AI-generated recommendations provide additional insight but cannot override the deterministic release decision.

## Getting Started

### Prerequisites

- Node.js 20.9 or later
- npm
- Supabase project
- Google Gemini API key for AI features

### Installation

```bash
git clone https://github.com/Dimpal241/shipsure.git
cd shipsure
npm install
```

### Environment Variables

Create a `.env.local` file in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=your_gemini_model
```

### Database Setup

1. Open your Supabase project.
2. Navigate to the SQL Editor.
3. Execute the SQL script in `supabase/schema.sql`.
4. Configure Supabase Authentication and email redirect URLs for your application.

### Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Create production build |
| `npm start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm test` | Run automated tests |
| `npx tsc --noEmit` | Run TypeScript checks |

## Testing

The project includes automated tests covering:

- Input validation and data schemas
- Requirement coverage calculations
- Release-readiness calculations
- AI response parsing
- Report generation and escaping
- API route behavior and access control

**Latest verification:** 89 tests passing, with lint, TypeScript, and production build checks successful.

## Security

- Supabase Row-Level Security (RLS) protects user-owned records.
- Authentication is handled through Supabase Auth.
- Ownership is derived from the authenticated user.
- Gemini API calls are handled server-side.
- Test execution history is append-only.

## Deployment

ShipSure is deployed on Vercel.

**Live Application:** https://shipsure-mqq6.vercel.app

The application can also be deployed by importing the GitHub repository into Vercel and configuring the required environment variables.

---

**Built by Dimpal241**
