# Open-source readiness audit — 2026-12-11

## Baseline
The public repository currently includes `README.md`, `CONTRIBUTING.md`, `SECURITY.md`, a GitHub Actions CI workflow and 21 test files. Its npm package is marked `private: true` and version `0.0.0`. These are observations, **not** evidence of CI passing or of public adoption.

## Critical unresolved issue: license
There was no top-level `LICENSE` file in the inspected tree, and the README says "All rights reserved." **The repository should not be described as legally open source until licensing is decided and all included source/assets/data can be licensed.**

The maintainer should assess rights in generated assets, third-party components, datasets and contributor material; then choose a license and consistently update copyright notices and contribution terms. The project can still accept proposed issues and patches under current rights, but public visibility does not imply re-use permission.

## Existing controls to preserve
- GitHub Actions `.github/workflows/ci.yml` currently runs lint, tests, build and SEO verification for main and pull requests.
- `tests/` contains coverage for calculators, routing, gateway, impact verification and security.
- `SECURITY.md` provides a private vulnerability reporting route.

## Improvements staged for review
See the linked roadmap and reference documentation. Evaluate all new checks through CI before merging. Do not publish unverifiable impact claims or change production credentials as part of documentation-only work.
