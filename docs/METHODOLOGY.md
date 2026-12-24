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
| Electricity grid factor | 0.45 | kg CO₂e/kWh | Planning assumption. Published 2025 values: about 0.44 ([Low Carbon Power](https://lowcarbonpower.org/region/Egypt)) to 0.56 lifecycle ([Ember via Our World in Data](https://ourworldindata.org/grapher/carbon-intensity-electricity)). State the boundary when quoting |
| Residential electricity slabs | 0.68 / 0.87 / 1.06 / 1.74 / 2.18 / 2.35 / 2.89 | EGP/kWh | From the August 2026 bill, as reported by the press; **not yet checked against the EgyptERA schedule** |
| Commercial electricity price | 2.0 (editable) | EGP/kWh | Assumption used only when a bill total or reading is missing |

## Calculation boundaries
- Household calculations frequently assume a 30-day month; compare periods with consistent durations.
- Residential slab rates come from press reports of the August 2026 increase ([El Balad](https://www.elbalad.news/7213027), [Dostor](https://www.dostor.org/5754685)), accessed 2026-12-24. Sources disagree on slab 3 (1.00 or 1.06).
- Slabs 3, 6 and 7 are listed as starting from zero, so the calculator reprices the whole month at 101, 651 and 1001 kWh. Some articles instead add every slab cumulatively; confirm against a real bill before relying on it.
- Fees, stamps and taxes are excluded. Inverting a bill total therefore tends to overstate consumption, and a total that falls between two slabs is flagged for review.
- AC inefficiency uses rule-of-thumb multipliers and a modeled share of consumption rather than appliance metering.
- Outputs derived from assumptions should be called **estimates** even where formulas are exact.
- Check for non-finite inputs and division by zero before using any computed output.

## Proof of Impact
`services/impactVerification.ts` compares daily averages before and after an action. The evidence score measures how complete the record is, **not** the probability that the saving is real.

- **Blocking issues** keep a result `indicative`: a source that cannot point to a document, one source used for both periods, different scope, missing dates, periods in the wrong order around the action, or periods whose midpoints are more than 31 calendar days apart (except food).
- Periods under 28 days, or incomplete action details, limit a result to `supported`.
- An annual saving is reported only when both periods cover at least 330 days.
- Financial savings are net of metrics that got worse, and a direct cost reading replaces priced savings instead of being added to them.

Sources are free text typed by the user, so `documented` **does not** mean independently audited, causally established, or certified. Consumption is **not** weather-adjusted; the season check only blocks unfair comparisons. A regression on monthly bills and cooling degree days (IPMVP Option C) is the planned next step.

## Standards for future updates
Every new coefficient should include a primary reference URL, publisher, issue date, accessed date, geography, measured quantity, conversion assumptions, range/uncertainty and code owner. Update regression tests and the changelog alongside a factor change.

## Required review before public quantitative claims
1. Verify source authority and timeliness.
2. Test units, boundaries, outliers and missing data.
3. Describe confounders and measurement uncertainty.
4. State whether a result is observed, modeled, forecasted or externally verified.
5. Provide a reproducible worked example, not just a headline number.

See [LIMITATIONS](LIMITATIONS.md) and [IMPACT_REPORT](IMPACT_REPORT.md).
