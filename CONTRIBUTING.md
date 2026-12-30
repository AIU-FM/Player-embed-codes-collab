# Contributing to `AIU-FM/Player-embed-codes-collab`

Thank you for helping the AI music developer community stop reinventing player embeds! Contributions from both humans and AI coding agents are welcome.

If you are using an AI coding agent to extract embeds from an existing project, point it at [`AGENTS.md`](AGENTS.md) and [`agent-guides/contribute-from-repo.md`](agent-guides/contribute-from-repo.md).

---

## Core Rules (Preventing Sprawl)

1. **One canonical folder per platform (`platforms/<slug>/`)**
   - Always check `platforms/` (and `platforms/index.json`) by both slug and domain before adding a new folder.
   - CI rejects duplicate domains across platform folders.
   - If the platform already exists, merge improvements (new URL patterns, CSP domains, gotchas, fresher `lastVerified` date) into the existing method. Only add a second entry in `methods[]` if it represents a genuinely different embed mechanism or official/unofficial approach.

2. **Explicit `official` vs. `unofficial` classification**
   - Both official and unofficial methods are allowed.
   - List `official` methods before `unofficial` methods in `methods[]`.
   - `unofficial` methods must set `legal.risk` to `"medium"` or `"high"`, provide a clear `legal.summary` (>= 20 characters) explaining ToS/copyright/hotlinking risks, and include at least one operational pitfall in `gotchas`.

3. **Framework-agnostic, secret-free examples**
   - Do not submit React, Next.js, Vue, Svelte, Python, or PHP components as primary platform files — distill portable regexes, vanilla HTML templates, and CSP directives.
   - Never include API keys, cookies, auth tokens, or private/unlisted track URLs.
   - All `examples.valid[]` URLs (especially those with `livePreview: true`) must be public, shareable tracks.

4. **Keep PRs scoped to `platforms/<slug>/`**
   - Do **not** edit `platforms/index.json`, `README.md`'s auto-generated table, `platforms/_template/`, or `preview/` in a platform PR.
   - GitHub Actions automatically updates `platforms/index.json`, `README.md`, and the GitHub Pages live preview after your PR is merged to `main`.

---

## Step-by-Step: Adding a New Platform

1. Copy `platforms/_template/` to `platforms/<slug>/` (lowercase kebab-case).
2. Fill in `platforms/<slug>/platform.json` matching `schemas/platform.schema.json`.
3. Fill in all 6 required sections of `platforms/<slug>/README.md`.
4. Run validation locally:
   ```bash
   node scripts/validate.mjs
   ```
5. Optionally test live rendering locally:
   ```bash
   node scripts/build.mjs --preview-only
   python3 -m http.server -d preview 8080
   ```
6. Open a Pull Request containing only `platforms/<slug>/platform.json` and `platforms/<slug>/README.md`.

---

## Maintainer Setup Notes (GitHub Pages & Branch Protection)

- **GitHub Pages:** In repository **Settings → Pages**, set **Source** to **GitHub Actions**. `.github/workflows/publish.yml` builds `preview/registry.json` and deploys `preview/` on every push to `main`.
- **Branch Protection & `sync-catalog`:** `publish.yml` runs `deploy-pages` and `sync-catalog` as independent jobs so GitHub Pages always deploys even if `main` has strict branch protection rulesets. If direct pushes from `GITHUB_TOKEN` are blocked by branch protection, `sync-catalog` logs a warning without failing the workflow; maintainers can either allow the GitHub Actions bot to bypass the ruleset for `platforms/index.json` + `README.md` or switch `sync-catalog` to open an automated PR (e.g., via `peter-evans/create-pull-request`).
