# Suno

Suno is an AI music generation platform hosting tracks across `suno.com` and legacy `suno.ai` URLs.

## Overview & Official Status

- **Official (`official-iframe-track`):** Suno provides an official iframe embed at `https://suno.com/embed/{id}` (also discoverable via its oEmbed endpoint). Prefer this method by default—it works consistently across standard generations as well as cover/remix upload tracks.
- **Unofficial (`unofficial-cdn-mp4`):** Some apps play `https://cdn1.suno.ai/{id}.mp4` directly in an HTML `<video>`/`<audio>` element to enable custom player controls and reliable `ended` events for playlist auto-advance. This is unofficial, breaks with HTTP `403` on cover/remix uploads, and carries high ToS/breakage risk.

## Embed Methods

### 1. Official Song Embed Iframe (`official-iframe-track` — Official)

```html
<iframe
  src="https://suno.com/embed/{id}"
  width="100%"
  height="240"
  frameborder="0"
  loading="lazy"
  allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
  referrerpolicy="strict-origin-when-cross-origin"
  title="Suno player"
></iframe>
```

- **Metadata / oEmbed:** `https://studio-api-prod.suno.com/api/oembed?url=https%3A%2F%2Fsuno.com%2Fsong%2F{id}` returns JSON including `title` and `iframe_url`.

### 2. Unofficial Direct CDN MP4 Stream (`unofficial-cdn-mp4` — Unofficial)

```html
<video src="https://cdn1.suno.ai/{id}.mp4" controls playsinline preload="none"></video>
```

- Only works when `cdn1.suno.ai/{id}.mp4` returns HTTP `200`.
- Always implement an automatic fallback to `https://suno.com/embed/{id}` (either via a server-side `HEAD` check or a client-side `video` `error` listener).

## URL Formats & Edge Cases

- **Canonical track URL:** `https://suno.com/song/<uuid>`
- **Creator-prefixed track URL:** `https://suno.com/@<handle>/song/<uuid>`
- **Legacy domain / slug URL:** `https://suno.ai/song/<uuid-or-slug>`
- **Direct embed URL:** `https://suno.com/embed/<uuid>`
- **Short share links (require redirect resolution):** `https://suno.com/s/<code>` and `https://suno.com/c/<code>` (and `suno.ai/s/...`, `suno.ai/c/...`). These do **not** contain the song UUID—resolve the HTTP redirect server-side to get the canonical `/song/<uuid>` URL.

## Pitfalls & Gotchas

- **Cover/remix uploads return HTTP 403 on CDN MP4:** Tracks created from audio uploads or covers frequently block `cdn1.suno.ai/{id}.mp4` with HTTP `403`. The official `https://suno.com/embed/{id}` iframe still plays them.
- **Never use `og:video` (`video_upload_*_processed_video.mp4`):** That URL is only a 10-second silent animated cover loop, not the song audio.
- **Autoplay control:** Remove any `autoplay=1` query parameter when rendering the official iframe unless playback was explicitly initiated by the user.
- **CSP headers:** Allow `https://suno.com` in `frame-src` (and `https://cdn1.suno.ai` in `media-src` only if using the unofficial MP4 fallback).

## Legal & Terms of Service Notes

- **Official iframe:** Uses Suno's intended embed widget. Subject to Suno's Terms of Service (`https://suno.com/terms`) and individual track copyright/licensing terms.
- **Unofficial CDN MP4:** Hotlinking `cdn1.suno.ai` directly bypasses Suno's official player UI, analytics, and attribution and may violate Suno's Terms of Service. Use only if you have evaluated the legal and operational risks; prefer the official iframe whenever possible.
- *Reminder: This documentation is community-maintained technical guidance and not legal advice.*

## Nightwire implementation notes

Nightwire keeps the official Suno frame alive throughout a cue rather than relying on the unofficial CDN MP4. A provider-scoped observer in an isolated desktop webview reports actual media play, pause, duration and ended; no standard cross-origin DOM access is assumed. On natural completion detach the old frame before advancing. This also avoids treating a short cover animation as a recording.

For a host that can legitimately observe its media element, the following portable cue guard applies to other HTML media providers too:

~~~js
function observeCue(media, isCurrent, onEnded) {
  let played = false, finished = false
  const play = () => { if (isCurrent()) played = true }
  const end = () => {
    if (!isCurrent() || !played || finished) return
    finished = true
    onEnded()
  }
  media.addEventListener('playing', play)
  media.addEventListener('ended', end)
  return () => {
    media.removeEventListener('playing', play)
    media.removeEventListener('ended', end)
  }
}
~~~

In a normal web parent, use a supported message/API bridge instead. Never disable same-origin restrictions. Keep creator credit and original song link available; treat lyrics as optional published metadata.

## Verification & Changelog

- **2026-12-30:** Extracted from `fm-playlist` (official iframe embed + oEmbed endpoint, short-link redirect handling, HTTP 403 fallback behavior for cover/remix uploads, and `og:video` 10s loop warning).

- **2027-01-01 ? Nightwire follow-up:** extracted from the 14-provider Stable implementation at b1abfc4, including prior focused synthetic lifecycle tests and host-reported live playback retests. Not a new live test of the catalog iframe or every natural end. Distinct desktop-only behavior is noted above; existing method verification dates and examples are unchanged.
