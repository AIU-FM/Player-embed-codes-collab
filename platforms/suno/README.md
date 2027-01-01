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

### LP restart diagnosis and completion policy

For Kai and TK: the host reports Suno restarting after natural completion in LP mode, while AP progression appears normal. The private player source is unavailable. Two hypotheses remain: provider repeat and host autoplay/recovery. Log cue generation, actual position, natural-end events, repeat state where accessible, and each host play request. A near-end reset without a host request suggests repeat but does not prove it; seeks can look similar.

Disable repeat using supported controls before playback. For an accessible HTMLMediaElement, set loop=false before play. A cross-origin iframe parent cannot directly access that property. Do not invent an official Suno repeat API. If the embed exposes neither reliable completion nor repeat control, manual stop remains necessary.

Use a persistent completion latch per queue appearance. LP stops transport and retains the track card; AP stops and advances once. Retire the transport and cancel pending starts before releasing the cue. Explicit replay creates a new generation.

```js
function policy(mode, stop, advance) {
  let generation = 0, state = 'idle'
  return {
    cue() { state = 'ready'; return ++generation },
    start(id) {
      if (id !== generation || state !== 'ready') return false
      state = 'starting'; return true
    },
    playing(id) {
      if (id === generation && state === 'starting') state = 'playing'
    },
    ended(id) {
      if (id !== generation || state !== 'playing') return false
      state = 'finished'
      stop(id)
      if (id === generation && mode === 'AP') advance(id)
      return true
    }
  }
}
```

Bind ended only to an authoritative natural-end signal for the selected recording. Stop must retire the old player synchronously and cancel pending autoplay retries; asynchronous cleanup must not touch a newer cue. Do not infer completion from arbitrary seeks or metadata duration. Keep the latch across UI renders. This reference is adapted from Nightwire's cue lifecycle approach, not a verified patch against AIU's private implementation.

## Legal & Terms of Service Notes

- **Official iframe:** Uses Suno's intended embed widget. Subject to Suno's Terms of Service (`https://suno.com/terms`) and individual track copyright/licensing terms.
- **Unofficial CDN MP4:** Hotlinking `cdn1.suno.ai` directly bypasses Suno's official player UI, analytics, and attribution and may violate Suno's Terms of Service. Use only if you have evaluated the legal and operational risks; prefer the official iframe whenever possible.
- *Reminder: This documentation is community-maintained technical guidance and not legal advice.*

## Verification & Changelog

- **2026-12-30:** Extracted from `fm-playlist` (official iframe embed + oEmbed endpoint, short-link redirect handling, HTTP 403 fallback behavior for cover/remix uploads, and `og:video` 10s loop warning).
