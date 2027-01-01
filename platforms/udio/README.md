# Udio

Udio is an AI music creation platform hosting tracks on `udio.com`.

## Overview & Official Status

- **Official (`official-iframe-song`):** Maps Udio song URLs (`/songs/<id>`, `/song/<id>`, `/embed/<id>`) to `https://www.udio.com/embed/{id}`. Currently marked `experimental` with `renderableInPreview: false` until verified against a live public track ID.

- **Unofficial (track-card)** - Optional server-resolved metadata alongside the player.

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

### 2. Nightwire track card (`track-card`, unofficial)

Keep the provider player mounted while a permitted backend resolves display fields from the public song page. The iframe can work even when that request fails. Follow the [bounded page request rules](../treblo/README.md#embed-methods). Only pass the MusicRecording matching the requested canonical song. Parse application/ld+json as JSON and check @graph when present.

```js
function udio(doc, recording = {}) {
  const meta = key => doc.querySelector('meta[property="' + key + '"]')?.content
  const artist = recording.byArtist?.name || ''
  let title = recording.name || meta('og:title') || ''
  if (artist && title.startsWith(artist + ' - ')) title = title.slice(artist.length + 3)
  const lyrics = recording.lyrics ?? recording.recordingOf?.lyrics
  const cover = [recording.image?.url, recording.image, meta('og:image:secure_url'),
    meta('og:image'), doc.querySelector('meta[name="twitter:image"]')?.content]
    .find(url => typeof url === 'string' &&
      /^https:\/\/(?:(?:www\.)?udio\.com|(?:[a-z0-9-]+\.)*imagedelivery\.net)\//i.test(url))
  const text = typeof lyrics === 'string' ? lyrics : lyrics?.text
  return { title, artist, cover, lyrics: typeof text === 'string' ? text.slice(0, 16000) : '' }
}
```

If permitted and structured lyrics are missing, use a single visible, explicitly labelled lyrics block from the same song. Avoid whole-page text and recommendation lists. Leave missing fields empty.

#### Displaying the track

```html
<article data-track-id="{id}"><img alt="" hidden><h3></h3><pre></pre></article>
```

Use one renderer per card. Supply a resolver keyed by provider and track ID and a cue-specific object for host edits. The generation check handles replaying the same song before the old response arrives.

```js
function card(root) {
  let generation = 0
  const image = root.querySelector('img')
  image.onerror = () => { image.hidden = true }
  return async (provider, id, resolve, edits = {}) => {
    const cue = ++generation
    root.dataset.trackId = id
    function draw(data) {
      const { title, artist, lyrics, cover } = { ...data, ...edits }
      root.querySelector('h3').textContent = [artist, title].filter(Boolean).join(' - ')
      root.querySelector('pre').textContent = lyrics || ''
      image.hidden = true
      image.removeAttribute('src')
      if (cover) { image.src = cover; image.hidden = false }
    }
    draw({})
    let data
    try { data = await resolve(provider, id) } catch { return }
    if (cue === generation && data) draw(data)
  }
}
```

#### Desktop playback state

Nightwire loads the same /embed/{id} URL in a dedicated webview. Its host can observe media inside that document after checking the expected origin, path and cue. A normal cross-origin parent cannot do that. On the web use provider controls and only consume documented player events, if available.

For a desktop adapter, bind this observer to the identified song media, including audio created outside the DOM. Invoke play() on ready song media from the host action, handling rejection by surfacing the provider controls. Dispose on each switch.

```js
function observeSong(media, isCurrent, report) {
  const controller = new AbortController()
  function update(event) {
    if (!isCurrent()) return
    report(media.error ? 'unavailable' : media.ended ? 'ENDED' :
      media.paused ? 'PAUSED' : event?.type !== 'waiting' && media.readyState >= 2 && media.currentTime > 0
        ? 'PLAYING' : 'WAITING')
  }
  for (const name of ['playing', 'timeupdate', 'pause', 'ended', 'waiting', 'error']) {
    media.addEventListener(name, update, { signal: controller.signal })
  }
  update()
  return () => controller.abort()
}
```

## URL Formats & Edge Cases

- `https://www.udio.com/songs/<id>`
- `https://udio.com/song/<id>`
- `https://www.udio.com/embed/<id>`
- Always normalize to `https://www.udio.com/embed/{id}` (using the `www.` host).

## Pitfalls & Gotchas

- Keep live preview disabled until browser playback is verified. Reject extra path segments after the ID.
- **CSP headers:** Allow `https://www.udio.com` and `https://udio.com` in `frame-src`.

## Legal & Terms of Service Notes

- Check permission for separate page parsing and artwork or lyric display. The iframe alone needs no metadata server.

- Uses Udio's official `/embed/` URL pattern.
- Verify current embed and redistribution rules in Udio's Terms of Service (`https://www.udio.com/terms-of-service`).
- *Reminder: This documentation is community-maintained technical guidance and not legal advice.*

## Nightwire implementation notes

Nightwire builds the embed from the case-sensitive selected song ID and plays it in an isolated desktop webview. It does not require the provider page to be part of the visible stage. The existing track-card decoder supplies public title, artist, cover and lyrics separately: preserve exact identity and reject recommendations as metadata sources. Use provider-declared artwork, not a guessed CDN path.

An isolated native host can observe the selected media element's playback lifecycle and end, as in the [Suno cue guard](../suno/README.md#nightwire-implementation-notes). A normal browser must use supported iframe controls/events or retain manual advancement; it cannot read cross-origin DOM. Keep the standard Udio embed available and do not claim an official completion API has been verified.

## Verification & Changelog

- **2026-12-30:** Extracted URL pattern and embed template from `fm-playlist`; marked `experimental` pending live public track verification.
- **2026-12-30** - Added a public example, stricter route matching, offline card and desktop state examples. Live playback remains unverified.

- **2027-01-01 ? Nightwire follow-up:** extracted from the 14-provider Stable implementation at b1abfc4, including prior focused synthetic lifecycle tests and host-reported live playback retests. Not a new live test of the catalog iframe or every natural end. Distinct desktop-only behavior is noted above; existing method verification dates and examples are unchanged.
