# Bandcamp

## Overview & Official Status

Bandcamp exposes an official Share/Embed iframe at `https://bandcamp.com/EmbeddedPlayer/`. Nightwire Stable uses that player as its first-class single-track playback path; it does not retrieve or rehost audio files. Resolving an ordinary artist track URL and extracting metadata from public HTML is a separate, unofficial method.

## Embed Methods

### 1. Official single-track iframe (`official-embedded-player`)

The contributor supplied this public Share/Embed example (Interloper by Carbon Based Lifeforms):

```html
<iframe
  src="https://bandcamp.com/EmbeddedPlayer/album=2039997761/size=large/bgcol=ffffff/linkcol=0687f5/tracklist=false/track=2538618429/transparent=true/"
  title="Bandcamp player" width="350" height="470"
  style="border:0;max-width:100%" loading="lazy"
  allow="autoplay" referrerpolicy="strict-origin-when-cross-origin">
  <a href="https://carbonbasedlifeforms.bandcamp.com/album/interloper">Interloper by Carbon Based Lifeforms</a>
</iframe>
```

The selected numeric `track` is essential even when an `album` is present. The fallback anchor may point to the whole album; paste/import the validated iframe **src**, not the nested anchor. The catalog regex recognizes Nightwire's canonical large-player form. Accept other legitimate layouts via a strict normalizer, not by forwarding arbitrary path fragments.

Portable reference (no network access; pass a URL extracted using a proper HTML parser when accepting iframe markup):

```js
function normalizeBandcampEmbed(raw) {
  if (typeof raw !== "string" || raw.length > 2000) return null;
  if (/[\\\\%;]/.test(raw) || /(?:^|\/)\.{1,2}(?:\/|$)/.test(raw)) return null;
  let u;
  try { u = new URL(raw.trim()); } catch { return null; }
  if (u.protocol !== "https:" || u.hostname !== "bandcamp.com" ||
      u.port || u.username || u.password || u.search ||
      !u.pathname.startsWith("/EmbeddedPlayer/")) return null;
  const id = /^[1-9][0-9]{0,19}$/;
  const bool = /^(?:true|false)$/;
  const allowed = {
    album: id, track: id, v: /^2$/, size: /^(?:small|large)$/,
    bgcol: /^[0-9a-fA-F]{6}$/, linkcol: /^[0-9a-fA-F]{6}$/,
    tracklist: bool, artwork: /^(?:small|big|none)$/,
    transparent: bool, minimal: bool, notracklist: bool
  };
  const segments = u.pathname.slice("/EmbeddedPlayer/".length)
    .replace(/\/$/, "").split("/");
  const values = new Map();
  for (const segment of segments) {
    const [key, value, extra] = segment.split("=");
    if (extra !== undefined || !Object.hasOwn(allowed, key) ||
        !allowed[key].test(value || "") || values.has(key)) return null;
    values.set(key, value);
  }
  if (!values.has("track")) return null;
  const track = values.get("track"), album = values.get("album");
  const layout = "size=large/bgcol=ffffff/linkcol=0687f5/tracklist=false/";
  return "https://bandcamp.com/EmbeddedPlayer/" +
    (album ? `album=${album}/${layout}track=${track}/` :
      `track=${track}/${layout}`) + "transparent=true/";
}
```

### 2. Public track page resolution (`unofficial-track-page-resolution`)

For `https://<artist>.bandcamp.com/track/<slug>`, Nightwire's bounded server-side HTML resolver reads public metadata, then builds the official iframe using the verified IDs above. Do not attempt to derive numeric IDs from the slug or use a guessed audio URL.

- Read `bc-page-properties` (`item_type: "t"`, `item_id`), JSON-LD `MusicRecording` additional properties (`track_id`, `album_id`), `data-tralbum` / `TralbumData`, and official embed URL in `og:video:secure_url`, `og:video`, or `twitter:player`.
- Check canonical host and track slug against the submitted URL. Reject conflicting track IDs and collection metadata. Select the exact matching `track_id` or the exact track slug in `trackinfo`; do not select element zero for a multi-track release.
- Title/artist come from the selected track first, then recording/current metadata and Open Graph. Duration may be numeric seconds or ISO-like `P00H06M08S` (six minutes, eight seconds).
- Artwork: selected track art or art ID, then release art or Open Graph image. Accept HTTPS `*.bcbits.com` image URLs, preserving provider URL restrictions.
- Lyrics: selected track lyrics, current-track lyrics, JSON-LD `recordingOf.lyrics.text`, or published lyrics HTML. Keep text plain, preserve stanza spacing and omit lyrics when absent; never infer that missing lyrics mean instrumental.
- For an official embed URL, parse its public HTML's `data-player-data` / `playerdata`, ensure the album ID agrees when present, and locate `tracks[]` by exact track ID. For missing lyrics, optionally resolve its verified same-track `title_link` to a public artist track page, retaining the embed identity and rejecting a conflicting ID. Use release artwork only as a fallback.
- Use an HTML parser and bounded JSON extraction; never evaluate provider JavaScript. Enforce HTTPS, allowed hosts on every redirect, bounded response sizes and timeouts. Do not fetch arbitrary custom domains.

## URL Formats & Edge Cases

- Artist track: `https://<artist>.bandcamp.com/track/<slug>` (metadata resolver).
- Share/Embed track: `https://bandcamp.com/EmbeddedPlayer/track=<id>/...` or `.../album=<albumId>/.../track=<trackId>/...` (explicit track selection).
- Album-only share pages and embedded collection links are not single-track inputs; ask for a selected track rather than silently queuing the first song.
- Legacy runtime host approvals must not override recognized Bandcamp links and force them into a manual browser. Arbitrary custom domains are not built-in trusted providers; keep them separate unless explicitly approved and their Bandcamp identity is corroborated.
- Reject duplicate/unknown embed segments, non-positive IDs, path traversal, lookalike domains, credentials, and unexpected query strings.

## Pitfalls & Gotchas

- **Playback ownership:** ordinary web players should use the official iframe and visible controls, allowing autoplay where supported but not treating iframe load as proof of playback. No documented Bandcamp postMessage transport/completion API was used by Nightwire.
- **Desktop-specific finding:** Nightwire hosts the official player in one isolated WebView2 playback context. Its frame-side probe prefers a trusted click on the actual play control (`.playbutton`, `#big_play_button`, or a verified `#play_btn`), including non-semantic controls and lazy-created Audio objects. Check that the player is not already playing before clicking. Do not repeatedly toggle the button. This is not possible through the ordinary cross-origin parent page's DOM; do not pretend this desktop approach is a web iframe API.
- **Completion:** observe the owned media element's genuine `ended` event, not a timer based on metadata duration. A release-scoped iframe can try to start the next album track after the selected song ends, despite `tracklist=false`. In a trusted, controllable frame, latch completion before advancing the host queue, immediately stop any unsolicited post-end media, and dispose of that player. LP holds for discussion; AP advances the host queue exactly once. Ignore stale/duplicate end events and do not mistake backward seeking for a loop. An ordinary browser iframe without an event API may require manual advance.
- **Failed startup:** if metadata has no verified embed ID, or the player never starts, give the host an explicit manual browser option, not a false playing status. An unavailable/private/removed track should report unavailable. Avoid having both the embed and fallback play simultaneously.
- **CSP:** allow `https://bandcamp.com` in the parent `frame-src` and `https://*.bcbits.com` in `img-src` if displaying provider artwork. The iframe has its own origin/policy. Do not add broad wildcard media permissions to the parent just to play the official iframe.
- The native Windows audio route and separate monitor/broadcast meters are Nightwire-specific; no capture code is required for a standard web embed.

## Legal & Terms of Service Notes

Prefer Bandcamp's provided Share/Embed player and preserve attribution and any purchase/playback restrictions. HTML metadata extraction is unofficial and may break or be rate limited. Public accessibility does not waive platform terms, copyright, broadcast rights, or creator permissions. Do not bypass access controls or rehost or directly hotlink audio. These are technical notes, not legal advice.

## Verification & Changelog

- **2027-01-01 — Nightwire Stable, commit `32298f5`:** contributor reported Bandcamp working after correcting legacy approval precedence and native autoplay startup. This is owner-reported live success, not a new independent provider test.
- Offline Nightwire Bandcamp provider tests: 9/9 passing on the same checkout, including exact track selection, URL and iframe intake, metadata parsing, and trust boundaries. The existing native synthetic smoke report has 18/18 checks passing, including LP hold, AP exact-once advancement, late audio creation, backward seek, failed start fallback, and audio meter behavior.
- Lyrics availability, browser-only automatic completion, alternate layouts and provider restrictions are not independently live-verified. The public example is included with live previews disabled. No agents contacted live Bandcamp or AIU services.
