# Agent Playbook: Contribute Platform Embeds From Another Repo

Use this runbook when a user points you at an existing source repository (where one or more music platform embeds are already implemented) and asks you to add or update those embeds in `AIU-FM/Player-embed-codes-collab`.

---

## Step 1: Discover All Embed Knowledge in the Source Repository

Do not grab only an `<iframe>` tag. Search the source repository thoroughly for:

1. **URL matchers & parsers:** regexes, URL switch statements, hostname lists, short-link or share-link resolvers.
2. **Embed builders & components:** iframe `src` construction, query parameters (theme, autoplay, compact mode), dimensions, `allow` / `referrerPolicy` attributes, `<audio>` elements, or oEmbed/API fetchers.
3. **Server-side helpers:** redirect followers (e.g., resolving short links), oEmbed proxy routes, metadata scrapers, or signed-URL resolvers.
4. **Security & CSP configuration:** `Content-Security-Policy` headers (`frame-src`, `media-src`, `script-src`, `connect-src`, `img-src`), Next.js `headers()`, Nginx/Vercel/Cloudflare configs.
5. **Comments, TODOs, PR notes, and bug workarounds:** Safari/iOS quirks, mobile viewport clipping, broken endpoints, rate limits, private-track behavior, or ToS warnings.
6. **Existing tests & fixtures:** sample valid/invalid URLs already tested in the source repo.

---

## Step 2: Check Existing Platforms Before Creating Anything

Before creating a new folder, inspect `platforms/` in `Player-embed-codes-collab`:

1. Read `platforms/index.json` (and list `platforms/` in case of unmerged local additions).
2. Search by **platform name**, **slug**, and **every domain/subdomain** handled by the source code.
3. Decide **Merge vs. Create**:
   - **Platform already exists:**
     - **Never** create a second folder or duplicate an existing method.
     - If the source repo uses the same mechanism (e.g., official iframe) with improvements — such as additional URL formats, short-link patterns, CSP domains, extra gotchas, or a fresher `lastVerified` date — merge those into the existing method.
     - Only add a new item to `methods[]` if it is a genuinely distinct method (for example, adding a `playlist` method whose template differs fundamentally from `track`, or adding an `unofficial` direct-audio workaround alongside an `official` iframe).
   - **Platform does not exist yet:**
     - Copy `platforms/_template/` to `platforms/<slug>/` using a clean lowercase kebab-case slug (e.g., `suno`, `udio`, `soundcloud`, `bandcamp`).

---

## Step 3: Normalize & Strip App-Specific Code

Translate what you found in the source repository into clean, framework-agnostic definitions:

- **Strip framework & UI wrappers:** Remove React/JSX props, Vue/Svelte directives, Tailwind classes, CSS-in-JS, component state, and app-specific routing.
- **Strip secrets & private data:** Never copy API keys, auth headers, cookies, internal proxy domains, or private/unlisted user track URLs.
- **Write clean named-group regexes:**
  - Use JS-compatible regexes with named capture groups (e.g., `(?<id>[a-zA-Z0-9-]+)`).
  - Only use safe flags (`""`, `"i"`, `"u"`, `"v"`). Never use `"g"` or `"y"`.
  - Include at least one `examples.valid` URL per pattern (matching exact `expectedParams` and `expectedEmbedSrc`) and at least one `examples.invalid` URL (e.g., homepage, login, settings, unrelated path).
- **Write a portable `embed.htmlTemplate`:**
  - Vanilla HTML using `{param}` placeholders matching the regex capture groups.
  - Include `title`, `loading="lazy"`, sensible `width`/`height`, and explicit `allow`/`referrerpolicy` for iframes.
  - Never include `<script>` tags inside an `iframe` method's `htmlTemplate`.
- **Set `renderableInPreview` accurately:**
  - Set `true` **only** when `mechanism` is `"iframe"` or `"audio-element"`, `status` is not `"broken"`, `embed.srcTemplate` uses `https://`, and at least one `examples.valid` entry is a real public URL with `"livePreview": true`.
  - Set `false` for `"oembed"`, `"script-widget"`, `"api-proxy"`, broken methods, or methods requiring a backend server/proxy.

---

## Step 4: Classify `official` vs. `unofficial` & Document Legal/ToS Hurdles

1. Set `support` accurately:
   - `"official"` — Documented or explicitly offered by the platform (official embed button/iframe, public oEmbed API, documented widget).
   - `"unofficial"` — Reverse-engineered embed URLs, direct CDN audio hotlinking, HTML scraping, or undocumented APIs.
2. Ensure all `"official"` methods come **before** `"unofficial"` methods in `methods[]`.
3. Fill in `legal`:
   - For `"official"`: set `risk` (`"low"` unless special restrictions apply) and note attribution or ToS links if known.
   - For `"unofficial"`: set `risk` to `"medium"` or `"high"` (never `"low"`), write a clear `legal.summary` (>= 20 characters) explaining the ToS, scraping, hotlinking, or copyright concerns, and document at least one concrete operational risk in `gotchas`.
4. Complete all 6 required sections in `platforms/<slug>/README.md`:
   - `## Overview & Official Status`
   - `## Embed Methods`
   - `## URL Formats & Edge Cases`
   - `## Pitfalls & Gotchas`
   - `## Legal & Terms of Service Notes`
   - `## Verification & Changelog`

---

## Step 5: Confirm Uncertainties With the Human Contributor

Before finalizing the files or opening a PR, pause and ask the human to verify any item you could not confirm purely from code:

- Are the `examples.valid` URLs real, **public**, shareable tracks safe to publish in an open-source repo (and suitable for `livePreview: true`)?
- Was the embed verified working live today (for `lastVerified`), or should `status` be `"degraded"` / `"experimental"`?
- Are there any unwritten operational gotchas or Terms of Service / legal hurdles they ran into in production?

---

## Step 6: Validate Locally (Without Touching Generated Catalog Files)

Run the repository validator:

```bash
node scripts/validate.mjs
```

Fix every reported error until it exits `0`.

If you want to visually inspect the live embed in a browser locally:

```bash
node scripts/build.mjs --preview-only
python3 -m http.server -d preview 8080
```

**Important for PRs:**
- **Do not** run `--catalog-only` or hand-edit `platforms/index.json` or the platform table in root `README.md`.
- Your PR should **only** contain changes under `platforms/<slug>/` so concurrent community PRs never hit merge conflicts. GitHub Actions updates `platforms/index.json`, `README.md`, and GitHub Pages automatically on merge to `main`.
