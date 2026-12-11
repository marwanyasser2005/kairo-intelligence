# Architecture and data flow

This document maps repository components; it is not a security certification.

## Runtime structure
```mermaid
flowchart LR
  User[Arabic / English user] --> UI[React 19 application]
  UI --> Facts[Deterministic services and calculators]
  UI --> API[Same-origin server AI gateway]
  API --> Validation[Origin, payload and rate validation]
  Validation --> Model[Upstream model service, server credentials]
  UI --> Store[Local storage / optional Supabase]
  Facts --> Reports[Scenarios and impact reports]
  Model --> Reports
  Store --> Reports
```

## Source map
| Boundary | Source | Responsibility |
| --- | --- | --- |
| UI and routing | `App.tsx`, `pages/`, `components/`, `contexts/` | User workflows, localization and presentation |
| Environmental calculations | `utils/calculations.ts`, `services/tariffEngine.ts`, `services/foodFacts.ts`, `services/mobilityFacts.ts` | Formula-based, reviewable estimates |
| Impact evidence | `services/impactVerification.ts`, `pages/ImpactVerification.tsx` | Baseline/follow-up normalization, scoring and export |
| AI interface | `services/aiClient.ts`, `aiGateway.ts`, `api/ai/generate.ts`, `server.ts` | Request validation, server mediation and response handling |
| Model routing | `services/tokenRouterService.ts`, `tokenRouterGateway.ts` | Model capability and fallback routing |
| Security | `security.ts`, `utils/fileSecurity.ts`, `supabase/migrations/` | Headers, input constraints and owner-oriented data rules |
| Data | `services/kairoDatabase.ts`, `services/SessionStore.ts`, `utils/supabase.ts` | Persistence and session behavior |
| Testing | `tests/`, `.github/workflows/ci.yml` | Automated quality checks |

## Trust boundaries
1. **Browser → API:** Treat all browser inputs, filenames, uploaded images and prompts as untrusted. Verify origin, size, schema and content type on the server.
2. **API → AI provider:** Keep provider credentials on the server. A generated narrative is not measured environmental evidence.
3. **User → persistence:** Minimize retained information and review RLS and access boundaries before deployment.
4. **Measurements → results:** Preserve units, periods, provenance, calculation assumptions and comparison scope.
5. **Reports → users:** Clearly distinguish observed values, modeled estimates, forecasts and verified outcomes.

## Local execution
Use Node 22 and npm, `npm ci`, then `npm run dev`. See `.env.example` for server configuration; never commit actual credentials. For repository checks: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`.

## Change management
Any API/schema change needs contract tests, security review and documentation; any environmental coefficient change needs a dated reference, change explanation and regression tests. See [AI evaluation](AI_EVALUATION.md).
