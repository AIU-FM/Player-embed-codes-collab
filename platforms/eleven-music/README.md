# Eleven Music

## Overview & Official Status

The track iframe is an experimental, unofficial candidate. Nightwire uses progressive audio when available and otherwise runs the canonical track page inside a dedicated desktop webview. The following separates that playback choice from the artwork and lyrics shown in the host's player.

## Embed Methods

### Track iframe candidate (`track-iframe`)

```html
<iframe src="https://elevenmusic.io/embed/tracks/{id}" width="100%" height="200"
  loading="lazy" allow="autoplay" referrerpolicy="strict-origin-when-cross-origin"
  title="Eleven Music player"></iframe>
```

Keep the provider controls accessible. Allow https://elevenmusic.io in frame-src. Frame load only tells the host that navigation finished. Without a supported event bridge, keep transport status unknown and let the host advance manually.

### Resolving the display separately (track-card)

Use the [shared track card markup and renderer](../udio/README.md#displaying-the-track) alongside either player. The unofficial api-proxy method represents your metadata service.

On a permitted backend, read the canonical public track HTML with the [bounded request rules](../treblo/README.md#embed-methods). Pass inline script text in document order. This small decoder handles JSON rows containing a track and ignores unrelated stream instructions. Never execute the scripts.

```js
function eleven(scripts, id) {
  let stream = ''
  for (const script of scripts) {
    const match = script.trim().match(/^self\.__next_f\.push\((\[.*\])\);?$/s)
    if (!match) continue
    try {
      const [kind, chunk] = JSON.parse(match[1])
      if (kind === 1 && typeof chunk === 'string') stream += chunk + '\n'
    } catch { continue }
  }
  for (const row of stream.split('\n')) {
    let t
    try { t = JSON.parse(row.replace(/^[\da-f]+:/i, '')).track }
    catch { continue }
    if (!t || (t.share_id ?? t.shareId) !== id || t.state !== 'published') continue
    const words = t.words_timestamps ?? t.wordTimestamps ?? t.timed_words
    const valid = Array.isArray(words) && words.every(w =>
      typeof w?.word === 'string' && Number.isFinite(w.start_ms ?? w.start)
      && Number.isFinite(w.end_ms ?? w.end))
    const cover = t.cover?.static?.url
    return {
      title: t.title, artist: t.artist?.stage_name,
      cover: /^https:\/\/cdn\.elevenmusic\.io\//i.test(cover) ? cover : '',
      lyrics: valid && !t.permissions?.lyrics_locked && t.has_lyrics !== false
        ? words.map(w => w.word).join('').slice(0, 16000) : '',
      seconds: Number.isFinite(t.duration_ms) ? t.duration_ms / 1000 : null
    }
  }
}
```

Tokens include spaces and line breaks. Preserve those with a preformatted text node as in the [card example](../udio/README.md#displaying-the-track). On an unsupported stream layout use matching MusicRecording title, artist and image, then og:image. Leave unavailable lyrics blank.

## URL Formats & Edge Cases

Accept `/tracks/<id>` and `/embed/tracks/<id>` on elevenmusic.io. Use the case-sensitive share ID from the URL, never a storage ID from an asset path. The 8 to 64 character range is a local input guard.

## Pitfalls & Gotchas

- The first record may be a recommendation. Match the share ID before reading any field.
- A cover animation has its own duration. Prefer the still image and use only the track duration for progress.
- An HLS manifest needs compatible playback support. For permitted progressive files the [audio transport example](../treblo/README.md#embed-methods) applies after provider-specific source validation. The iframe itself needs no resolver.

## Legal & Terms of Service Notes

Confirm permission for framing and separate metadata display. Respect lyric locks and attribution. Do not relay streams or publish temporary asset links.

## Nightwire implementation notes

The earlier iframe candidate is not the path validated in Nightwire. Use a dedicated native webview on the canonical /tracks/ share page or authorized progressive media if available. Preserve the existing exact published-share-ID record parser for artwork, artist and timed words. For the page player, a ready media element can start directly; lazy players may require one genuine play-control interaction. Unrelated Like, Lyrics, Loop and tab toggles can have aria-pressed=true or loading state and must not be mistaken for playback.

~~~js
async function startReadyMedia(media, isCurrent, playPending) {
  if (!isCurrent() || playPending() || !media.paused || media.ended) return
  if (media.readyState >= 2) await media.play()
}
~~~

If this rejects because of autoplay policy, offer a real user gesture or a supported native control; never repeatedly click a toggle. Only inspect DOM within authorized same-origin/native context. Match a genuine playback control before treating a pressed/loading state as pause. An actual media ended event completes the current cue. The host saw hidden autoplay regress, then pass after these corrections; the speculative iframe is still experimental.

## Verification & Changelog

- 2026-12-30 - Documented the candidate route and offline record matching. Live framing and playback unverified. Preview disabled.

- **2027-01-01 ? Nightwire follow-up:** extracted from the 14-provider Stable implementation at b1abfc4, including prior focused synthetic lifecycle tests and host-reported live playback retests. Not a new live test of the catalog iframe or every natural end. Distinct desktop-only behavior is noted above; existing method verification dates and examples are unchanged.
