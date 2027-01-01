# YouTube

YouTube hosts music videos, official audio tracks, and Shorts across `youtube.com`, `m.youtube.com`, and `youtu.be`.

## Overview & Official Status

- **Official (`official-nocookie-iframe`):** Uses YouTube's official privacy-enhanced embed endpoint `https://www.youtube-nocookie.com/embed/{id}` alongside the official oEmbed API at `https://www.youtube.com/oembed`.

## Embed Methods

### 1. Official Privacy-Enhanced Embed Iframe (`official-nocookie-iframe` — Official)

```html
<iframe
  src="https://www.youtube-nocookie.com/embed/{id}"
  width="100%"
  height="315"
  frameborder="0"
  loading="lazy"
  allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
  referrerpolicy="strict-origin-when-cross-origin"
  title="YouTube player"
></iframe>
```

- For responsive layouts, apply CSS `aspect-ratio: 16 / 9; width: 100%; height: auto;`.
- Official oEmbed endpoint: `https://www.youtube.com/oembed?url=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3D{id}&format=json` (returns `title`, `author_name`, and `html`).

## URL Formats & Edge Cases

- `https://www.youtube.com/watch?v=<11-char-id>` (including extra query parameters before or after `v=`)
- `https://m.youtube.com/watch?v=<11-char-id>`
- `https://youtu.be/<11-char-id>`
- `https://www.youtube.com/shorts/<11-char-id>`
- `https://www.youtube.com/embed/<11-char-id>` and `https://www.youtube-nocookie.com/embed/<11-char-id>`

## Pitfalls & Gotchas

- **Privacy-Enhanced Mode:** `www.youtube-nocookie.com` prevents YouTube from storing visitor tracking cookies until the user clicks play.
- **Embedding disabled by uploader:** Some music-label or creator uploads disable third-party embedding; the iframe renders an error linking back to YouTube.
- **Referrer header requirement:** Keep `referrerpolicy="strict-origin-when-cross-origin"` (avoid `no-referrer`) because some domain-restricted or copyright-claimed music videos fail to play in iframes that omit the `Referer` header.
- **CSP headers:** Add `https://www.youtube-nocookie.com` (and `https://www.youtube.com` if using standard embeds) to `frame-src`.

## Legal & Terms of Service Notes

- Official YouTube embedded player governed by the [YouTube Terms of Service](https://www.youtube.com/t/terms) and API Terms of Service.
- Do not strip player controls, hide branding, or extract raw audio streams from YouTube video pages.
- *Reminder: This documentation is community-maintained technical guidance and not legal advice.*

## Nightwire implementation notes

Use the official IFrame API (`enablejsapi=1`, an explicit host `origin`) and cue-specific event handling. A public watch URL can be playable on YouTube yet disallowed in other players. That is an item restriction, not evidence that the adapter is broken; offer the official page rather than trying to circumvent it. Nightwire's host passed a previously submitted embeddable video; a different test video refused external playback.

~~~js
function youtubeState(event, player, expectedId, cueIsCurrent, complete) {
  if (!cueIsCurrent() || event.target !== player) return
  if (player.getVideoData().video_id !== expectedId) return
  if (event.data === YT.PlayerState.ENDED) complete()
}
~~~

Wrap complete in an exactly-once cue guard; require prior playback. Use the player duration and time for progress; do not claim published lyrics are available. Keep the official video and controls accessible as required.

## Verification & Changelog

- **2026-12-30:** Extracted from `fm-playlist` (watch, `youtu.be`, Shorts, and embed URL matching, `youtube-nocookie.com` privacy-enhanced embed, 16:9 sizing, and oEmbed metadata endpoint).

- **2027-01-01 ? Nightwire follow-up:** extracted from the 14-provider Stable implementation at b1abfc4, including prior focused synthetic lifecycle tests and host-reported live playback retests. Not a new live test of the catalog iframe or every natural end. Distinct desktop-only behavior is noted above; existing method verification dates and examples are unchanged.
