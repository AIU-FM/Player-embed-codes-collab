# Example Music Platform (Template)

> **Template Notice:** Copy `platforms/_template/` to `platforms/<slug>/` when adding a new platform, then replace every placeholder below with real, verified information. Do **not** edit `_template/` when contributing a platform.

## Overview & Official Status

Summarize what the platform is, whether it provides an official embed widget/oEmbed API, and which method developers should prefer by default.

## Embed Methods

### 1. Official Track Iframe (`official-iframe-track` — Official)

Minimal framework-agnostic HTML reference:

```html
<iframe
  src="https://example-music.test/embed/{id}"
  width="100%"
  height="152"
  frameborder="0"
  loading="lazy"
  allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
  referrerpolicy="strict-origin-when-cross-origin"
  title="Example Music Platform player"
></iframe>
```

Document optional query parameters (theme, autoplay, compact vs. full height) and recommended responsive sizing.

### 2. Unofficial Direct Audio CDN Stream (`unofficial-direct-audio` — Unofficial)

Clearly explain how the workaround behaves, why someone might consider it (e.g., custom player UI), and why the official embed should be preferred whenever available.

## URL Formats & Edge Cases

- **Canonical track URL:** `https://example-music.test/track/<id>`
- **Short share link:** `https://share.example-music.test/t/<id>`
- Document mobile subdomains, redirect-only share links (if server resolution is required), legacy domains, and private/unlisted track behavior.

## Pitfalls & Gotchas

- **CSP:** Add `https://example-music.test` to `frame-src` (and `media-src` if using direct audio).
- **Autoplay:** Modern browsers block unmuted autoplay in cross-origin iframes without user interaction.
- **Responsive sizing:** Note fixed minimum heights or aspect ratios that prevent clipping on mobile screens.
- **Private tracks:** Explain what happens when a user pastes an unlisted or deleted track URL.

## Legal & Terms of Service Notes

- **Official method:** Document the official embed policy and whether attribution or branding must remain visible.
- **Unofficial method:** Document specific Terms of Service clauses, hotlinking/scraping prohibitions, rate-limit risks, or copyright/DMCA considerations.
- *Reminder: This documentation is community-maintained technical guidance and not legal advice.*

## Verification & Changelog

- **2026-12-30:** Template created.
