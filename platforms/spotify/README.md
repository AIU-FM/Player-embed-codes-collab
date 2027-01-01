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

## Nightwire implementation notes

The tested official embed remains preview-only. Logging in in a separate host browser did not unlock full playback. Separate native webview profiles, cookie partitioning and account/DRM requirements matter. A Premium Web Playback SDK integration is a separate, unverified project requiring the supported OAuth/account path and appropriate usage rights. Do not circumvent DRM or promise full-track playback.

Use the iframe API's playback_update position/duration (milliseconds) and paused/buffering flags. A provider preview may reset to zero, stop near its end, pin slightly below duration, report a changed duration, or stop sending updates entirely. Nightwire tracks the last genuine forward-playing sample and preserves late-tail evidence during brief buffering. It polls at 500 ms; a silent-tail inference requires prior real progress, no user pause/seek/diversion/buffering, a last playing sample in the final bounded tail, at least 2.5 s silence and projected time >= duration+2 s. Repeated unchanged near-end ticks use a separate last-advance clock (2 s). Full-song metadata must never be used as a countdown for a short preview. Emit exactly once, label preview explicitly, and keep manual advance available if evidence is ambiguous.

~~~js
function silentEnd(s, now) {
  if (!s.progressed || !s.playing || s.buffering || s.userPaused ||
      s.diverted || s.seeking || s.finished) return false
  const d = s.actualDuration, p = s.lastPosition
  if (!Number.isFinite(d) || d < 2 || !Number.isFinite(p)) return false
  const tail = Math.min(6, Math.max(3, d * 0.25))
  const elapsed = (now - s.lastPlayingAt) / 1000
  return p >= d - tail && elapsed >= 2.5 && p + elapsed >= d + 2
}
~~~

This is only the silent-end branch, not the complete state machine. The local fixture suite also covers reset, pinned near-end, pause, buffer, seek, stale messages and duplicate completion. The owner initially reported non-advancement; the final pass reported all except Souxes lyrics passing, but not every provider was tested through natural end. Do not promote to verified full playback. The oEmbed response supplies title and thumbnail; artist may need verified public page metadata.

## Verification & Changelog

- **2026-12-30:** Extracted from `fm-playlist` (official iframe embed, `/intl-*` locale stripping, `spotify.link` redirect note, and oEmbed metadata caveat).

- **2027-01-01 ? Nightwire follow-up:** extracted from the 14-provider Stable implementation at b1abfc4, including prior focused synthetic lifecycle tests and host-reported live playback retests. Not a new live test of the catalog iframe or every natural end. Distinct desktop-only behavior is noted above; existing method verification dates and examples are unchanged.
