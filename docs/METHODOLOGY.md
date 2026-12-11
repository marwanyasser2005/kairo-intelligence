# Environmental methodology and assumptions registry

KAIRO combines deterministic calculations with AI-assisted explanations. Mathematical reproducibility does not establish that input factors are geographically current or empirically validated.

## Representative source-level assumptions
The following constants were observed in `utils/calculations.ts`; they are **implementation assumptions**, not independently verified or currently official national figures.

| Quantity | Value in source | Unit | Caution |
| --- | --- | --- | --- |
| Tap leak rate | 3 | L/hour per leaking tap | Scenario estimate |
| Toilet leak rate | 20 | L/hour per leaking toilet | Scenario estimate |
| Water blended rate | 12.5 | EGP/m³ | Approximation, not a verified current tariff |
| Drinking-water comparison | 3 | L/person/day | Illustration, not a complete water-needs assessment |
| Water carbon factor | 0.25 | kg CO₂/m³ | Requires dated source and boundary |
| Food-waste emissions factor | 2.5 | kg CO₂e/kg | Context-dependent approximation |
| Electricity grid factor | 0.45 | kg CO₂/kWh | Requires dated source and grid boundary |
| Energy tariff brackets | 2024–2025 source comment | EGP/kWh | **Not a claim about December 2026 tariffs** |

## Calculation boundaries
- Household calculations frequently assume a 30-day month; compare periods with consistent durations.
- The electricity tariff calculator uses a simplified slab model and may omit fees, taxes, meter charges and subsequent changes.
- AC inefficiency uses rule-of-thumb multipliers and a modeled share of consumption rather than appliance metering.
- Outputs derived from assumptions should be called **estimates** even where formulas are exact.
- Check for non-finite inputs and division by zero before using any computed output.

## Proof of Impact
`services/impactVerification.ts` computes daily-normalized baseline and follow-up values and annualized extrapolations. Its evidence score checks the presence of evidence references, period length, scope and action metadata. The status label `documented` **does not** mean independently audited, causally established, or certified.

## Standards for future updates
Every new coefficient should include a primary reference URL, publisher, issue date, accessed date, geography, measured quantity, conversion assumptions, range/uncertainty and code owner. Update regression tests and the changelog alongside a factor change.

## Required review before public quantitative claims
1. Verify source authority and timeliness.
2. Test units, boundaries, outliers and missing data.
3. Describe confounders and measurement uncertainty.
4. State whether a result is observed, modeled, forecasted or externally verified.
5. Provide a reproducible worked example, not just a headline number.

See [LIMITATIONS](LIMITATIONS.md) and [IMPACT_REPORT](IMPACT_REPORT.md).
