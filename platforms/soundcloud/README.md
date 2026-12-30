# SoundCloud

SoundCloud hosts tracks, playlists (`/sets/`), and artist profiles across `soundcloud.com`, `m.soundcloud.com`, and `on.soundcloud.com` short links.

## Overview & Official Status

- **Official (`official-iframe-widget`):** Embeds directly via `https://w.soundcloud.com/player/?url=<encoded-soundcloud-url>`.
- **Official (`official-oembed`):** Official oEmbed endpoint `https://soundcloud.com/oembed?url=<encoded-url>&format=json` returns track metadata (`title`, `author_name`) and canonical embed HTML.

## Embed Methods

### 1. Official HTML5 Player Widget Iframe (`official-iframe-widget` — Official)

```html
<iframe
  src="https://w.soundcloud.com/player/?url=https%3A%2F%2Fsoundcloud.com%2F{artist}%2F{slug}"
  width="100%"
  height="200"
  frameborder="0"
  loading="lazy"
  allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
  referrerpolicy="strict-origin-when-cross-origin"
  title="SoundCloud player"
></iframe>
```

- Useful widget query parameters: `&color=%23ff5500`, `&auto_play=false`, `&hide_related=true`, `&show_comments=false`, `&visual=true`.

### 2. Official SoundCloud oEmbed API (`official-oembed` — Official)

```text
GET https://soundcloud.com/oembed?format=json&url=https%3A%2F%2Fsoundcloud.com%2F{artist}%2F{slug}
```

- Fetch server-side, extract only the validated `https://w.soundcloud.com/player/...` `src` URL (rather than injecting raw HTML unsafely), and cache the result.

## URL Formats & Edge Cases

- **Track URL:** `https://soundcloud.com/<artist>/<track-slug>`
- **Mobile track URL:** `https://m.soundcloud.com/<artist>/<track-slug>`
- **Playlist URL:** `https://soundcloud.com/<artist>/sets/<playlist-slug>`
- **Short mobile share link (`on.soundcloud.com/...`):** Must be resolved via a server-side HTTP redirect before embedding.
- **Private share links (`/s-<secret-token>`):** Resolve via `soundcloud.com/oembed` so the secret token is preserved cleanly.

## Pitfalls & Gotchas

- **URL-encode `?url=`:** Always URL-encode the track URL when building `w.soundcloud.com/player/?url=...` in application code.
- **Sizing:** Single tracks look best at `166px–200px` height; playlists (`/sets/`) need `300px–450px`.
- **Uploaders can disable embeds:** Tracks with embedding turned off show a "not available" notice inside the widget.
- **CSP headers:** Add `https://w.soundcloud.com` to `frame-src`.

## Legal & Terms of Service Notes

- Uses SoundCloud's official HTML5 player widget and oEmbed API under the [SoundCloud Terms of Use](https://soundcloud.com/terms-of-use).
- Respect track owners' embed permissions and visible SoundCloud attribution.
- *Reminder: This documentation is community-maintained technical guidance and not legal advice.*

## Verification & Changelog

- **2026-12-30:** Extracted from `fm-playlist` (official `w.soundcloud.com/player` iframe, `on.soundcloud.com` redirect note, `m.soundcloud.com` support, and `soundcloud.com/oembed` metadata API).
