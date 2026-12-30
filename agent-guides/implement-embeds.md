# Agent Playbook: Implement Platform Embeds Into a Target Repo

Use this runbook when a user points you at `AIU-FM/Player-embed-codes-collab` and asks you to implement embeds for one or more music platforms in their own repository.

---

## Step 1: Discover Requested Platforms in the Catalog

1. Read `platforms/index.json` first for a fast overview of all supported platforms, domains, methods, statuses, and legal risk levels.
2. For each requested platform, read **both**:
   - `platforms/<slug>/platform.json` (canonical URL regexes, embed templates, CSP directives, test URLs, legal metadata)
   - `platforms/<slug>/README.md` (edge cases, sizing behavior, pitfalls, and legal/ToS context)

If a requested platform is not in `platforms/` yet, tell the user clearly instead of guessing undocumented embed URLs.

---

## Step 2: Prefer Official + Working Methods (Surface Legal & Risk Warnings First)

For every requested platform:

1. **Default choice:** Select the highest-ranked method with `support: "official"` and `status: "working"`.
2. **Pause and confirm with the user BEFORE writing code** if:
   - the only available method (or the one they asked for) has `support: "unofficial"`,
   - the method has `status: "degraded"`, `"experimental"`, or `"broken"`, or
   - the method has `embed.requiresServer: true` (requiring a backend route/proxy).
3. When pausing to confirm, present `legal.risk`, `legal.summary`, `legal.tosReference` (if present), and the key `gotchas` clearly so the user makes an informed choice.

---

## Step 3: Adapt Idiomatically to the Target Repository

Inspect the target repository before writing code:

- **Match the existing architecture & stack:** Convert `urlPatterns` and `embed.srcTemplate` / `embed.htmlTemplate` into idiomatic code for the target project (e.g., React/Next.js component, Vue/Svelte component, Django/Rails/WordPress template, Swift/Kotlin WebView, or Markdown sanitizer plugin).
- **Never bypass security conventions:**
  - Do not use `dangerouslySetInnerHTML` / `v-html` / raw `innerHTML` when a declarative `<iframe>` or `<audio>` element works.
  - Validate matched URLs strictly against `urlPatterns` and ensure rendered embed `src` URLs remain `https://` on the platform's expected host.
  - Apply `loading="lazy"`, a descriptive `title`, explicit `referrerPolicy`, and only the required `allow` features (`embed.iframeAllow`).
- **Handle server-side requirements:** If `embed.requiresServer` is `true` (e.g., oEmbed endpoints lacking CORS or redirect-only share links), implement the lookup safely on the backend with SSRF protection (strict hostname allowlisting against `domains[]`) and caching.

---

## Step 4: Port Test Cases Into the Target Repository

Using the target repository's existing test framework, add unit tests covering:

- Every URL in `examples.valid[]` (asserting the parser matches, extracts the expected parameters, and produces `expectedEmbedSrc`).
- Every URL in `examples.invalid[]` (asserting the parser rejects non-embeddable pages and does not render an iframe).

---

## Step 5: Configure CSP & Report Key Gotchas

1. Check if the target repository defines a `Content-Security-Policy` (middleware, `next.config.*`, Helmet, Nginx, Cloudflare, meta tag).
   - If present, update (or provide exact instructions to add) the platform's `csp` directives (`frame-src`, `media-src`, `script-src`, `connect-src`, `img-src`).
2. In your final summary to the user, clearly note:
   - which method(s) were implemented (`official` vs. `unofficial`, `lastVerified` date),
   - any CSP or server-route changes required,
   - the most important gotchas from `platforms/<slug>/README.md` (e.g., private tracks, autoplay restrictions, mobile sizing, or attribution requirements).
