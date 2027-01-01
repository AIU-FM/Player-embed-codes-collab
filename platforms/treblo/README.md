# Treblo (formerly Sonauto)

## Overview & Official Status

[Treblo renamed Sonauto](https://treblo.com/blog/sonauto-is-now-treblo) and redirects old song links to its new domain. Treat both names as one provider. No public iframe was verified. Audio playback is **unofficial, high risk, and disabled in preview**, requiring backend resolution with appropriate permission.

## Embed Methods

### Authorized song audio (`unofficial-song-audio`)

~~~html
<audio controls preload="none" data-song-id="{id}" aria-label="Treblo authorized song audio"></audio>
~~~

#### 1. Authorized API task mapping & approved exports

For an ordinary submission, look up an authorized recording by song ID. If none is available, ask for a permitted file. For your own API jobs, [Treblo's API](https://treblo.com/developers/docs/reference) supports `GET /v1/generations/{task_id}` on `api.treblo.com`. It returns `song_paths` on success. A pasted song UUID is insufficient to call this endpoint.

The following server-side example takes an existing, trusted mapping to a specific task and output. Here, `public` and `authorized` are flags from the application's own approval record. The caller obtains the result with its own authorized API credentials. It keeps the URL out of the public queue and passes it only to a trusted media handler.

~~~js
function trebloOutput(id, mapping, result) {
  if (typeof id !== "string" || !/^[A-Za-z0-9_-]{4,100}$/.test(id) ||
      !mapping || mapping.authorized !== true || mapping.public !== true || mapping.songId !== id ||
      !mapping.taskId || mapping.taskId !== result?.task_id ||
      result.status !== "SUCCESS" || !Array.isArray(result.song_paths) ||
      !Number.isInteger(mapping.output) || mapping.output < 0) return null;
  const raw = result.song_paths[mapping.output];
  if (typeof raw !== "string") return null;
  const allowed = ["scdn.treblo.com", "cdn.treblo.com", "scdn.sonauto.ai", "cdn.sonauto.ai"];
  try {
    const url = new URL(raw);
    return url.protocol === "https:" && !url.username && !url.password && !url.port &&
      allowed.includes(url.hostname) ? url.href : null;
  } catch { return null; }
}
~~~

This intentionally conservative host list reflects observed page media origins. Check the actual origin authorized for your API deployment. Reject unrecognized hosts and unexpected redirects. Never guess which variant to play.

Where the provider permits direct playback, an approved metadata export can also supply the recording. Pass only trusted server records, reject conflicting matches, and verify media types and redirects before delivery:

~~~js
function trebloRecordingUrl(id, records) {
  if (typeof id !== "string" || !/^[A-Za-z0-9_-]{4,100}$/.test(id)) return null;
  const hosts = ["scdn.treblo.com", "cdn.treblo.com", "scdn.sonauto.ai", "cdn.sonauto.ai"];
  const matches = new Set();
  for (const row of records) {
    if (row.song_id !== id) continue;
    if (row.public !== true || row.authorized !== true) return null;
    for (const key of ["audioUrl", "audio_url", "song_path", "audio_src", "mp3_url"]) {
      const raw = row[key];
      if (raw == null) continue;
      if (typeof raw !== "string") return null;
      try {
        const url = new URL(raw);
        if (url.protocol !== "https:" || url.username || url.password || url.port ||
            !hosts.includes(url.hostname) || !/\.(mp3|wav|m4a|flac|ogg|opus|aac)$/i.test(url.pathname)) return null;
        matches.add(url.href);
      } catch { return null; }
    }
  }
  return matches.size === 1 ? [...matches][0] : null;
}
~~~

#### 2. Bounded public page reader & host cue transport

When permitted to resolve a canonical public song page on a backend, construct the URL from the validated UUID, allow only HTTPS on the expected page host and path at every redirect, omit credentials, and bound the response (e.g., max three redirects, eight seconds, 2 MiB). Parse inert HTML without loading resources, then pass the DOM-like document and its matching JSON-LD `MusicRecording` to extract metadata and a progressive audio candidate:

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

Use a fresh `<audio>` element per cue, even for a replay. Call the returned object's `play()` method from the host's Play button after resolution and dispose on every cue change so stale responses never overwrite the active track:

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

- Accept `https://treblo.com/song/<id>` and `https://sonauto.ai/song/<id>` (with optional `www.`, trailing slash, query, or fragment). Normalize to the same queue key (e.g., `treblo:<id>`, lowercasing UUIDs before comparison) and remove tracking parameters.
- Legacy Sonauto links redirect to `treblo.com` with `?from=sonauto`; deduplicate so they do not create a second queue entry.
- Profile, style index (`/tag/...`), playlist, and child routes (`/edit`, `/extra`) are outside the matcher.

## Pitfalls & Gotchas

- Distinguish the matched song's audio fields from nearby recommendations. Never guess a recording from a cover image or the first audio URL on the page.
- The extension filter is deliberately conservative. Check response `Content-Type` and browser decoder support—never pass a cover video or HLS manifest as progressive audio.
- For approved local files use `media-src 'self'`. Permit provider origins in `media-src` and `img-src` only when explicitly authorized.
- An HTTP 403 / access challenge, expired result, or unmatched task should leave the item pending with manual advance available.

## Legal & Terms of Service Notes

[Treblo's terms](https://treblo.com/tos) restrict unauthorized framing, linking, and automated access. Review the [API terms](https://treblo.com/api-terms) before using generation results. Confirm permissions for page parsing, direct playback, attribution, and artwork/lyrics display. Do not retry a blocked page through another host, cache signed media URLs, or relay audio.

## Nightwire implementation notes

The existing direct-audio reference is still useful where playback rights and provider terms allow it. Nightwire separates the track card from transport, plays the validated progressive recording via a normal media element, and uses the media's `ended` event, not an estimated duration, to complete the cue. A provider page player is an alternate integration where available; retain a manual path if neither works. Keep signed/temporary URLs out of public playlists and never derive a recording URL from an unrelated cover.

~~~js
function attachProgress(media, update) {
  const report = () => update({
    position: media.currentTime,
    duration: Number.isFinite(media.duration) ? media.duration : null
  })
  for (const event of ['loadedmetadata', 'durationchange', 'timeupdate'])
    media.addEventListener(event, report)
  return () => {
    for (const event of ['loadedmetadata', 'durationchange', 'timeupdate'])
      media.removeEventListener(event, report)
  }
}
~~~

Use matched published metadata and plain-text lyrics (preserving line breaks). Treblo/Sonauto are one provider; preserve old host compatibility and revalidate redirects.

## Verification & Changelog

- **2026-12-30** — Combined PR #2 (Sonauto HTTP 301 redirect check, authorized API task/export mapping, HTTP 403 observation) and PR #3 (bounded page reader resolver and host cue transport). Offline checks only; live preview disabled.

- **2027-01-01 ? Nightwire follow-up:** extracted from the 14-provider Stable implementation at b1abfc4, including prior focused synthetic lifecycle tests and host-reported live playback retests. Not a new live test of the catalog iframe or every natural end. Distinct desktop-only behavior is noted above; existing method verification dates and examples are unchanged.
