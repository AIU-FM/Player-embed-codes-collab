# Mureka

## Overview & Official Status

The catalog recognizes Mureka song pages. No general-purpose player iframe was verified. The method below is **unofficial, high risk and disabled in preview**. Mureka’s [task lookup](https://platform.mureka.ai/docs/api/operations/get-v1-song-query-%7Btask_id%7D.html) takes a generation task ID. A public song link alone does not supply that mapping.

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

Assign the result to the audio element’s `src` only if present. The application must enforce access again on the media route. If no recording qualifies, ask the submitter for an authorized file. Keep the song in the queue for manual review.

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

## URL Formats & Edge Cases

- Match `/song-detail/<id-or-key>` and `/song/<id-or-key>` on the listed Mureka domains. Keep case intact. The public example uses the numeric ID for **BREAK TIME**.
- A share key and numeric ID can name the same recording. Reconcile them through the matching record. Never turn the visible ID into an MP3 filename.
- A share page can contain multiple songs. In approved data, correlate `song_id` or `share_key` with the same record’s `mp3_url`. An adjacent recommendation may have a different recording. Resolve relative `cos-prod/song/audio/` paths only against a verified provider origin if authorized.

## Pitfalls & Gotchas

Use `media-src 'self'` for approved local files. The JSON also lists observed provider origins for integrations explicitly permitted to use those hosts. Avoid wildcard hosts and arbitrary URL forwarding. Some page titles include an email address as a byline. Use a confirmed public artist name for display.

## Legal & Terms of Service Notes

[Mureka’s terms](https://www.mureka.ai/terms) restrict framing or linking to service material. Treat page parsing and direct playback as permission-dependent. The example URL tests recognition only. Keep media credentials, private share URLs and personal information out of the playlist.

## Verification & Changelog

- **2026-12-30** — Compared a share page with its published numeric canonical ID and checked the public title. Tested the matching example with synthetic authorized, unrelated, duplicate and conflicting records. No audio retrieval, account access or playback test.
