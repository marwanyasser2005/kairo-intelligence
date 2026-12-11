# Release readiness checklist

This is a preparatory checklist. No stable release is asserted by this file.

## Before tagging
- [ ] Confirm and publish a legally valid project license if the repository is intended to be open source; audit design assets and dependencies separately.
- [ ] Choose a meaningful semantic version; `package.json` currently has a pre-release placeholder (`0.0.0`).
- [ ] Run `npm ci`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run verify:seo`.
- [ ] Confirm CI workflow reports a successful run on the proposed commit.
- [ ] Review changes for credentials, private URLs, PII and oversized production artifacts.
- [ ] Recheck dated tariffs/emissions factors and list assumptions or known limitations.
- [ ] Update changelog, migration notes and environment variable guidance.
- [ ] Verify Arabic/English workflows and accessibility changes.
- [ ] Confirm rollback path and deployed configuration are appropriate.
- [ ] Have a maintainer review the proposed tag and release notes.

## Release notes template
**Summary:** What changed and why.

**Engineering:** Tests, architectural improvements and security changes.

**Environmental methodology:** Factor revisions, their dates/sources and uncertainty.

**Compatibility:** Breaking changes, migrations and configuration.

**Known limitations:** Clearly differentiate unresolved items from passed checks.

**Verification:** Link to the exact CI run and commit.

Do not call a release stable or production-verified before its actual checks pass.
