# Treblo

## Overview & Official Status

Nightwire keeps the host on the player screen. It resolves a public song page once, then feeds a playable source to an audio element and the display fields to a separate track card. This is an unofficial, experimental integration.

## Embed Methods

### Public track audio (`public-track-audio`)

```html
<audio controls preload="none" data-track-id="{id}"></audio>
```

Resolve on a permitted backend. Construct the URL from the validated UUID, only allow HTTPS on the expected page host and path at every redirect, omit credentials and bound the response (three redirects, eight seconds, 2 MiB). Parse inert HTML without loading resources. For a canonical page matching the requested song, pass a DOM-like document and its matching JSON-LD MusicRecording to this function.

```js
function treblo(doc, recording = {}) {
  const meta = key => doc.querySelector('meta[property="' + key + '"]')?.content
  function asset(value) {
    try {
      const u = new URL(value)
      if (['https://treblo.com', 'https://cdn.treblo.com'].includes(u.origin)
          && !u.username && !u.password) return u.href
    } catch {}
  }
  const audio = [meta('og:audio:secure_url'), meta('og:audio'),
    recording.audio?.contentUrl, recording.contentUrl,
    doc.querySelector('audio[src], audio source[src]')?.getAttribute('src')]
    .map(asset).find(url => url && /\.(mp3|ogg|m4a|wav|aac)$/i.test(new URL(url).pathname))
  const raw = recording.lyrics ?? recording.recordingOf?.lyrics
  const lyrics = typeof raw === 'string' ? raw : raw?.text
  return {
    audio, title: recording.name || meta('og:title'),
    artist: recording.byArtist?.name,
    cover: [recording.image?.url, recording.image, meta('og:image:secure_url'),
      meta('og:image')].map(asset).find(Boolean),
    lyrics: typeof lyrics === 'string' ? lyrics.slice(0, 16000) : ''
  }
}
```

Use a fresh element per cue, even for a replay. Call the returned object's play method from the host's Play button after resolution. Dispose on every cue change. The native controls remain usable when autoplay is blocked.

```js
function cue(panel, track, report) {
  const player = document.createElement('audio')
  player.controls = true
  player.preload = 'none'
  panel.replaceChildren(player)
  const current = () => player.parentNode === panel
  const send = state => { if (current()) report(state) }
  for (const event of ['playing', 'waiting', 'pause', 'ended', 'error']) {
    player.addEventListener(event, () => {
      if (event === 'pause' && (player.ended || player.error)) return
      send(event === 'error' ? 'unavailable' : event.toUpperCase())
    })
  }
  if (track.audio) player.src = track.audio
  else send('unavailable')
  return {
    async play() {
      if (!current() || !track.audio) return
      try { await player.play() }
      catch (e) { send(e.name === 'NotAllowedError' ? 'press play' : 'unavailable') }
    },
    dispose() { player.remove(); player.pause(); player.removeAttribute('src'); player.load() }
  }
}
```

See the [Udio card example](../udio/README.md#displaying-the-track) for drawing the same fields while playback runs.

## URL Formats & Edge Cases

Accept `https://treblo.com/song/<uuid>` with optional www, trailing slash, query or fragment. Lowercase the captured UUID before comparison. Reject child routes and mismatched canonical IDs.

## Pitfalls & Gotchas

- The extension filter is deliberately conservative. Check the response type and browser decoder support. Never pass a video cover or HLS playlist as progressive audio.
- Permit the listed origins in media-src and img-src only as needed. If no usable audio exists, Nightwire checks an embed candidate for matching song identity, media and framing permission. Otherwise keep manual advance available.

## Legal & Terms of Service Notes

Confirm page parsing, direct playback, attribution and artwork or lyrics permissions before use. Avoid caching signed media URLs or relaying audio.

## Verification & Changelog

- 2026-12-30 - Adapted Nightwire's resolver and transport for the catalog. Offline checks only. Live preview disabled because the source is resolved at runtime.
