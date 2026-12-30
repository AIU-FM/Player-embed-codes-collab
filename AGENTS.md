# AGENTS.md — AI Agent Guide for `AIU-FM/Player-embed-codes-collab`

This repository is a structured, community-maintained reference catalog of embed codes, URL patterns, Content Security Policy (CSP) requirements, operational pitfalls, and legal/Terms of Service notes for AI music and audio platforms.

It is designed to be used by AI coding agents in **two directions**:

1. **Contribute embeds from an existing repository → `Player-embed-codes-collab`**
   - Read and follow **[`agent-guides/contribute-from-repo.md`](agent-guides/contribute-from-repo.md)**.
   - Use this when a user asks you to extract working embed implementations from another repository and add or update them here (e.g., to open a PR).
2. **Implement embeds from `Player-embed-codes-collab` → a target repository**
   - Read and follow **[`agent-guides/implement-embeds.md`](agent-guides/implement-embeds.md)**.
   - Use this when a user asks you to integrate embeds for one or more platforms into their own codebase using this repository as reference.

---

## Core Repository Layout

- `platforms/index.json` — Compact, auto-generated catalog summary of every platform and method (fastest entry point when looking up platforms).
- `platforms/<slug>/platform.json` — Machine-readable canonical specification for one platform (validated against `schemas/platform.schema.json`).
- `platforms/<slug>/README.md` — Human- and agent-readable guide covering embed snippets, URL edge cases, gotchas, and legal/ToS notes.
- `platforms/_template/` — Gold-standard starter template. Copy it when adding a brand-new platform; **never edit `_template/`** as part of a platform contribution.
- `preview/` — Zero-build static live-preview testbench (auto-populated from `platforms/`). **Platform PRs must never touch `preview/`.**
- `scripts/validate.mjs` — Zero-dependency Node.js 22+ validator (`npm run validate`).
- `scripts/build.mjs` — Zero-dependency builder for local preview and catalog sync (`npm run build:preview`, `npm run build:catalog`).

---

## Non-Negotiable Rules (Anti-Sprawl, Safety & Quality)

Every agent contributing to this repository **must** follow these rules:

1. **One canonical directory per platform (`platforms/<slug>/`)**
   - Lowercase kebab-case slug matching the directory name (e.g., `platforms/suno/`, `platforms/soundcloud/`).
   - **Always search `platforms/` by both slug AND domain before creating a new folder.**
   - Never create competing folders for the same platform (e.g., `suno-react/`, `suno-v2/`, `suno-unofficial/`).
   - If the platform already exists, **merge** new URL patterns, test cases, CSP domains, gotchas, or legal notes into the existing method. Only append an additional entry to `methods[]` when the mechanism or `official`/`unofficial` classification is genuinely distinct.

2. **Explicit `official` vs. `unofficial` distinction (both allowed, never conflated)**
   - Mark every method honestly as `"official"` or `"unofficial"`.
   - Always list `official` methods **before** `unofficial` methods in `methods[]`.
   - Every `unofficial` method **must** include:
     - `legal.risk` set to `"medium"` or `"high"` (never `"low"`),
     - a clear, substantive `legal.summary` (>= 20 chars) explaining ToS, hotlinking, scraping, or copyright risks,
     - at least one concrete item in `gotchas`.

3. **Framework-agnostic normalization (no raw app-code dumps)**
   - When extracting from a React, Next.js, Vue, Svelte, Python, PHP, or mobile repo, **strip** framework wrappers, Tailwind/CSS classes, app state, and routing logic.
   - Store only portable JS-compatible URL regexes (with named capture groups, no `g`/`y` flags), clean vanilla HTML/embed templates, explicit `csp` directives, and platform-level notes.
   - Genuine framework-specific pitfalls (e.g., Next.js SSR hydration or CSP header config) belong in `README.md` under `## Pitfalls & Gotchas`, not as framework components.

4. **No secrets, tokens, or private user data**
   - Never copy API keys, cookies, session tokens, private proxies, or private/unlisted track URLs from a source repo.
   - All `examples.valid[]` URLs must be public, shareable examples confirmed with the human contributor.

5. **Keep PRs conflict-free (do not hand-edit generated catalog files)**
   - In platform PRs, **only modify `platforms/<slug>/platform.json` and `platforms/<slug>/README.md`**.
   - Do **not** edit `platforms/index.json` or the auto-generated platform table in `README.md` — GitHub Actions (`publish.yml`) regenerates those automatically after merge to `main`.

6. **Always validate before finishing**
   - Run `npm run validate` (i.e. `node scripts/validate.mjs`) and fix every reported error.
   - Optionally run `npm run build:preview` and serve `preview/` locally to visually test live embeds (remember `preview/registry.json` is gitignored).

---

## Quick Verification Commands

```bash
# Validate all platform definitions, regex tests, legal rules, and README sections
node scripts/validate.mjs

# Run repository script unit tests
node --test scripts/test/*.test.mjs

# Build local preview/registry.json without modifying tracked catalog files
node scripts/build.mjs --preview-only
```
