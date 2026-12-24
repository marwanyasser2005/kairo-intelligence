# Changelog

Document meaningful changes here as they are actually merged and released. This file is not a claim that a stable version has shipped.

## Unreleased

- Adopt Apache-2.0 for project-owned source code, subject to third-party terms.
- Remove invented company figures, a placeholder emissions chart and two dead buttons from `/csr`; the page is now a claim review with estimates from the user's own saved reports.
- Update residential electricity slabs to the August 2026 bill, price slabs 2, 4 and 5 on the excess only, and flag bill totals that match no consumption.
- Stop pricing commercial meter readings with household slabs.
- Harden Proof of Impact: placeholder sources, mismatched seasons and wrong period order can no longer reach "documented"; savings are net and annual figures need full-year data. Records saved without period dates now show as indicative until dates are added.
- Correct annual food emissions being counted as monthly in saved-session totals.
- Tell users about anonymous analysis records on every page that creates them.
- Update vulnerable dependencies within their existing version ranges.
- Fix division by zero in energy waste cost and add a regression test.

### Documentation and community readiness
- Added roadmap, architecture, methodology, limitations, AI evaluation protocol, impact evidence ledger and release checklist.
- Added contributor-facing issue templates, support guidance, community conduct policy and citation metadata.

Future entries should link to merged pull requests and include migration notes for breaking changes.
