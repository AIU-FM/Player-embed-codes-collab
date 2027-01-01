# Mureka

## Overview & Official Status

The catalog recognizes Mureka song pages across `mureka.ai` and `mureka.cn`. No general-purpose browser player iframe was verified. Both methods below are **unofficial, high risk, and disabled in preview**:

- **`unofficial-song-audio` (`audio-element`):** Resolves a pasted song ID or share key against authorized server-side records or your own managed generation tasks via Mureka's [task lookup](https://platform.mureka.ai/docs/api/operations/get-v1-song-query-%7Btask_id%7D.html).
- **`track-card` (`api-proxy`):** Populates a separate now-playing card (title, artist, duration, cover, lyrics) from server-resolved metadata while a desktop host runs the song-detail page in a dedicated webview.

## Embed Methods

### Authorized song audio (`unofficial-song-audio`)

Keep the entry pending until you have permission and a recording that matches the song. An authorized export can supply a catalog of IDs and licensed files. For a task your integration manages, keep its task ID and selected output together at creation time.

~~~html
<audio controls preload="none" data-song-id="{id}" aria-label="Mureka authorized song audio"></audio>
~~~

This example accepts **approved local records** with a provider ID or share key and an application-issued media path. Run it on the server. Scope records to the matched Mureka region and the requesting host first. Store numeric IDs as strings.

~~~js
function murekaSource(id, records) {
  if (typeof id !== "string" || !/^[A-Za-z0-9_-]{4,100}$/.test(id)) return null;
  const paths = new Set();
  for (const row of records) {
    if (row.song_id !== id && row.share_key !== id) continue;
    if (row.authorized !== true || row.public !== true ||
        typeof row.path !== "string" || !/^\/media\/[A-Za-z0-9_-]+$/.test(row.path)) return null;
    paths.add(row.path);
  }
  return paths.size === 1 ? [...paths][0] : null;
}
~~~

Assign the result to the audio element's `src` only if present. The application must enforce access again on the media route. If no recording qualifies, ask the submitter for an authorized file. Keep the song in the queue for manual review.

#### Matching an approved metadata export

The relative path example assumes the global Mureka service. Scope the records by region first. Where the provider permits direct playback, an export can also supply the recording. Pass only trusted server records for this provider. Each record pairs a public song ID with the fields of that specific recording. The application sets the approval flags independently of those fields. Reject conflicting matches and verify the media type and any redirects before delivery.

~~~js
function murekaRecordingUrl(id, records) {
  if (typeof id !== "string" || !/^[A-Za-z0-9_-]{4,100}$/.test(id)) return null;
  const hosts = ["static-cos.mureka.ai", "static-cos.mureka.cn"];
  const matches = new Set();
  for (const row of records) {
    if (row.song_id !== id && row.share_key !== id) continue;
    if (row.public !== true || row.authorized !== true) return null;
    for (const key of ["mp3_url"]) {
      const raw = row[key];
      if (raw == null) continue;
      if (typeof raw !== "string") return null;
      try {
        const url = new URL(raw, /^\/?cos-prod\/song\/audio\//.test(raw) ? "https://static-cos.mureka.ai/" : undefined);
        if (url.protocol !== "https:" || url.username || url.password || url.port ||
            !hosts.includes(url.hostname) || !/\.(mp3|wav|m4a|flac|ogg|opus|aac)$/i.test(url.pathname)) return null;
        matches.add(url.href);
      } catch { return null; }
    }
  }
  return matches.size === 1 ? [...matches][0] : null;
}
~~~

### Track card (`track-card`)

```html
<article data-track-id="{id}"><img alt="" hidden><h3></h3><pre></pre></article>
```

Use the [bounded page reader rules](../treblo/README.md#embed-methods) on the canonical public song-detail page. Pass the text of the inline initial-state assignment and the page's `og:image`. Parse data only. Leave the card empty on a conflicting identity.

```js
function mureka(script, id, image) {
  const match = script.trim().match(/^window\.__INITIAL__\s*=\s*(\{.*\});?$/s)
  if (!match) return
  let data
  try { data = JSON.parse(match[1]).storeDetailStoreData } catch { return }
  const t = data?.info, cursor = data?.curDetailIdOrKey
  if (!t) return
  const keys = [t.original_share_key, t.share_key, t.song_id].filter(x => x != null)
  if (!keys.length) keys.push(cursor?.share_key, cursor?.song_id)
  if (!keys.some(x => x != null && String(x) === id)) return
  const sections = Array.isArray(t.lyrics) ? t.lyrics : []
  const lyrics = sections.map(section => {
    const rows = Array.isArray(section?.rows) ? section.rows : []
    return [section?.user_input_tag, ...rows.map(row => row?.text)]
      .filter(line => typeof line === 'string' && line.trim()).join('\n')
  }).filter(Boolean).join('\n\n')
  return {
    title: t.title, artist: t.user?.stage_name || t.share_user?.stage_name,
    seconds: Number.isFinite(t.duration_milliseconds) ? t.duration_milliseconds / 1000 : null,
    lyrics: lyrics.slice(0, 16000),
    cover: /^https:\/\/static-cos\.mureka\.(?:ai|cn)\//i.test(image) ? image : ''
  }
}
```

If the verified song has no structured lyrics, look only at visible `.lyrics-wrap .lyrics .line` text on that song, skipping `"No lyrics"`. Keep sidebar text out. See [displaying the track](../udio/README.md#displaying-the-track) for rendering and cue changes.

#### How a desktop host starts playback

1. Bind the webview to the current cue and `song-detail` URL. Keep its provider controls available. A successful card lookup is independent of playback.
2. If the track has no ready audio element, let the user activate the song's Play control once. It can be a `div` containing a play icon. A synthetic click can do nothing. Surface any consent or login prompts.
3. The player can create an `Audio` object outside the document. Track those objects from page initialization alongside DOM media. Ignore errored cover videos and wait for actual song playback. See the [desktop state example](../udio/README.md#desktop-playback-state).
4. On timeout, offer retry or manual advance. Release the previous webview on cue changes.

## URL Formats & Edge Cases

- Match `/song-detail/<id-or-key>` and `/song/<id-or-key>` on `mureka.ai` and `mureka.cn` (with optional `www.` and trailing slash). Keep case and numeric IDs intact; drop tracking parameters and fragments.
- A share key and numeric ID can name the same recording. Reconcile them through the matching record. Never turn the visible ID into an MP3 filename.
- A share page can contain multiple songs. Correlate `song_id` or `share_key` with the same record's `mp3_url`. An adjacent recommendation may have a different recording. Resolve relative `cos-prod/song/audio/` paths only against a verified provider origin if authorized.

## Pitfalls & Gotchas

- Use `media-src 'self'` for approved local files, and allow `https://static-cos.mureka.ai` / `https://static-cos.mureka.cn` in `media-src` or `img-src` only when explicitly permitted. Avoid wildcard hosts and arbitrary URL forwarding.
- A web page cannot inspect another origin's iframe the way a desktop webview can. Never feed the song page or a guessed `og:audio` value into an `<audio>` element.
- Some page titles include an email address as a byline. Use a confirmed public artist display name instead.

## Legal & Terms of Service Notes

[Mureka's terms](https://www.mureka.ai/terms) restrict framing or linking to service material. Treat page parsing, artwork/lyrics display, and direct playback as permission-dependent. The example URLs test recognition only. Keep media credentials, private share URLs, and personal information out of playlists.

## Nightwire implementation notes

Nightwire's working desktop fallback is the canonical /song-detail/ page in a dedicated webview, or authorized progressive media when available. Preserve regional .ai/.cn host validation and exact track identity in the metadata parser; display publisher-supplied artwork and lyrics independently of transport. Native media ended drives progression.

A popup was observed during host live testing. Treat a visible optional dialog's distinct Close, Dismiss, Not now or Later button as dismissible (bounded attempts). Do not conflate a mandatory consent, account, privacy or CAPTCHA prompt with a promotional popup; leave it visible for the user. Do not click Accept, Agree, Continue or Login automatically. If media is already playing or starting, do not dispatch another toggle. This is a desktop page-player strategy, not evidence that a new cross-origin iframe route works.

## Verification & Changelog

- **2026-12-30** — Combined PR #2 (authorized record matching, numeric canonical ID & share-key correlation, synthetic tests) and PR #3 (server-resolved `track-card` metadata/lyrics example and desktop webview playback sequence). Offline checks only; live preview disabled.

- **2027-01-01 ? Nightwire follow-up:** extracted from the 14-provider Stable implementation at b1abfc4, including prior focused synthetic lifecycle tests and host-reported live playback retests. Not a new live test of the catalog iframe or every natural end. Distinct desktop-only behavior is noted above; existing method verification dates and examples are unchanged.
