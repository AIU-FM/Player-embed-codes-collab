# Mozart AI

## Overview & Official Status

Mozart documents a server API for looking up a song and requesting a time-limited recording URL. Prefer that method for authorized playback. The public song pages tested sent `frame-ancestors 'self'` and `X-Frame-Options: SAMEORIGIN`, so placing the share page in a cross-origin iframe fails.

## Embed Methods

### Official song API (`official-song-api`)

1. Capture the case-sensitive song ID. Your backend needs a Mozart API key with `library:read` and `download` scopes. Keep the key server-side.
2. [Get song metadata](https://mozartai.com/developers/docs/reference/songs-get). Check the identity, visibility and readiness before making a download request. Limit queue credits to approved public fields such as title, duration and cover.
3. [Request an MP3 link](https://mozartai.com/developers/docs/reference/songs-download) shortly before playback. Reuse a valid response until expiry. Avoid making requests on every queue refresh.

~~~html
<audio controls preload="none" data-song-id="{id}" aria-label="Mozart AI song via the official API"></audio>
~~~

The server-side example below expects a trusted caller to check the listener’s permissions and recording rights. The application supplies `request`, a JSON client fixed to `https://api.mozartai.com` that adds bearer authentication, rejects redirects, enforces a timeout and throws on non-success responses.

~~~js
async function mozartRecording(id, authorized, request) {
  if (authorized !== true || typeof id !== "string" || !/^[A-Za-z0-9_-]{4,100}$/.test(id)) return null;
  const path = "/v1/songs/" + id;
  const song = await request(path, { method: "GET" });
  if (song.id !== id || song.visibility !== "public" || song.status !== "ready") return null;
  const file = await request(path + "/download", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ format: "mp3" })
  });
  if (file.song_id !== id || file.format !== "mp3" || file.content_type !== "audio/mpeg" ||
      !(Date.parse(file.url_expires_at) > Date.now() + 15000)) return null;
  const url = new URL(file.url);
  if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
  return { url: url.href, expiresAt: file.url_expires_at };
}
~~~

Keep the result inside your application. Validate the delivery host against your approved media origins before use. If your permissions allow same-origin delivery, bind the element to your access-controlled media route with `media-src 'self'`. Do not expose a generic API relay. On a null result or error, leave the item pending. Never serialize temporary links into public playlists.

### Unofficial page audio (`unofficial-song-audio`)

This high-risk reference describes an existing integration for explicitly authorized metadata. Keep it disabled by default. Some published records contain `audioUrl` on `mozart-assets.b-cdn.net`. Source clips, stems and edits can appear alongside the published version. Require an exact public song match and a single authorized recording before assigning an audio source. Do not scrape the site or use this method to work around a denied API request.

#### Matching an approved metadata export

Where the provider permits direct playback, an export can also supply the recording. Pass only trusted server records for this provider. Each record pairs a public song ID with the fields of that specific recording. The application sets the approval flags independently of those fields. Reject conflicting matches and verify the media type and any redirects before delivery.

~~~js
function mozartRecordingUrl(id, records) {
  if (typeof id !== "string" || !/^[A-Za-z0-9_-]{4,100}$/.test(id)) return null;
  const hosts = ["mozart-assets.b-cdn.net"];
  const matches = new Set();
  for (const row of records) {
    if (row.song_id !== id) continue;
    if (row.public !== true || row.authorized !== true) return null;
    for (const key of ["audioUrl"]) {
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

## URL Formats & Edge Cases

- Both `/song/w3YZQ8Rr6z0gy5n2je7k` and UUID-based song pages exist. Preserve case and discard sharing parameters.
- Only pass canonical song IDs to the API. Treat `/s/<code>` as a short reference pending confirmation of the final song page.
- The catalog matcher conservatively handles 4–100 ASCII letters, digits, underscores and hyphens. This local limit may exclude future ID formats.

## Pitfalls & Gotchas

The API can access unlisted songs. The public queue example deliberately rejects them. Keep prompts, private metadata, credentials and signed URLs out of logs. Handle access errors, quota limits and expiry separately from a track ending. Browser autoplay may require a user gesture.

## Legal & Terms of Service Notes

Review [Mozart API terms](https://mozartai.com/api-terms) and [website terms](https://mozartai.com/terms-of-service). The website restricts automated extraction. API access does not grant rights to rebroadcast someone else’s work. Confirm the artist’s authorization separately.

## Nightwire implementation notes

The previous official scoped API workflow remains an option for authorized recordings; do not conflate it with Nightwire's alternative. Nightwire reads permitted public song metadata before hydration, since the record may disappear from the rendered DOM, then selects only the matching recording and approved source. When authorized progressive playback is unavailable, use the canonical page in a native webview, not a cross-origin share-page iframe. This route is unofficial; the existing legal warnings remain in force. No API credential is required for the public page path, and none is included.

The host found a track that ended before the page's reported duration; it advanced correctly. Parse durationSeconds only as a metadata fallback. Subscribe to loadedmetadata and durationchange, prefer finite actual media duration over the record, and correct progress/duration on actual ended (rather than waiting for a mismatched estimate).

~~~js
function durationFor(media, metadataSeconds) {
  return Number.isFinite(media.duration) && media.duration > 0
    ? media.duration
    : Number.isFinite(metadataSeconds) && metadataSeconds > 0 ? metadataSeconds : null
}
~~~

The [Treblo transport example](../treblo/README.md#nightwire-implementation-notes) handles metadata updates. No stream downloading or live provider request is required to test this behavior.

## Verification & Changelog

- **2026-12-30** — Checked both public ID formats and framing headers. Compared requests and fields against the provider documentation. Exercised the example with mock API responses. No API key was used, no recording was downloaded and playback remains unverified.

- **2027-01-01 ? Nightwire follow-up:** extracted from the 14-provider Stable implementation at b1abfc4, including prior focused synthetic lifecycle tests and host-reported live playback retests. Not a new live test of the catalog iframe or every natural end. Distinct desktop-only behavior is noted above; existing method verification dates and examples are unchanged.
