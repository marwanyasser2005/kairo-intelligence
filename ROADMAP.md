# KAIRO Intelligence — Engineering & Community Roadmap

> Planning document, not a statement that milestones are completed. Dates and scope may change based on testing, external feedback and maintainer capacity.

## Mission
Make bilingual environmental decision support more understandable, reproducible, and measurable, with a clear boundary between observations, assumptions, calculations and AI-generated interpretation.

## Six-month engineering plan (relative to project kickoff)

| Phase | Focus | Public, reviewable deliverable | Acceptance criteria |
| --- | --- | --- | --- |
| Month 1 | Open-source readiness | License decision, contributor onboarding, architecture map and baseline quality report | Permissions cleared; local setup documented; no claim of an approved license before publication |
| Month 2 | Calculation integrity | Assumptions registry, reproducible input/output examples, boundary tests | Coefficients have sources/date or are marked provisional; edge cases have tests |
| Month 3 | AI evaluation | Bilingual, privacy-safe fixtures and a repeatable evaluation protocol | Scored outcomes include evidence fidelity, refusal/uncertainty, language and safety |
| Month 4 | Security & reliability | Threat-model review, negative tests, CI improvements | No secrets in fixtures/logs; failure paths are exercised |
| Month 5 | Reuse & accessibility | Documented module contracts, Arabic/English contribution guidance | A newcomer can reproduce a module's result and report a defect |
| Month 6 | Impact & community | Public impact ledger, release notes, contributor-friendly issues | Every impact claim links to dated evidence; independently reviewable release candidate |

## Engineering backlog
- [x] Select Apache-2.0 for project-owned code.
- [ ] Complete third-party source, design asset and data rights audit.
- [ ] Audit Egypt-specific tariff and emissions coefficients against dated primary sources.
- [ ] Cover zero, negative, missing, NaN and extreme numeric inputs across calculation entry points.
- [ ] Add a repeatable, offline AI evaluation harness with bilingual fixtures; never require real provider credentials in CI.
- [ ] Publish an honest test baseline and coverage methodology.
- [ ] Document threat boundaries for the server-side AI gateway and Supabase RLS.
- [ ] Record verified usage/adoption metrics without publishing personal data.
- [ ] Assess code modules for reuse outside the hosted KAIRO application.
- [ ] Create first public release only after the release checklist passes.

## How progress is tracked
Use GitHub Issues and pull requests for individual milestones. An unchecked item is not a promise of completion. Publish dated release notes and update [docs/IMPACT_REPORT.md](docs/IMPACT_REPORT.md) when verifiable evidence becomes available.

## Scope and constraints
KAIRO is decision support, not a calibrated sensor, official utility tariff, certified impact audit or medical service. See [docs/METHODOLOGY.md](docs/METHODOLOGY.md) and [docs/LIMITATIONS.md](docs/LIMITATIONS.md).
