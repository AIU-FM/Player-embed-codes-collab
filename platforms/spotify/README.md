# Spotify

Spotify provides official embed players for tracks, albums, playlists, artists, podcast episodes, and shows via `open.spotify.com/embed/`.

## Overview & Official Status

- **Official (`official-iframe`):** Supported directly via `https://open.spotify.com/embed/{type}/{id}` and the official oEmbed endpoint `https://open.spotify.com/oembed`.

## Embed Methods

### 1. Official Embed Iframe (`official-iframe` — Official)

```html
<iframe
  src="https://open.spotify.com/embed/{type}/{id}"
  width="100%"
  height="232"
  frameborder="0"
  loading="lazy"
  allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
  referrerpolicy="strict-origin-when-cross-origin"
  title="Spotify player"
></iframe>
```

- Supported `{type}` values: `track`, `album`, `playlist`, `episode`, `show`, `artist`.
- Recommended heights: `152px` (compact single track), `232px` (standard track card), `352px` (albums and playlists).
- Optional query parameter: `?utm_source=generator` or `?theme=0` (dark theme).

## URL Formats & Edge Cases

- **Canonical URL:** `https://open.spotify.com/track/<id>`
- **Localized URL:** `https://open.spotify.com/intl-de/track/<id>?si=...` — always strip the `intl-<locale>` path segment when constructing `/embed/{type}/{id}`.
- **Short mobile share link (`spotify.link/...`):** Does not include `{type}` or `{id}` directly; resolve the HTTP redirect server-side to get the canonical `open.spotify.com` URL first.

## Pitfalls & Gotchas

- **DRM / playback permission:** `encrypted-media` in the iframe `allow` attribute is required for full playback in supported browsers.
- **30-second previews:** Visitors who are not signed into Spotify in the browser (or who block third-party cookies) receive 30-second previews rather than full tracks.
- **Metadata lookup:** `https://open.spotify.com/oembed?url=<encoded>` returns `title` and embed HTML, but omits a separate `author_name`/artist field. Open Graph `<meta property="og:description">` typically formats `"<Artist> · Song · <Year>"`.
- **CSP headers:** Add `https://open.spotify.com` to `frame-src`.

## Legal & Terms of Service Notes

- Official Spotify Embed widget governed by the [Spotify Developer Terms](https://developer.spotify.com/terms).
- Do not modify, overlay, or hide Spotify branding/attribution inside the embed.
- *Reminder: This documentation is community-maintained technical guidance and not legal advice.*

## Verification & Changelog

- **2026-12-30:** Extracted from `fm-playlist` (official iframe embed, `/intl-*` locale stripping, `spotify.link` redirect note, and oEmbed metadata caveat).
