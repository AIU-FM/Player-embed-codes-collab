# `Player-embed-codes-collab` — Design Specification

**Date:** 2026-12-30
**Status:** Ready for approval
**Repository:** `https://github.com/AIU-FM/Player-embed-codes-collab`
**GitHub Pages URL:** `https://aiu-fm.github.io/Player-embed-codes-collab/`
**Language of repository:** English

## 1. Intent & Why

Developers in the AI music community repeatedly build and debug embed integrations for the same music platforms (e.g., Suno, Udio, Riffusion, SoundCloud, Bandcamp, Spotify, etc.). Embed URL formats, iframe parameters, CSP requirements, responsive sizing quirks, and Terms of Service / legal boundaries are frequently undocumented or change without notice.

`AIU-FM/Player-embed-codes-collab` is a public, community-maintained reference repository designed **agent-first in both directions**:

1. **Contribute flow (Extract → PR):** A developer who already built working embeds in their own project points their AI coding agent at both their source repo and this repo, asking the agent to extract the working embed logic, normalize it into a clean framework-agnostic entry, document pitfalls and legal/ToS hurdles, and prepare a PR.
2. **Consume flow (Reference → Implement):** Another developer points their AI coding agent at this repo and asks it to implement embeds for selected platforms inside their own repo, adapted cleanly to whatever stack they use.

In addition, a lightweight static live-preview page (deployed via GitHub Pages) renders working embed examples directly from the structured registry so maintainers and community members can immediately see which embeds work and which have broken.

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
- **One canonical location per platform** (`platforms/<slug>/`) with strict validation rules so competing implementations for the same platform do not sprawl.
- **Explicit `official` vs. `unofficial` classification** — both are allowed, with mandatory badges, risk levels, and legal/ToS explanations.
- **Framework-agnostic core definitions** — URL regexes, embed templates/oEmbed specs, CSP domains, and vanilla HTML/JS reference snippets usable across any language or framework.
- **Rich operational knowledge** — gotchas, edge cases (short links, unlisted tracks, Safari/mobile quirks, sizing), and legal/ToS hurdles stored alongside working examples.
- **Conflict-free community PRs** — PRs only modify `platforms/<slug>/`; shared index/catalog files and the preview bundle are regenerated automatically on merge to `main`.
- **Visual verification** — a zero-build static preview page rendering live embed examples from the registry.
- **Clear agent runbooks** — copy-pasteable prompts and strict step-by-step guides (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `agent-guides/`) for both contributing and consuming.

### Non-Goals
- **Not a runtime npm/PyPI library** — this is a reference repository, not a runtime dependency.
- **Not a framework component library** — no React, Vue, Next.js, or Svelte components as primary platform artifacts (brief framework-specific gotchas may be noted in documentation).
- **Not legal advice** — the repo documents observed ToS clauses and risks with a clear disclaimer; implementers remain responsible for legal compliance.
- **Not an automated uptime scraper** — embeds are verified by contributors/maintainers via the preview page and `lastVerified` timestamps, not by background scraping bots.

### Anti-Goals (Failure Modes to Prevent)
- **Platform sprawl:** Multiple folders or duplicate competing entries for the same platform (e.g. `suno-react/`, `suno-v2/`, `suno-custom/`).
- **Raw app-code dumps:** Agents pasting proprietary app code, Tailwind/framework wrappers, state management, or secrets directly from a contributor's repo.
- **Unmarked legal/ToS risks:** Publishing unofficial scraping, proxying, or CDN hotlinking methods without clear `unofficial` labeling and explicit ToS/risk notes.
- **High contribution friction:** Requiring complex build toolchains, TypeScript compilation, or manual edits to shared index files just to add a platform.
- **Silent staleness:** Broken embeds sitting in the repo with no `lastVerified` date or visual way to spot failures.

## 3. Constraints & Decisions

- **Repository identity:** `https://github.com/AIU-FM/Player-embed-codes-collab`, with GitHub Pages served at `https://aiu-fm.github.io/Player-embed-codes-collab/`.
- **Starter content:** `platforms/` starts empty (containing only `platforms/_template/` as a gold-standard reference and an empty `platforms/index.json`). Real platform entries will be extracted from community repos in a follow-up pass using this repo's own contribution workflow.
- **Repository language:** English (international AI music community). *(Assistant proposal, accepted.)*
- **License:** **CC0-1.0 (Creative Commons Zero v1.0 Universal)** — maximally open public-domain dedication with zero attribution friction for developers and AI agents copying/adapting embed snippets, while retaining explicit warranty and liability disclaimers. `README.md` clearly clarifies that CC0-1.0 covers this repository's documentation and code snippets only, not third-party platforms' Terms of Service or embedded audio copyrights. *(Assistant call matching user's request for the most open license; easily swappable to `0BSD` or `MIT` if preferred.)*
- **Zero-dependency tooling:** Validation and build scripts run on Node.js 22+ LTS using only Node built-in modules (`node:fs`, `node:path`, `node:test`, etc.) — no `npm install` needed in CI or agent sandboxes.
- **Static preview:** Pure HTML/CSS/vanilla JS in `preview/` with no frontend build step. Works both on GitHub Pages and locally via any static file server.
- **GitHub remote setup:** `gh` CLI is not installed in this environment. Implementation initializes the local Git repository, configures `origin` to `https://github.com/AIU-FM/Player-embed-codes-collab.git` (or checks if remote already exists), and prepares all `.github/` workflows/templates; pushing `main` and setting GitHub Pages source to **GitHub Actions** is completed once authenticated.

## 4. Approaches Considered

1. **Approach 1: Pure Declarative Registry + Agent Playbooks + CI Validation**
   - Canonical `platforms/<slug>/` (`platform.json` + `README.md`), `AGENTS.md` playbooks, and zero-dep CI validator.
   - *Trade-off:* Lowest possible maintenance, but provides no visual way to see if live iframes actually still render.
2. **Approach 2 (Selected): Registry + Agent Playbooks + CI Validation + Static Live-Preview Testbench (GitHub Pages)**
   - Identical canonical `platforms/<slug>/` structure and low PR friction as Approach 1, plus a small vanilla HTML/JS live-preview page (`preview/`) fed by an auto-generated `registry.json` and deployed via GitHub Pages.
   - *Trade-off:* Adds a small static preview app and build script, and server-side/oEmbed/proxy methods cannot render client-side (they display code + status instead). Chosen because it delivers immediately viewable working examples without complicating contributions.
3. **Approach 3: Executable TypeScript Library + Platform Plugins**
   - Each platform is a typed TS module implementing a plugin interface with unit tests.
   - *Trade-off:* Higher contribution barrier for agents extracting from non-JS/TS repos and introduces JS/TS bias and toolchain overhead. Rejected.

## 5. Repository Structure

```text
Player-embed-codes-collab/
├── AGENTS.md                        # Master agent instructions (canonical entrypoint)
├── CLAUDE.md                        # Short pointer directing Claude agents to AGENTS.md
├── GEMINI.md                        # Short pointer directing Gemini agents to AGENTS.md
├── README.md                        # Overview, copy-paste prompts for both agent flows, live preview link, auto-generated platform table, legal disclaimer
├── CONTRIBUTING.md                  # Contribution rules, official/unofficial policy, anti-sprawl rules
├── LICENSE                          # CC0-1.0 Universal
├── agent-guides/
│   ├── contribute-from-repo.md      # Runbook: extract embeds from any repo -> normalize -> merge/add -> validate
│   └── implement-embeds.md          # Runbook: consume registry -> adapt & implement in target repo
├── schemas/
│   └── platform.schema.json         # JSON Schema (Draft 2020-12) describing platform.json
├── platforms/
│   ├── _template/                   # Complete starter template (excluded from published catalog)
│   │   ├── platform.json
│   │   └── README.md
│   ├── index.json                   # Auto-generated compact summary index (starts empty; updated on main)
│   └── <platform-slug>/             # Added by contributors: one canonical directory per platform
├── preview/
│   ├── index.html                   # Static live-preview testbench
│   ├── app.js                       # Loads ./registry.json, filtering, safe DOM live embed rendering, copy snippets
│   ├── styles.css                   # Clean responsive light/dark styling
│   └── .gitignore                   # Ignores generated preview/registry.json (built locally or in CI)
├── scripts/
│   ├── validate.mjs                 # Zero-dep validator run in CI and locally by agents
│   ├── build.mjs                    # Generates preview/registry.json, platforms/index.json, and updates README.md platform table
│   └── test/
│       └── scripts.test.mjs         # Node built-in tests (`node --test`) verifying validator & builder behavior
└── .github/
    ├── PULL_REQUEST_TEMPLATE.md
    ├── ISSUE_TEMPLATE/
    │   ├── broken-embed.md
    │   └── platform-request.md
    └── workflows/
        ├── validate.yml             # Runs on PRs and pushes: `node scripts/validate.mjs`, `node --test`, and build dry check
        └── publish.yml              # Runs on push to main: deploys preview/ to GitHub Pages + separate resilient catalog sync job
```

*(Note: `docs/superpowers/specs/` stays completely separate from `preview/`, so GitHub Pages only publishes `preview/`.)*

## 6. Canonical Platform Data Model

Every platform lives in `platforms/<slug>/` with exactly two required files: `platform.json` and `README.md`.

### 6.1 `platform.json` Schema
- `slug` *(string, required)*: Lowercase kebab-case (`^[a-z0-9]+(?:-[a-z0-9]+)*$`), must match directory name.
- `name` *(string, required)*: Human-readable platform name (e.g., `"Suno"`).
- `homepage` *(string, URI, required)*: Platform homepage URL.
- `category` *(enum, required)*: `"ai-music" | "streaming" | "audio-hosting" | "distribution" | "other"`.
- `domains` *(string[], required, min 1)*: Lowercase hostnames owned by the platform (e.g., `["suno.com", "suno.ai"]`). Must be globally unique across all platforms in `platforms/` to prevent duplicates.
- `docsUrl` *(string, URI, optional)*: Official developer/embed docs URL.
- `tosUrl` *(string, URI, optional)*: Official Terms of Service URL.
- `methods` *(object[], required, min 1)*: Ordered list of embed methods for this platform (official methods first). Each method contains:
  - `id` *(string, required)*: Kebab-case identifier unique within the platform (e.g., `"official-iframe-track"`, `"unofficial-direct-audio"`).
  - `label` *(string, required)*: Short display label.
  - `support` *(enum, required)*: `"official" | "unofficial"`.
  - `status` *(enum, required)*: `"working" | "degraded" | "broken" | "experimental"`.
  - `lastVerified` *(string, `YYYY-MM-DD`, required)*: Date this method was last verified working (or confirmed broken).
  - `entityTypes` *(enum[], required, min 1)*: Subset of `"track" | "playlist" | "album" | "profile" | "other"`.
  - `mechanism` *(enum, required)*: `"iframe" | "oembed" | "audio-element" | "script-widget" | "api-proxy"`.
  - `renderableInPreview` *(boolean, required)*: Whether `preview/index.html` offers live browser rendering for this method. *(Assistant call: strictly allowed **only** when `mechanism` is `"iframe"` or `"audio-element"`, `status !== "broken"`, and `embed.srcTemplate` uses `https://`. `oembed`, `script-widget`, and `api-proxy` must always set `renderableInPreview: false` to keep the preview zero-dependency and free of arbitrary remote script/HTML injection.)*
  - `urlPatterns` *(object[], required, min 1)*:
    - `regex` *(string, required)*: JavaScript-compatible regex pattern with named capture groups (e.g., `(?<id>[a-zA-Z0-9-]+)`).
    - `flags` *(string, optional)*: Regex flags (default `""`, e.g., `"i"`).
    - `notes` *(string, optional)*: Clarifies which URL variant this matches (e.g., short share links vs. canonical URLs).
  - `embed` *(object, required)*:
    - `srcTemplate` *(string, optional; required when `mechanism === "iframe"` or `renderableInPreview === true`)*: HTTPS template interpolating named capture groups (e.g., `"https://suno.com/embed/{id}"`).
    - `htmlTemplate` *(string, required)*: Clean, framework-agnostic HTML reference snippet using `{param}` placeholders (e.g., `<iframe>` with `title`, `loading="lazy"`, explicit `allow` attributes, no framework syntax).
    - `defaultWidth` *(string, optional)*: e.g., `"100%"` or `"400"`.
    - `defaultHeight` *(string, optional)*: e.g., `"152"` or `"240"`.
    - `iframeAllow` *(string[], optional; assistant call)*: Allowlisted iframe `allow` feature tokens needed by this embed (subset of `["autoplay", "clipboard-write", "encrypted-media", "fullscreen", "picture-in-picture", "web-share"]`). When omitted on an iframe method, `preview/app.js` applies a safe music-player default (`autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture`).
    - `referrerPolicy` *(enum, optional; assistant call)*: Standard HTML `referrerPolicy` value (e.g., `"strict-origin-when-cross-origin"`, `"no-referrer"`, `"origin"`). Defaults to `"strict-origin-when-cross-origin"` in `preview/app.js`.
    - `oembedEndpoint` *(string, URI, optional; required when `mechanism === "oembed"`)*: oEmbed discovery/API endpoint.
    - `requiresServer` *(boolean, required)*: `true` if implementation requires backend fetching/proxying (e.g., due to CORS, redirects, or auth).
  - `csp` *(object, optional)*: Directive arrays (`frameSrc`, `mediaSrc`, `scriptSrc`, `connectSrc`, `imgSrc`) listing required domains so implementers can update Content Security Policy headers without trial-and-error.
  - `examples` *(object, required)*:
    - `valid` *(object[], required, min 1)*: Each item has `url`, `expectedParams` (object mapping capture group names to expected strings), optional `expectedEmbedSrc`, optional `label`, and optional `livePreview` (boolean; at least one `true` required when `renderableInPreview === true`).
    - `invalid` *(object[], required, min 1)*: Each item has `url` and `reason` (verified by CI to NOT match any `urlPatterns` of this method).
  - `legal` *(object, required)*:
    - `risk` *(enum, required)*: `"low" | "medium" | "high"`.
    - `summary` *(string, required)*: Plain-English summary of ToS/legal standing (mandatory non-empty for all methods; must explicitly explain ToS/copyright/hotlinking/scraping implications for `unofficial` methods).
    - `tosReference` *(string, optional)*: Relevant ToS section name or URL.
    - `requiresAttribution` *(boolean, optional)*: Whether the platform requires visible attribution.
  - `gotchas` *(string[], required)*: Concise bullet points of operational pitfalls (must contain at least 1 entry when `support === "unofficial"`).

### 6.2 `README.md` Required Structure (Per Platform)
`scripts/validate.mjs` enforces that every `platforms/<slug>/README.md` contains these exact level-2 sections with non-empty content:
1. `## Overview & Official Status`
2. `## Embed Methods`
3. `## URL Formats & Edge Cases`
4. `## Pitfalls & Gotchas`
5. `## Legal & Terms of Service Notes`
6. `## Verification & Changelog`

## 7. Anti-Sprawl & Validation Rules

`scripts/validate.mjs` enforces all structural guarantees automatically (locally and on every PR):
1. **Schema & structural validation:** Validates every `platforms/<slug>/platform.json` (plus `platforms/_template/platform.json` as a template health check, while excluding `_template` from the published catalog and global domain checks).
2. **Slug & folder match:** Directory name must equal `platform.json`'s `slug` (except `_template`, whose template slug is explicitly allowed as `"example-platform"`).
3. **Global domain uniqueness:** Fails if any domain in `domains[]` appears in more than one real platform folder.
4. **Method ID uniqueness & ordering:** Method `id` values must be unique within a platform; all `official` methods must appear before `unofficial` methods.
5. **Regex & example verification:**
   - Every `urlPatterns[].regex` must compile cleanly as a JS `RegExp`.
   - Every `examples.valid[]` URL must match at least one pattern in `urlPatterns`, extract the exact `expectedParams` via named capture groups, and (when `srcTemplate` + `expectedEmbedSrc` are present) render the exact `expectedEmbedSrc`.
   - Every `examples.invalid[]` URL must match **none** of the method's `urlPatterns`.
6. **Preview rendering safety:**
   - When `renderableInPreview: true`: `mechanism` must be `"iframe"` or `"audio-element"`, `status` cannot be `"broken"`, `embed.srcTemplate` must start with `https://`, and at least one `examples.valid[]` item must have `livePreview: true`.
   - `embed.iframeAllow` tokens (if present) must belong to the safe allowlist; `embed.referrerPolicy` (if present) must be a valid standard referrer policy.
7. **Official/unofficial & legal enforcement:**
   - `unofficial` methods require `legal.risk` to be `"medium"` or `"high"` (cannot be `"low"`), a substantive `legal.summary` (>= 20 chars), and at least one entry in `gotchas`.
8. **README completeness:** Verifies `platforms/<slug>/README.md` exists and contains all 6 required `## ` headings with non-empty content under each.
9. **Template hygiene check:** Fails if `htmlTemplate` contains raw `<script>` tags when `mechanism === "iframe"`, or if `srcTemplate` uses non-HTTPS schemes (`http://`, `javascript:`).

## 8. Two-Way Agent Playbooks

### 8.1 Root Entrypoint (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`)
- `AGENTS.md` explains the repository's purpose, strict anti-sprawl rules, official/unofficial distinction, and directs agents to the appropriate guide in `agent-guides/`.
- `CLAUDE.md` and `GEMINI.md` are minimal pointer files directing those tools to follow `AGENTS.md` (single source of truth, zero drift).
- Root `README.md` includes two ready-to-copy prompt templates referencing `https://github.com/AIU-FM/Player-embed-codes-collab`:
  - *"Contribute embeds from my repo"*
  - *"Implement embeds from `Player-embed-codes-collab` into my repo"*

### 8.2 Contribute Playbook (`agent-guides/contribute-from-repo.md`)
Instructs an agent extracting embeds from an external codebase to:
1. Locate all music embed code, URL matchers, oEmbed fetchers, CSP headers, and comments/TODOs about platform bugs in the source repo.
2. Inspect `platforms/` by both slug and domain **before** creating any new directory.
3. **Merge vs. Create:**
   - If the platform already exists: merge new URL patterns, edge cases, gotchas, or legal findings into the existing method; only append a new method if the mechanism or `official`/`unofficial` status is genuinely distinct. Never create a second folder for the same platform.
   - If new: copy `platforms/_template/` to `platforms/<slug>/`.
4. **Normalize & Strip:**
   - Strip all framework wrappers (React/Next.js/Vue/Svelte/Python/PHP), CSS frameworks (Tailwind), state management, and app-specific routing.
   - Never copy API keys, cookies, auth headers, or private/unlisted user track URLs.
   - Distill portable regexes with named capture groups, vanilla HTML embed templates, and explicit `csp` domain lists.
5. **Classify & Warn:** Explicitly set `support` (`official` vs. `unofficial`), `legal.risk`, `legal.summary`, and document all gotchas/ToS hurdles found in code comments or known to the contributor.
6. **Confirm uncertainties with the human:** Before finalizing, ask the user to confirm public example URLs, whether the embed was verified live today, and any unwritten legal/operational caveats.
7. **Verify:** Run `node scripts/validate.mjs` (and optionally `node scripts/build.mjs` for local preview) and fix all errors before opening the PR. Explicitly instruct the agent **not** to hand-edit generated catalog files (`platforms/index.json`, README catalog table) in PRs so concurrent PRs stay conflict-free.

### 8.3 Implement Playbook (`agent-guides/implement-embeds.md`)
Instructs an agent implementing embeds in a user's target repo to:
1. Read `platforms/index.json` (or list `platforms/`) to find the requested platforms, then read each target platform's `platform.json` and `README.md`.
2. Default to `official` + `working` methods. If only `unofficial`, `degraded`, or `experimental` methods exist, stop and clearly present `legal.risk`, `legal.summary`, and `gotchas` to the user before writing code.
3. Inspect the target repo's framework, security/sanitization conventions, and CSP configuration, then adapt the canonical regexes and embed template idiomatically (never blindly paste raw `innerHTML` if the target stack expects declarative JSX/components).
4. Add unit tests in the target repo covering the platform's `examples.valid` and `examples.invalid` URLs.
5. Update or report required CSP directives (`frame-src`, `media-src`, etc.) and summarize key platform gotchas for the user.

## 9. Static Live-Preview Testbench (`preview/`)

- Reads `./registry.json` generated by `scripts/build.mjs` (which bundles all non-template `platforms/<slug>/platform.json` files along with canonical GitHub URLs derived from the repo metadata `AIU-FM/Player-embed-codes-collab`).
- **UI & Behavior:**
  - Header with project description, link to `https://github.com/AIU-FM/Player-embed-codes-collab`, link to contribution guide, and a clear legal disclaimer banner.
  - Filter controls: text search (name, slug, domain), support filter (`All`, `Official`, `Unofficial`), status filter (`All`, `Working`, `Degraded`, `Broken`, `Experimental`).
  - Per-platform card listing all its methods:
    - Prominent badges for `Official` vs. `Unofficial`, `status`, `mechanism`, `entityTypes`, and `lastVerified`.
    - For `unofficial` methods: visible warning box showing `legal.risk` and `legal.summary`.
    - **Live Embed Area:**
      - For `renderableInPreview: true` methods: renders a clean preview box with an explicit **"Load Live Embed"** button (plus a page-level "Load All" toggle) so visitors aren't hit by third-party trackers on initial load; includes a direct link to the example URL and a **"Report Broken Embed"** link pre-filling `https://github.com/AIU-FM/Player-embed-codes-collab/issues/new?template=broken-embed.md`.
        - When `mechanism === "iframe"`: creates an `<iframe>` via `document.createElement("iframe")` using the validated `https://` URL rendered from `srcTemplate` + `expectedParams`, applying `defaultWidth`/`defaultHeight`, `iframeAllow` (or safe music default), `referrerPolicy`, and `loading="lazy"`.
        - When `mechanism === "audio-element"`: creates an `<audio controls preload="none">` element via DOM APIs with the validated `https://` `src`.
      - For `renderableInPreview: false` methods: displays an informative placeholder explaining why client-side live preview is unavailable (e.g., server-side oEmbed/API proxy, script widget, or currently broken).
    - Expandable/copyable canonical HTML snippet, URL regexes, CSP domains, gotchas list, and link to `https://github.com/AIU-FM/Player-embed-codes-collab/blob/main/platforms/<slug>/README.md`.
  - Clean empty state when `platforms/` has no entries yet, guiding visitors to contribute the first platform via AI agent (`agent-guides/contribute-from-repo.md`).
- **Security of the Preview Page:**
  - Never uses `innerHTML` with registry data; all text uses `textContent`, and media elements are created via `document.createElement` after verifying `https://` URLs.

## 10. Automation & CI/CD (`.github/workflows/`)

- **`validate.yml`** (triggers on `pull_request` and `push` to `main`):
  - Runs `node scripts/validate.mjs`.
  - Runs `node --test scripts/test/*.test.mjs`.
  - Runs `node scripts/build.mjs --preview-only` to verify `preview/registry.json` builds cleanly without modifying tracked catalog files on PRs.
- **`publish.yml`** (triggers on `push` to `main` and `workflow_dispatch`):
  - **Job 1 — `deploy-pages` (always runs, never requires write push to `main`):**
    - Runs `node scripts/validate.mjs` and `node scripts/build.mjs --preview-only`.
    - Uploads `preview/` (including generated `preview/registry.json`) with `actions/upload-pages-artifact` and deploys to GitHub Pages via `actions/deploy-pages`.
  - **Job 2 — `sync-catalog` (independent job; assistant call for branch-protection resilience):**
    - Runs `node scripts/build.mjs --catalog-only` to update `platforms/index.json` and the auto-generated platform table between HTML marker comments in `README.md`.
    - If files changed, commits and pushes back to `main` using `GITHUB_TOKEN` (with `[skip ci]` to avoid loops). Marked `continue-on-error: true` with a clear log warning if branch protection blocks direct pushes (and documented in `CONTRIBUTING.md` how to allowlist the bot or switch to an automated PR if strict rulesets are enabled later).

## 11. Left to the Builder

- Exact visual layout, typography, colors, and responsive breakpoints in `preview/styles.css`.
- Internal module organization of `scripts/validate.mjs` and `scripts/build.mjs` (zero-dependency Node 22+ ESM scripts with clear, actionable error messages for AI agents).
- Exact test cases in `scripts/test/scripts.test.mjs` covering valid platforms, empty `platforms/` directory, duplicate domains, broken regexes, mismatched valid/invalid test URLs, missing README sections, invalid `iframeAllow` tokens, and unofficial-without-legal-warning rejections.
- Exact GitHub Actions action versions and concurrency settings in `validate.yml` and `publish.yml`.
