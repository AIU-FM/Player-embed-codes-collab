# `AIU-FM/Player-embed-codes-collab` Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the `AIU-FM/Player-embed-codes-collab` reference repository with canonical platform schemas, strict anti-sprawl CI validation, two-way AI agent playbooks (`AGENTS.md` + `agent-guides/`), and a zero-build static live-preview testbench deployable to GitHub Pages.

**Architecture:** Each music platform lives in exactly one canonical folder (`platforms/<slug>/`) with `platform.json` and `README.md`, starting with only `platforms/_template/` and an empty catalog. Zero-dependency Node.js 22+ ESM scripts validate schema/regex/legal/README rules (`scripts/validate.mjs`) and generate the compact agent index, README catalog table, and preview data bundle (`scripts/build.mjs`), while `preview/` renders safe DOM-constructed live embeds for browser-renderable methods and GitHub Actions automates PR checks and Pages publishing.

**Tech Stack:** Node.js 22+ LTS (ESM, zero npm dependencies, built-in `node:test`), JSON Schema Draft 2020-12, vanilla HTML/CSS/ESM JavaScript (`preview/`), GitHub Actions (`validate.yml`, `publish.yml`), CC0-1.0 license.

**Spec:** [docs/superpowers/specs/2026-12-30-music-embeds-design.md](../specs/2026-12-30-music-embeds-design.md)

## Global Constraints

- Repository identity: `https://github.com/AIU-FM/Player-embed-codes-collab`, GitHub Pages URL: `https://aiu-fm.github.io/Player-embed-codes-collab/`.
- Repository language: English for all docs, playbooks, schemas, templates, and preview UI copy.
- License: `CC0-1.0` (Creative Commons Zero v1.0 Universal), with explicit clarification in `README.md` that platform Terms of Service and embedded media copyrights are separate.
- Zero external npm dependencies: all scripts and tests run directly on Node.js 22+ built-in modules (`node:fs`, `node:path`, `node:test`, `node:assert/strict`, `node:url`, `node:os`).
- Starter content: `platforms/` starts empty except for `platforms/_template/` and an empty `platforms/index.json`.
- Preview security: `preview/app.js` never uses `innerHTML` with registry data (`textContent` and `document.createElement` only); `renderableInPreview: true` is strictly restricted to `iframe` and `audio-element` with validated `https://` URLs.
- Branch-protection resilience: `publish.yml` runs `deploy-pages` and `sync-catalog` as separate jobs so Pages always deploys even if `main` blocks direct bot pushes.

## Review Focus

1. Empty `platforms/` directory (containing only `_template/` and `index.json`) — `validate.mjs` and `build.mjs` must succeed cleanly and produce a valid empty `platforms/index.json`, `preview/registry.json`, and friendly empty-state table in `README.md` (pinned in Task 2 & Task 3).
2. Regexes using stateful flags (`g`/`y`) or invalid syntax — `validate.mjs` must reject unsupported/invalid regexes cleanly and never suffer `lastIndex` flakiness across multiple test URLs (pinned in Task 2).
3. Unresolved `{placeholder}` tokens or non-HTTPS / protocol-injected rendered embed URLs — both `validate.mjs` and `preview/helpers.mjs` must reject any rendered `src` that still contains `{...}` or fails strict `https:` URL parsing (pinned in Task 2 & Task 4).
4. `platforms/<slug>/README.md` containing the 6 required `## ` headings with empty or whitespace-only bodies — `validate.mjs` must fail with the exact missing/empty heading name (pinned in Task 2).
5. Stray dotfiles or `index.json` vs. incomplete platform directories in `platforms/` — `index.json` and dotfiles (e.g., `.DS_Store`) must be ignored, whereas a subdirectory missing `platform.json` or `README.md` must fail validation clearly (pinned in Task 2).

---

### Task 1: Repository Foundation, Schema & Starter Template

**Files:**
- Create: `.gitignore`
- Create: `LICENSE`
- Create: `package.json`
- Create: `schemas/platform.schema.json`
- Create: `platforms/_template/platform.json`
- Create: `platforms/_template/README.md`
- Create: `platforms/index.json`

**Interfaces:**
- Produces:
  - `schemas/platform.schema.json`: JSON Schema Draft 2020-12 defining `slug`, `name`, `homepage`, `category`, `domains`, `docsUrl`, `tosUrl`, and `methods[]` (`id`, `label`, `support`, `status`, `lastVerified`, `entityTypes`, `mechanism`, `renderableInPreview`, `urlPatterns[]`, `embed`, `csp`, `examples`, `legal`, `gotchas`).
  - `platforms/_template/platform.json` & `platforms/_template/README.md`: canonical template with slug `"example-platform"` containing one `official` iframe method and one `unofficial` audio-element method.
  - `platforms/index.json`: `{ schemaVersion: 1, repository: "AIU-FM/Player-embed-codes-collab", platforms: [] }`.
  - `package.json`: `"type": "module"`, scripts `"validate"`, `"build"`, `"build:preview"`, `"build:catalog"`, `"test"`.

- [ ] **Step 1: Initialize Git repository and remote**

Run:
```bash
git init -b main
git remote add origin https://github.com/AIU-FM/Player-embed-codes-collab.git
```
Expected: Initialized empty Git repository on branch `main` with `origin` pointing to `https://github.com/AIU-FM/Player-embed-codes-collab.git`.

- [ ] **Step 2: Create `.gitignore`, `LICENSE` (CC0-1.0), and `package.json`**

- `.gitignore`: ignore `node_modules/`, `.DS_Store`, `preview/registry.json`, `*.log`.
- `LICENSE`: full official Creative Commons CC0 1.0 Universal legal code text.
- `package.json`: name `"player-embed-codes-collab"`, `"private": true`, `"type": "module"`, `"license": "CC0-1.0"`, `"engines": { "node": ">=22.0.0" }`, zero dependencies, and scripts:
  - `"validate": "node scripts/validate.mjs"`
  - `"build": "node scripts/build.mjs"`
  - `"build:preview": "node scripts/build.mjs --preview-only"`
  - `"build:catalog": "node scripts/build.mjs --catalog-only"`
  - `"test": "node --test scripts/test/*.test.mjs"`

- [ ] **Step 3: Create `schemas/platform.schema.json`**

Write a complete JSON Schema Draft 2020-12 file matching Spec §6.1 verbatim:
- `slug` (`^[a-z0-9]+(?:-[a-z0-9]+)*$`), `name`, `homepage` (uri), `category` (`"ai-music" | "streaming" | "audio-hosting" | "distribution" | "other"`), `domains` (non-empty array of lowercase hostnames), optional `docsUrl`, optional `tosUrl`, `methods` (non-empty array).
- Each method enforces: `id` (kebab-case), `label`, `support` (`"official" | "unofficial"`), `status` (`"working" | "degraded" | "broken" | "experimental"`), `lastVerified` (`^\d{4}-\d{2}-\d{2}$`), `entityTypes` (`"track" | "playlist" | "album" | "profile" | "other"`), `mechanism` (`"iframe" | "oembed" | "audio-element" | "script-widget" | "api-proxy"`), `renderableInPreview` (boolean), `urlPatterns[]` (`regex`, optional `flags`, optional `notes`), `embed` (`srcTemplate`, `htmlTemplate`, `defaultWidth`, `defaultHeight`, `iframeAllow` enum `["autoplay", "clipboard-write", "encrypted-media", "fullscreen", "picture-in-picture", "web-share"]`, `referrerPolicy` standard enum, `oembedEndpoint`, `requiresServer`), optional `csp` (`frameSrc`, `mediaSrc`, `scriptSrc`, `connectSrc`, `imgSrc`), `examples` (`valid[]`, `invalid[]`), `legal` (`risk`: `"low" | "medium" | "high"`, `summary`, optional `tosReference`, optional `requiresAttribution`), `gotchas` (`string[]`).
- Include JSON Schema `allOf`/`if`/`then` rules for `mechanism === "iframe"`, `mechanism === "oembed"`, `renderableInPreview === true`, and `support === "unofficial"`.

- [ ] **Step 4: Create `platforms/_template/platform.json`, `platforms/_template/README.md`, and empty `platforms/index.json`**

- `platforms/_template/platform.json`: uses `"$schema": "../../schemas/platform.schema.json"`, `slug: "example-platform"`, `domains: ["example-music.test"]`, and two methods:
  1. `"official-iframe-track"` (`support: "official"`, `status: "working"`, `mechanism: "iframe"`, `renderableInPreview: true`, `livePreview: true` valid example, invalid example, `csp.frameSrc`, `legal.risk: "low"`).
  2. `"unofficial-direct-audio"` (`support: "unofficial"`, `status: "experimental"`, `mechanism: "audio-element"`, `renderableInPreview: false`, `requiresServer: true`, `legal.risk: "high"`, substantive `legal.summary`, non-empty `gotchas`).
- `platforms/_template/README.md`: includes all 6 required `## ` headings from Spec §6.2 with realistic placeholder instructions explaining what contributors/agents must fill in.
- `platforms/index.json`: `{ "schemaVersion": 1, "repository": "AIU-FM/Player-embed-codes-collab", "platforms": [] }`.

- [ ] **Step 5: Verify JSON files parse cleanly**

Run: `node -e 'for (const p of ["package.json", "schemas/platform.schema.json", "platforms/_template/platform.json", "platforms/index.json"]) JSON.parse(require("node:fs").readFileSync(p, "utf8")); console.log("All JSON valid");'`
Expected: `All JSON valid` with exit code 0.

- [ ] **Step 6: Commit**

```bash
git add .gitignore LICENSE package.json schemas/ platforms/ docs/superpowers/specs/ docs/superpowers/plans/
git commit -m "chore: initialize repository foundation, schema, and platform template"
```

---

### Task 2: Zero-Dependency Shared Helpers & Validator (`scripts/validate.mjs`)

**Files:**
- Create: `scripts/lib/constants.mjs`
- Create: `scripts/lib/template.mjs`
- Create: `scripts/validate.mjs`
- Test: `scripts/test/validate.test.mjs`

**Interfaces:**
- Consumes: `platforms/_template/` and `platforms/<slug>/` layout from Task 1.
- Produces:
  - `scripts/lib/constants.mjs`: exports `REPO_OWNER`, `REPO_NAME`, `REPO_FULL_NAME`, `REPO_URL`, `PAGES_URL`, `TEMPLATE_DIR_NAME`, `TEMPLATE_SLUG`, `REQUIRED_README_SECTIONS`, `CATEGORIES`, `SUPPORTS`, `STATUSES`, `ENTITY_TYPES`, `MECHANISMS`, `PREVIEW_SAFE_MECHANISMS`, `LEGAL_RISKS`, `ALLOWED_IFRAME_FEATURES`, `ALLOWED_REFERRER_POLICIES`, `DEFAULT_IFRAME_ALLOW`, `DEFAULT_REFERRER_POLICY`.
  - `scripts/lib/template.mjs`: exports `renderSrcTemplate(srcTemplate: string, params: Record<string, string>) -> { ok: true, url: string } | { ok: false, error: string }` and `renderHtmlTemplate(htmlTemplate: string, params: Record<string, string>) -> string`.
  - `scripts/validate.mjs`: exports `validateRepository(rootDir: string) -> { ok: boolean, errors: string[], platformCount: number, templateChecked: boolean }` and runs as CLI exiting `0` on success / `1` on errors.

- [ ] **Step 1: Write the failing validator test suite in `scripts/test/validate.test.mjs`**

Create tests using `node:test`, `node:assert/strict`, and temporary directories (`fs.mkdtempSync`) covering:
1. `passes on repository with empty platforms/ (only _template/ and index.json)` (Review Focus #1).
2. `passes on a valid real platform alongside _template/ and ignores dotfiles` (Review Focus #5).
3. `fails when a platform directory is missing platform.json or README.md` (Review Focus #5).
4. `fails when directory name does not match platform.json slug`.
5. `fails when two real platforms claim the same domain (case-insensitive)`.
6. `fails when official method appears after unofficial method or method IDs collide`.
7. `fails when regex has invalid syntax or unsupported stateful flags (g/y)` and `handles valid multi-example matching cleanly` (Review Focus #2).
8. `fails when a valid example URL does not match, extracts wrong params, or produces wrong expectedEmbedSrc`.
9. `fails when an invalid example URL falsely matches a urlPattern`.
10. `fails when renderSrcTemplate leaves unresolved {placeholder} or yields non-https URL` (Review Focus #3).
11. `fails when renderableInPreview is true for oembed/broken/missing livePreview example, or iframeAllow/referrerPolicy contains disallowed tokens`.
12. `fails when unofficial method has legal.risk === "low", short/empty legal.summary, or empty gotchas`.
13. `fails when README.md is missing a required heading or has an empty/whitespace-only section body` (Review Focus #4).
14. `fails when iframe htmlTemplate contains <script> tag or srcTemplate uses http:// or javascript:`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --test scripts/test/validate.test.mjs`
Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `../validate.mjs`.

- [ ] **Step 3: Implement `scripts/lib/constants.mjs` and `scripts/lib/template.mjs`**

- `scripts/lib/constants.mjs`: pin all exact constants and enum arrays from Spec §3, §6.1, §6.2.
- `scripts/lib/template.mjs`:
  - `renderSrcTemplate(srcTemplate, params)`: replaces each `{key}` placeholder with `params[key]` (failing if `key` is missing from `params` or if any `{...}` remains), rejects whitespace/control characters, and verifies via `new URL(rendered)` that `parsed.protocol === "https:"`. Returns `{ ok: true, url: rendered }` or `{ ok: false, error }`.
  - `renderHtmlTemplate(htmlTemplate, params)`: replaces `{key}` placeholders cleanly for preview copy-snippets.

- [ ] **Step 4: Implement `scripts/validate.mjs`**

Export `validateRepository(rootDir)` and wire CLI entrypoint (`if (import.meta.url === pathToFileURL(process.argv[1]).href)`):
- Discover entries in `path.join(rootDir, "platforms")`: ignore `index.json` and dotfiles (starting with `.`). Fail on unexpected non-directory files.
- Validate `_template` (requiring slug `"example-platform"`, excluding its domains from global domain map) and every real platform folder (requiring `slug === dirName` and globally unique lowercase domains).
- Validate every field, enum, date format (`YYYY-MM-DD` and valid calendar date), conditional requirement (`iframe` requires `srcTemplate`, `oembed` requires `oembedEndpoint`, `renderableInPreview` restricted to `iframe` / `audio-element` & `status !== "broken"` & `https://` `srcTemplate` & >= 1 `livePreview: true` valid example), `iframeAllow` allowlist, `referrerPolicy` allowlist, `unofficial` legal rules (`risk` in `["medium", "high"]`, `summary.trim().length >= 20`, `gotchas.length >= 1`), `official`-before-`unofficial` ordering, regex flags allowlist (only `i`, `u`, `v` — reject `g`, `y`, and invalid syntax), valid/invalid URL test matching, and README 6-section non-empty content check.
- Print clear, actionable `[platform-slug] ...` error messages so AI agents can fix failures on the first try.

- [ ] **Step 5: Run tests and repository validation**

Run: `node --test scripts/test/validate.test.mjs && node scripts/validate.mjs`
Expected: All unit tests PASS and `node scripts/validate.mjs` exits `0` reporting `0 platforms validated (template verified)`.

- [ ] **Step 6: Commit**

```bash
git add scripts/lib/ scripts/validate.mjs scripts/test/validate.test.mjs
git commit -m "feat: add zero-dependency platform validator and unit tests"
```

---

### Task 3: Registry & Catalog Builder (`scripts/build.mjs`) + Unit Tests

**Files:**
- Create: `scripts/build.mjs`
- Test: `scripts/test/build.test.mjs`

**Interfaces:**
- Consumes: `scripts/lib/constants.mjs`, `scripts/lib/template.mjs`, `scripts/validate.mjs` (`validateRepository`).
- Produces:
  - `scripts/build.mjs`: exports `buildArtifacts(rootDir: string, options?: { previewOnly?: boolean, catalogOnly?: boolean }) -> { platformCount: number, previewPath?: string, indexPath?: string, readmeUpdated: boolean }` and CLI supporting `--preview-only` and `--catalog-only`.
  - Generated `preview/registry.json` shape:
    ```json
    {
      "schemaVersion": 1,
      "repository": "AIU-FM/Player-embed-codes-collab",
      "repoUrl": "https://github.com/AIU-FM/Player-embed-codes-collab",
      "pagesUrl": "https://aiu-fm.github.io/Player-embed-codes-collab/",
      "brokenEmbedIssueUrl": "https://github.com/AIU-FM/Player-embed-codes-collab/issues/new?template=broken-embed.md",
      "platforms": [ /* sorted platform objects with readmeUrl & pre-rendered previewExamples[] */ ]
    }
    ```
  - Generated `platforms/index.json` shape: compact deterministic JSON (`schemaVersion`, `repository`, `platforms[]` with `slug`, `name`, `category`, `domains`, `definitionPath`, `readmePath`, `methods[]` summaries).
  - Updated `README.md` catalog block between `<!-- PLATFORMS_TABLE:START -->` and `<!-- PLATFORMS_TABLE:END -->`.

- [ ] **Step 1: Write the failing builder test suite in `scripts/test/build.test.mjs`**

Create tests in temp directories covering:
1. `builds empty registry.json, empty platforms/index.json, and empty-state README table when only _template exists` (Review Focus #1).
2. `bundles multiple platforms sorted alphabetically by slug, excludes _template, and pre-renders previewExamples`.
3. `with previewOnly: true writes only preview/registry.json without modifying platforms/index.json or README.md`.
4. `with catalogOnly: true updates platforms/index.json and README.md table without writing preview/registry.json`.
5. `is deterministic (running build twice produces byte-identical platforms/index.json and README.md, with no volatile timestamps)`.
6. `fails with a clear error when README.md is missing PLATFORMS_TABLE markers in catalog mode`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --test scripts/test/build.test.mjs`
Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `../build.mjs`.

- [ ] **Step 3: Implement `scripts/build.mjs`**

- Validate first via `validateRepository(rootDir)` and throw if invalid.
- Read all non-template `platforms/<slug>/platform.json`, sorted by `slug`.
- Keep all generated files **deterministic** (no volatile `generatedAt` timestamp in `platforms/index.json` so `sync-catalog` never creates spurious commits on no-op pushes!).
- For `preview/registry.json`: include each platform plus `readmeUrl` (`${REPO_URL}/blob/main/platforms/${slug}/README.md`) and for each method compute `previewExamples` (from `examples.valid` entries where `livePreview === true`, storing `{ label, url, embedSrc, renderedHtml }`).
- For `README.md`: replace content between `<!-- PLATFORMS_TABLE:START -->` and `<!-- PLATFORMS_TABLE:END -->` with either a friendly empty-state line (linking to `agent-guides/contribute-from-repo.md`) or a Markdown table (`Platform | Category | Methods (Official / Unofficial) | Status | Last Verified | Docs`).
- Support CLI flags `--preview-only` and `--catalog-only` (default: build both).

- [ ] **Step 4: Run builder tests**

Run: `node --test scripts/test/build.test.mjs`
Expected: All builder tests PASS.

- [ ] **Step 5: Commit**

```bash
git add scripts/build.mjs scripts/test/build.test.mjs
git commit -m "feat: add deterministic registry and catalog builder with tests"
```

---

### Task 4: Static Live-Preview Testbench (`preview/`)

**Files:**
- Create: `preview/.gitignore`
- Create: `preview/helpers.mjs`
- Create: `preview/app.js`
- Create: `preview/index.html`
- Create: `preview/styles.css`
- Test: `scripts/test/preview-helpers.test.mjs`

**Interfaces:**
- Consumes: `preview/registry.json` shape produced by Task 3 (`scripts/build.mjs`).
- Produces:
  - `preview/helpers.mjs`: pure browser-compatible ES module exporting `filterPlatforms(platforms, { query, support, status })`, `validatePreviewUrl(url)`, `resolveIframeAllow(iframeAllow)`, `resolveReferrerPolicy(referrerPolicy)`, `buildBrokenIssueUrl(baseIssueUrl, platform, method)`.
  - `preview/index.html`, `preview/app.js`, `preview/styles.css`: static live-preview app served directly by GitHub Pages or local HTTP server.

- [ ] **Step 1: Write failing tests for `preview/helpers.mjs` in `scripts/test/preview-helpers.test.mjs`**

Test:
1. `filterPlatforms` matches by name, slug, or domain (case-insensitive) and filters by `support` (`all | official | unofficial`) and `status`.
2. `validatePreviewUrl` accepts valid `https://` URLs and rejects `http://`, `javascript:`, data URIs, and strings with unresolved `{param}` placeholders (Review Focus #3).
3. `resolveIframeAllow` returns allowlisted tokens joined by `"; "` and falls back to safe default when omitted; strips any unknown token.
4. `resolveReferrerPolicy` returns valid policy or defaults to `"strict-origin-when-cross-origin"`.
5. `buildBrokenIssueUrl` pre-fills issue title with platform name and method ID.

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --test scripts/test/preview-helpers.test.mjs`
Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `../../preview/helpers.mjs`.

- [ ] **Step 3: Implement `preview/helpers.mjs`**

Pure ES module with zero Node-only imports so it runs identically in browsers and `node --test`.

- [ ] **Step 4: Run preview helper tests**

Run: `node --test scripts/test/preview-helpers.test.mjs`
Expected: All helper tests PASS.

- [ ] **Step 5: Implement `preview/.gitignore`, `preview/index.html`, `preview/styles.css`, and `preview/app.js`**

- `preview/.gitignore`: ignores `registry.json`.
- `preview/index.html`:
  - Semantic HTML5 page titled `Music Player Embed Codes — Live Preview`, linking to `https://github.com/AIU-FM/Player-embed-codes-collab` and `CONTRIBUTING.md`.
  - Global legal disclaimer banner (CC0-1.0 for snippets; platform ToS & media copyrights remain separate; unofficial methods are documented for interoperability research).
  - Filter controls (`#search`, `#support-filter`, `#status-filter`, `#load-all-btn`) + result summary + `#catalog` container.
  - Loads `<script type="module" src="./app.js"></script>`.
- `preview/app.js`:
  - Fetches `./registry.json` with graceful error banner if missing (explaining to run `node scripts/build.mjs --preview-only`).
  - Uses ONLY `document.createElement` and `textContent` (zero `innerHTML` with registry data).
  - Renders clean empty state when `registry.platforms.length === 0`, guiding contributors to `agent-guides/contribute-from-repo.md`.
  - For each platform & method:
    - Badges: `Official` vs. `Unofficial`, `status`, `mechanism`, `entityTypes`, `lastVerified`.
    - For `unofficial` methods: prominent amber/red warning card showing `legal.risk` and `legal.summary`.
    - Live embed area:
      - If `renderableInPreview === true` and `previewExamples.length > 0`: **"Load Live Embed"** button (also triggered by page-level "Load All" button) that validates the URL via `validatePreviewUrl` and mounts either `<iframe loading="lazy">` (with `defaultWidth`, `defaultHeight`, `allow`, `referrerPolicy`, `title`) or `<audio controls preload="none">`. Includes link to the example URL and **"Report Broken Embed"** link via `buildBrokenIssueUrl`.
      - If `renderableInPreview === false`: clean info panel explaining why client-side live preview is disabled (server-side requirement / script widget / broken status).
    - Copyable canonical HTML snippet button (`navigator.clipboard.writeText`), collapsible URL regexes, CSP directives, gotchas list, and link to `platforms/<slug>/README.md`.
- `preview/styles.css`: clean, accessible, responsive layout supporting `prefers-color-scheme: dark` and light mode with clear contrast for `Official`, `Unofficial`, status badges, and legal warnings.

- [ ] **Step 6: Verify `preview/app.js` syntax and build preview bundle**

Run: `node --check preview/app.js && node --check preview/helpers.mjs && node scripts/build.mjs --preview-only && test -f preview/registry.json`
Expected: Exit code 0; `preview/registry.json` created cleanly (and ignored by `git status`).

- [ ] **Step 7: Commit**

```bash
git add preview/.gitignore preview/index.html preview/styles.css preview/app.js preview/helpers.mjs scripts/test/preview-helpers.test.mjs
git commit -m "feat: add static live-preview testbench with safe DOM rendering"
```

---

### Task 5: Agent Playbooks, Human Documentation & GitHub Workflows

**Files:**
- Create: `AGENTS.md`
- Create: `CLAUDE.md`
- Create: `GEMINI.md`
- Create: `agent-guides/contribute-from-repo.md`
- Create: `agent-guides/implement-embeds.md`
- Create: `README.md`
- Create: `CONTRIBUTING.md`
- Create: `.github/PULL_REQUEST_TEMPLATE.md`
- Create: `.github/ISSUE_TEMPLATE/broken-embed.md`
- Create: `.github/ISSUE_TEMPLATE/platform-request.md`
- Create: `.github/workflows/validate.yml`
- Create: `.github/workflows/publish.yml`

**Interfaces:**
- Consumes: `schemas/platform.schema.json`, `platforms/_template/`, `scripts/validate.mjs`, `scripts/build.mjs`, `preview/`.
- Produces: Complete two-way agent instructions, human docs with `<!-- PLATFORMS_TABLE:START -->` / `<!-- PLATFORMS_TABLE:END -->` markers, issue/PR templates, and CI/CD workflows.

- [ ] **Step 1: Create `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, and `agent-guides/` playbooks**

- `AGENTS.md`:
  - Concise, unambiguous master instructions for any AI coding agent opening this repo.
  - Explicitly routes the two primary workflows:
    1. **Adding / updating platform embeds from another repo** → follow `agent-guides/contribute-from-repo.md`.
    2. **Implementing embeds into another repo using this repo as reference** → follow `agent-guides/implement-embeds.md`.
  - Summarizes non-negotiable rules: one canonical folder per platform (`platforms/<slug>/`), search by slug & domain before creating, official vs. unofficial classification + mandatory legal/ToS notes, strip framework/app specifics & secrets, never hand-edit generated catalog files (`platforms/index.json` / README table) in PRs, always run `node scripts/validate.mjs` before finishing.
- `CLAUDE.md` & `GEMINI.md`: short 5-line pointers telling Claude/Gemini agents to read and follow `AGENTS.md` as the single source of truth.
- `agent-guides/contribute-from-repo.md`: exact 7-step operational runbook matching Spec §8.2 (discover embed code + CSP + comments in source repo → check existing `platforms/` by slug & domain → merge vs. copy `_template/` → strip frameworks/secrets & normalize to portable regex + HTML + CSP → classify `official`/`unofficial` & write legal/gotcha notes → confirm public example URLs, live verification date, and unwritten ToS caveats with human → run `node scripts/validate.mjs` and optionally `node scripts/build.mjs --preview-only`).
- `agent-guides/implement-embeds.md`: exact 5-step operational runbook matching Spec §8.3 (read `platforms/index.json` + platform `platform.json` & `README.md` → prefer `official` + `working` and pause to present `legal.risk`/`legal.summary`/`gotchas` before implementing `unofficial`/`degraded` → inspect target stack & adapt idiomatically → add unit tests from `examples.valid`/`examples.invalid` → configure/report required CSP headers & gotchas).

- [ ] **Step 2: Create `README.md` and `CONTRIBUTING.md`**

- `README.md`:
  - Title & mission for `AIU-FM/Player-embed-codes-collab`.
  - Link to live preview: `https://aiu-fm.github.io/Player-embed-codes-collab/`.
  - Two copy-paste prompt boxes for developers:
    1. *"Contribute embeds from your repo"* (pointing agent at user's repo + `https://github.com/AIU-FM/Player-embed-codes-collab` and `AGENTS.md`).
    2. *"Implement embeds into your repo"* (pointing agent at `https://github.com/AIU-FM/Player-embed-codes-collab` and `AGENTS.md`).
  - Auto-generated platform catalog section bounded by `<!-- PLATFORMS_TABLE:START -->` and `<!-- PLATFORMS_TABLE:END -->`.
  - Local validation & local live-preview commands (`node scripts/validate.mjs`, `node scripts/build.mjs --preview-only`, `python3 -m http.server -d preview`).
  - License (`CC0-1.0`) and explicit Legal & ToS Disclaimer section.
- `CONTRIBUTING.md`:
  - Rules for both human and AI-assisted PRs, anti-sprawl policy, official vs. unofficial criteria, why PRs should not edit `platforms/index.json` or the `README.md` table, local validation steps, and maintainer note on GitHub Pages setup (`Settings -> Pages -> Source: GitHub Actions`) + `sync-catalog` behavior under branch protection.

- [ ] **Step 3: Create `.github/` PR template, issue templates, and workflows**

- `.github/PULL_REQUEST_TEMPLATE.md`: checklist verifying single canonical folder, official/unofficial + legal/ToS notes, public example URLs, framework code stripped, `node scripts/validate.mjs` passing, generated files untouched.
- `.github/ISSUE_TEMPLATE/broken-embed.md`: structured form for reporting a broken embed (platform slug, method ID, example URL, browser/error observed).
- `.github/ISSUE_TEMPLATE/platform-request.md`: structured form for requesting a new music platform (platform name, homepage, sample public URL, known docs/ToS links).
- `.github/workflows/validate.yml`: triggers on `pull_request` and `push` to `main`, uses `actions/checkout@v4` + `actions/setup-node@v4` (Node 22), runs `npm run validate`, `npm test`, and `npm run build:preview`.
- `.github/workflows/publish.yml`: triggers on `push` to `main` and `workflow_dispatch`:
  - Job 1 `deploy-pages`: permissions `contents: read`, `pages: write`, `id-token: write`; concurrency group `"pages"`; runs `npm run validate`, `npm run build:preview`, `actions/configure-pages@v5`, `actions/upload-pages-artifact@v3` (`path: preview`), `actions/deploy-pages@v4`.
  - Job 2 `sync-catalog`: independent job (`continue-on-error: true`), permissions `contents: write`; runs `npm run validate`, `npm run build:catalog`; if `git diff --quiet platforms/index.json README.md` detects changes, commits with `chore(catalog): sync platform index and README [skip ci]` and pushes to `main` (logging a clear notice if branch protection rejects direct push).

- [ ] **Step 4: Run full end-to-end build, validation, and test suite**

Run: `npm run validate && npm test && npm run build`
Expected:
- `npm run validate`: passes (`0 platforms validated`, template verified).
- `npm test`: all tests in `validate.test.mjs`, `build.test.mjs`, and `preview-helpers.test.mjs` PASS.
- `npm run build`: generates `preview/registry.json` (gitignored), updates `platforms/index.json` and `README.md` catalog markers cleanly.
- Re-running `npm run build` produces zero `git diff` changes (determinism check).

- [ ] **Step 5: Commit**

```bash
git add AGENTS.md CLAUDE.md GEMINI.md agent-guides/ README.md CONTRIBUTING.md platforms/index.json .github/
git commit -m "docs: add agent playbooks, contributor docs, and GitHub workflows"
```
