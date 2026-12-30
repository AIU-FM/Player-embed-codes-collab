# FreeMusiers

FreeMusiers is a community music hosting platform for AI and independent musicians, accessible via `freemusiers.fm` and `freemusiers.com`.

## Overview & Official Status

- **Official (`official-iframe-visualizer`):** FreeMusiers provides an official HTML5 embed widget at `https://freemusiers.fm/embed.html?track={id}&layout=visualizer` as well as an official oEmbed endpoint at `https://freemusiers.com/api/oembed`.

## Embed Methods

### 1. Official Visualizer Embed Iframe (`official-iframe-visualizer` — Official)

```html
<iframe
  src="https://freemusiers.fm/embed.html?track={id}&layout=visualizer"
  width="100%"
  height="260"
  frameborder="0"
  loading="lazy"
  allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
  referrerpolicy="strict-origin-when-cross-origin"
  title="FreeMusiers player"
></iframe>
```

- **Query options:**
  - `layout=visualizer` — full visualizer card layout (recommended height `260px`, min `200px`).
  - `autoplay=1` — optional; only append after an explicit user interaction.
- **Metadata endpoints:**
  - Official oEmbed: `https://freemusiers.com/api/oembed?url=https%3A%2F%2Ffreemusiers.com%2Ftrack%2F{id}&format=json`
  - Direct track JSON API: `https://freemusiers.fm/api/track/{id}`

## URL Formats & Edge Cases

- `https://freemusiers.fm/track/<uuid>`
- `https://freemusiers.com/track/<uuid>`
- `https://freemusiers.fm/song/<id>` and `https://freemusiers.fm/embed/<id>`
- `https://freemusiers.fm/embed.html?track=<id>`
- Both `.fm` and `.com` hosts normalize to the canonical embed host `https://freemusiers.fm/embed.html?track={id}&layout=visualizer`.

## Pitfalls & Gotchas

- **Playback events via `postMessage`:** The FreeMusiers iframe emits `window` `message` events with `{ source: "freemusiers-embed", event: "play" | "pause" | "ended", currentTime, duration }`. Verify `event.origin` (e.g., `https://freemusiers.fm`) before acting on them—this enables clean playlist auto-advance on `"ended"`.
- **Sizing:** Setting height below `200px` clips the visualizer controls; `260px` works cleanly across desktop and mobile.
- **CSP headers:** Add `https://freemusiers.fm` to `frame-src`.
- **oEmbed title format:** oEmbed `title` often comes formatted as `"<Artist> - <Title>"` alongside `author_name`; strip the leading `"<author_name> - "` prefix if displaying artist and title separately.

## Legal & Terms of Service Notes

- Uses FreeMusiers' official embed player and public oEmbed API.
- Embedded tracks remain subject to their respective creators' licenses and FreeMusiers' Terms of Service.
- *Reminder: This documentation is community-maintained technical guidance and not legal advice.*

## Verification & Changelog

- **2026-12-30:** Extracted from `fm-playlist` (official visualizer iframe, domain aliases, oEmbed/track API notes, and `postMessage` event protocol).
