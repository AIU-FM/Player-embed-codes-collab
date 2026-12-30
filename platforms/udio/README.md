# Udio

Udio is an AI music creation platform hosting tracks on `udio.com`.

## Overview & Official Status

- **Official (`official-iframe-song`):** Maps Udio song URLs (`/songs/<id>`, `/song/<id>`, `/embed/<id>`) to `https://www.udio.com/embed/{id}`. Currently marked `experimental` with `renderableInPreview: false` until verified against a live public track ID.

## Embed Methods

### 1. Official Song Embed Iframe (`official-iframe-song` — Official)

```html
<iframe
  src="https://www.udio.com/embed/{id}"
  width="100%"
  height="228"
  frameborder="0"
  loading="lazy"
  allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
  referrerpolicy="strict-origin-when-cross-origin"
  title="Udio player"
></iframe>
```

## URL Formats & Edge Cases

- `https://www.udio.com/songs/<id>`
- `https://udio.com/song/<id>`
- `https://www.udio.com/embed/<id>`
- Always normalize to `https://www.udio.com/embed/{id}` (using the `www.` host).

## Pitfalls & Gotchas

- **Live verification needed:** The initial extraction came from unit-test URL patterns without a confirmed public live track ID. Update `examples.valid[0]` with a real public track ID and flip `status` to `"working"` and `renderableInPreview` to `true` once verified live.
- **CSP headers:** Allow `https://www.udio.com` and `https://udio.com` in `frame-src`.

## Legal & Terms of Service Notes

- Uses Udio's official `/embed/` URL pattern.
- Verify current embed and redistribution rules in Udio's Terms of Service (`https://www.udio.com/terms-of-service`).
- *Reminder: This documentation is community-maintained technical guidance and not legal advice.*

## Verification & Changelog

- **2026-12-30:** Extracted URL pattern and embed template from `fm-playlist`; marked `experimental` pending live public track verification.
