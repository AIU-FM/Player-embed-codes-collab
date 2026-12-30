# Player Embed Codes Collab

A structured, community-maintained reference repository of **embed codes, URL patterns, Content Security Policy (CSP) requirements, pitfalls, and legal/Terms of Service notes** for AI music and audio platforms.

Built **agent-first in both directions**:
1. **Contribute:** Point your AI coding agent at an existing repo + this repo to extract working embed implementations cleanly without sprawl.
2. **Implement:** Point your AI coding agent at this repo to integrate music embeds into your own project in any language or framework.

🔗 **Live Embed Preview (GitHub Pages):** https://aiu-fm.github.io/Player-embed-codes-collab/

---

## Quick-Start Prompts for AI Coding Agents

### 1. Contribute Embeds From Your Own Repository

Give your AI coding agent access to your source repository and this repository, then prompt:

```text
Read AGENTS.md and agent-guides/contribute-from-repo.md in https://github.com/AIU-FM/Player-embed-codes-collab.
Inspect my repository for all music platform embed implementations, URL matchers, CSP headers, and workaround comments.
Extract and normalize each platform into platforms/<slug>/ (merging if the platform already exists), mark official vs. unofficial methods with honest legal/ToS notes and gotchas, confirm public example URLs with me, and verify with `node scripts/validate.mjs`.
```

### 2. Implement Embeds Into Your Own Repository

Point your AI coding agent at this repository and prompt:

```text
Read AGENTS.md and agent-guides/implement-embeds.md in https://github.com/AIU-FM/Player-embed-codes-collab.
Implement music embeds for [PLATFORM_1, PLATFORM_2] in my repository idiomatically for our tech stack.
Prefer official working methods (warn me first if only unofficial or degraded methods exist), port the valid/invalid URL test cases into our test suite, and report any required CSP header changes or platform gotchas.
```

---

## Supported Platforms

<!-- PLATFORMS_TABLE:START -->
| Platform | Category | Methods | Status | Last Verified | Docs |
| --- | --- | --- | --- | --- | --- |
| [Eleven Music](platforms/eleven-music/README.md) | `ai-music` | 2 unofficial | experimental | 2026-12-30 | [JSON](platforms/eleven-music/platform.json) · [Guide](platforms/eleven-music/README.md) |
| [Google Flow Music](platforms/flowmusic/README.md) | `ai-music` | 1 official | experimental | 2026-12-30 | [JSON](platforms/flowmusic/platform.json) · [Guide](platforms/flowmusic/README.md) |
| [FreeMusiers](platforms/freemusiers/README.md) | `ai-music` | 1 official | working | 2026-12-30 | [JSON](platforms/freemusiers/platform.json) · [Guide](platforms/freemusiers/README.md) |
| [Mixcloud](platforms/mixcloud/README.md) | `streaming` | 2 official | experimental, working | 2026-12-30 | [JSON](platforms/mixcloud/platform.json) · [Guide](platforms/mixcloud/README.md) |
| [Mozart AI](platforms/mozart/README.md) | `ai-music` | 1 official, 1 unofficial | experimental | 2026-12-30 | [JSON](platforms/mozart/platform.json) · [Guide](platforms/mozart/README.md) |
| [Mureka](platforms/mureka/README.md) | `ai-music` | 2 unofficial | experimental | 2026-12-30 | [JSON](platforms/mureka/platform.json) · [Guide](platforms/mureka/README.md) |
| [Rumble](platforms/rumble/README.md) | `streaming` | 2 official | working, experimental | 2026-12-30 | [JSON](platforms/rumble/platform.json) · [Guide](platforms/rumble/README.md) |
| [SoundCloud](platforms/soundcloud/README.md) | `audio-hosting` | 2 official | working | 2026-12-30 | [JSON](platforms/soundcloud/platform.json) · [Guide](platforms/soundcloud/README.md) |
| [Souxes](platforms/souxes/README.md) | `ai-music` | 2 official | working | 2026-12-30 | [JSON](platforms/souxes/platform.json) · [Guide](platforms/souxes/README.md) |
| [Spotify](platforms/spotify/README.md) | `streaming` | 1 official | working | 2026-12-30 | [JSON](platforms/spotify/platform.json) · [Guide](platforms/spotify/README.md) |
| [Suno](platforms/suno/README.md) | `ai-music` | 1 official, 1 unofficial | working, degraded | 2026-12-30 | [JSON](platforms/suno/platform.json) · [Guide](platforms/suno/README.md) |
| [Treblo (formerly Sonauto)](platforms/treblo/README.md) | `ai-music` | 1 unofficial | experimental | 2026-12-30 | [JSON](platforms/treblo/platform.json) · [Guide](platforms/treblo/README.md) |
| [Udio](platforms/udio/README.md) | `ai-music` | 1 official, 1 unofficial | experimental | 2026-12-30 | [JSON](platforms/udio/platform.json) · [Guide](platforms/udio/README.md) |
| [YouTube](platforms/youtube/README.md) | `streaming` | 1 official | working | 2026-12-30 | [JSON](platforms/youtube/platform.json) · [Guide](platforms/youtube/README.md) |
<!-- PLATFORMS_TABLE:END -->

---

## Repository Structure

```text
├── AGENTS.md                        # Master instructions for AI agents (also referenced by CLAUDE.md & GEMINI.md)
├── agent-guides/
│   ├── contribute-from-repo.md      # Runbook: extract embeds from any repo -> normalize -> validate
│   └── implement-embeds.md          # Runbook: implement embeds from this catalog into any target repo
├── schemas/platform.schema.json     # Canonical JSON Schema (Draft 2020-12) for platform.json
├── platforms/
│   ├── _template/                   # Gold-standard template for new platforms (do not edit for platform PRs)
│   ├── index.json                   # Auto-generated compact catalog index for fast agent discovery
│   └── <slug>/                      # Exactly one canonical folder per platform (platform.json + README.md)
├── preview/                         # Zero-build static live-preview page (deployed via GitHub Pages)
└── scripts/
    ├── validate.mjs                 # Zero-dependency Node 22+ validator (run in CI on every PR)
    └── build.mjs                    # Generates preview/registry.json, platforms/index.json, and README table
```

---

## Local Validation & Live Preview

Requires **Node.js 22+** (zero external npm dependencies — no `npm install` required).

```bash
# Validate all platform definitions, regex tests, legal rules, and README sections
npm run validate

# Run script unit tests
npm test

# Build local preview/registry.json and view live embeds in your browser
npm run build:preview
python3 -m http.server -d preview 8080
```

Then open `http://localhost:8080` in your browser.

---

## License & Legal Disclaimer

- **Repository License:** This repository's documentation, schemas, scripts, and reference snippets are dedicated to the public domain under **[CC0 1.0 Universal](LICENSE)** (`CC0-1.0`) so developers and AI agents can copy and adapt them into open-source or commercial projects with zero attribution friction.
- **Third-Party Terms & Copyrights:** CC0-1.0 applies **only** to the contents of this repository. Each music platform's Terms of Service, API/embed policies, trademarks, and the copyright of any embedded audio tracks remain completely separate and governed by their respective owners.
- **Official vs. Unofficial Methods:** Both `official` and `unofficial` embed methods may be documented here so the community has an honest, central reference. `unofficial` methods are clearly labeled with risk levels and ToS/legal notes for interoperability research — **nothing in this repository constitutes legal advice**, and you are responsible for complying with each platform's current Terms of Service.
