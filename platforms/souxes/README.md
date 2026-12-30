# Souxes

Souxes streams music, podcasts, and audiobooks across `souxes.com`, `share.souxes.com`, and legacy `souxes.lovable.app` URLs.

## Overview & Official Status

- **Official (`official-iframe` & `official-iframe-system-playlist`):** Souxes provides official iframe embeds at `https://souxes.com/embed/{entityType}/{id}` covering `track`, `release`, `playlist`, `system_playlist`, `show`, `episode`, `book`, and `chapter`.

## Embed Methods

### 1. Official Embed Iframe (`official-iframe` — Official)

```html
<iframe
  src="https://souxes.com/embed/{entityType}/{id}"
  width="100%"
  height="340"
  frameborder="0"
  loading="lazy"
  allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
  referrerpolicy="strict-origin-when-cross-origin"
  title="Souxes player"
></iframe>
```

- Supported `{entityType}` values: `release`, `track`, `show`, `episode`, `book`, `chapter`, `playlist`, `system_playlist`.
- Optional query parameter: `?item=<itemId>` selects a specific track/episode/chapter inside a `release`, `show`, or `book` embed.

### 2. Official System Playlist Embed Iframe (`official-iframe-system-playlist` — Official)

```html
<iframe
  src="https://souxes.com/embed/system_playlist/{id}"
  width="100%"
  height="340"
  frameborder="0"
  loading="lazy"
  allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
  referrerpolicy="strict-origin-when-cross-origin"
  title="Souxes playlist player"
></iframe>
```

## URL Formats & Edge Cases

- **Tracks & releases:** `https://souxes.com/track/<id>`, `https://www.souxes.com/release/<id>`
- **Specific track inside a release:** `https://www.souxes.com/release/<releaseId>?track=<trackId>` (or `?item=<trackId>`) → normalize query parameter to `?item=<trackId>` on `https://souxes.com/embed/release/<releaseId>?item=<trackId>`.
- **System playlists:** `https://souxes.com/playlist/system/<id>` → rewrite to `https://souxes.com/embed/system_playlist/<id>`.
- **Alternate hosts:** `share.souxes.com` and legacy `souxes.lovable.app` URLs normalize to `https://souxes.com/embed/...`.
- **Already-embedded URLs:** Incoming `/embed/<entityType>/<id>` URLs can be normalized directly without doubling `/embed/`.

## Pitfalls & Gotchas

- **SPA metadata limitation:** Souxes is a client-rendered SPA, so server-side HTML scraping of `<title>` / `og:title` often returns only the generic site title (`"Souxes — Stream Music, Podcasts & Audiobooks"`). Guard against storing that generic string as a track title.
- **Sizing:** Recommended iframe height is `340px` (minimum `220px`) to prevent clipping on releases and playlists.
- **CSP headers:** Add `https://souxes.com` to `frame-src`.

## Legal & Terms of Service Notes

- Uses Souxes' official `/embed/` player routes.
- Do not hardcode or redistribute backend API keys/tokens extracted from client bundles for metadata scraping; rely on official embed rendering and standard public metadata only.
- Subject to Souxes' Terms of Service and individual creator copyrights.
- *Reminder: This documentation is community-maintained technical guidance and not legal advice.*

## Verification & Changelog

- **2026-12-30:** Extracted from `fm-playlist` (official `/embed/` entity routing, `/playlist/system/<id>` rewrite, `?track=` → `?item=` mapping, height sizing, and SPA title caveat).
