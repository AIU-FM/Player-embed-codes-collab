## Platform Change Summary

- **Platform slug:** `platforms/<slug>/`
- **Action:** [ ] Add new platform / [ ] Update or merge into existing platform
- **Methods touched:** (list method IDs and `official` vs. `unofficial`)

## Checklist

- [ ] Checked `platforms/` by both slug and domain so no duplicate platform folder was created.
- [ ] Every method is honestly marked `official` or `unofficial` (with `official` listed first).
- [ ] Legal/ToS notes (`legal.risk`, `legal.summary`, and `## Legal & Terms of Service Notes` in `README.md`) are accurate and complete.
- [ ] Framework/app-specific code, secrets, cookies, and API keys have been stripped.
- [ ] All `examples.valid` URLs (especially `livePreview: true`) are real, **public**, shareable URLs.
- [ ] Verified locally with `node scripts/validate.mjs` (exits 0).
- [ ] Did **not** manually edit `platforms/index.json` or the auto-generated platform table in root `README.md`.

## Notes / Verification Context

*(Optional: browser tested, date verified, or links to official docs / ToS clauses.)*
