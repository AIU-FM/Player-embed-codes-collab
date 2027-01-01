# Google Flow Music

## Overview & Official Status

The [public song page](https://www.flowmusic.app/song/a6c82331-fb2e-411b-b75c-72514c52a1c5) advertises a first-party player in its `twitter:player` metadata. The catalog classifies this as an official player because the provider supplies the URL. Support for embedding it in a third-party queue is experimental.

## Embed Methods

### Official song iframe (`official-iframe-song`)

~~~html
<iframe src="https://www.flowmusic.app/embed/{id}" width="100%" height="200"
  loading="lazy" allow="autoplay; fullscreen; picture-in-picture"
  referrerpolicy="strict-origin-when-cross-origin" title="Google Flow Music song player"></iframe>
~~~

Use the song UUID captured from the link. The example page advertises a 520 × 200 player. Keep the height at 200 pixels initially and let the width adapt to the available space. No backend lookup or direct media URL is needed.

## URL Formats & Edge Cases

- Accept `https://www.flowmusic.app/song/<uuid>` and `https://www.flowmusic.app/embed/<uuid>`. The matcher also accepts the bare domain and an optional trailing slash.
- Use the canonical `www` player host. Drop share parameters and fragments.
- A clip’s artwork and video can have different identifiers. Only the song UUID belongs in the iframe path.
- A matching UUID tells you the link format. It cannot confirm that the creator made a song public.

## Pitfalls & Gotchas

Allow `https://www.flowmusic.app` in `frame-src`. Avoid constructing audio URLs from a storage bucket or file extension. The player handles its own media. Offer the canonical song page if the player is unavailable, and keep a manual next-track action for hosts. No cross-origin completion event was verified.

## Legal & Terms of Service Notes

Keep the creator credit and the player’s link to Flow Music visible. Use public songs with appropriate permissions. See the [Flow Music terms overview](https://www.flowmusic.app/pricing) and [Google Terms of Service](https://policies.google.com/terms). Check broadcast rights separately.

## Nightwire implementation notes

Nightwire uses the provider's /embed/{id} top-level in an isolated desktop webview. Flow's SPA can pause a bare media.play() call because its own player state has not changed. The observed start-then-pause regression came from double dispatch during asynchronous startup. Match a genuine Play control, exclude Pause/Playing (including two-bar SVG icons), and allow only one verified UI activation per start. Recheck immediately before the native trusted click. Respect explicit manual pause.

~~~js
function makeStartGate() {
  let pending = false
  return async function start({ playingOrPending, userPaused, activate }) {
    if (pending || userPaused() || playingOrPending()) return
    pending = true
    try {
      if (!userPaused() && !playingOrPending()) await activate()
    } finally { pending = false }
  }
}
~~~

The activation operation must itself await settlement or report pending until actual playback; do not retry a toggle while pending. Apply the same guard when an audio route is starting. Track off-DOM Audio instances only inside authorized native/same-origin contexts. Separate public song metadata (title, artist, cover, lyrics where supplied) from embed transport; natural media ended completes the cue. Ordinary browser or other webview logins are not guaranteed to share sessions. The final host retest reported playback working; this is not a guarantee of standard cross-origin iframe autoplay.

## Verification & Changelog

- **2026-12-30** — Matched the public page’s player metadata to the generated iframe URL. The local catalog preview showed the expected title, creator and play control in Chrome. Audio playback and automatic queue advancement remain untested.

- **2027-01-01 ? Nightwire follow-up:** extracted from the 14-provider Stable implementation at b1abfc4, including prior focused synthetic lifecycle tests and host-reported live playback retests. Not a new live test of the catalog iframe or every natural end. Distinct desktop-only behavior is noted above; existing method verification dates and examples are unchanged.
