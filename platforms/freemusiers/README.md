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

## Nightwire implementation notes

Use the visualizer widget with its own control/event messages. The exact track identifier appears in events. Commands are object messages, times are seconds, and volume is normalized to 0–1. The parent must verify both source window and origin on every message.

~~~js
function bindFreeMusiers(frame, id, onEvent) {
  const origin = new URL(frame.src).origin
  if (!['https://freemusiers.fm','https://www.freemusiers.fm'].includes(origin))
    throw new Error('Unexpected widget origin')
  const receive = e => {
    const d = e.data
    if (e.source !== frame.contentWindow || e.origin !== origin ||
        d?.source !== 'freemusiers-embed' ||
        String(d.trackId).toLowerCase() !== id.toLowerCase()) return
    if (['play','pause','timeupdate','ended'].includes(d.event)) onEvent(d)
  }
  window.addEventListener('message', receive)
  return {
    play: () => frame.contentWindow.postMessage({ action: 'play' }, origin),
    pause: () => frame.contentWindow.postMessage({ action: 'pause' }, origin),
    volume: v => frame.contentWindow.postMessage({ action: 'setVolume', volume: v }, origin),
    close: () => window.removeEventListener('message', receive)
  }
}
~~~

The public player uses `/api/tracks/{id}` (plural). Check response id and approved status; read title, artist, cover_filename, lyrics and duration_sec when supplied. Validate the cover filename before constructing /art/ URL. oEmbed is a metadata fallback, not arbitrary executable HTML. Only advance after real playback and once per cue.

## Verification & Changelog

- **2026-12-30:** Extracted from `fm-playlist` (official visualizer iframe, domain aliases, oEmbed/track API notes, and `postMessage` event protocol).

- **2027-01-01 ? Nightwire follow-up:** extracted from the 14-provider Stable implementation at b1abfc4, including prior focused synthetic lifecycle tests and host-reported live playback retests. Not a new live test of the catalog iframe or every natural end. Distinct desktop-only behavior is noted above; existing method verification dates and examples are unchanged.
