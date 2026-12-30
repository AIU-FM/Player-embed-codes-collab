# Treblo (formerly Sonauto)

## Overview & Official Status

[Treblo renamed Sonauto](https://treblo.com/blog/sonauto-is-now-treblo) and redirects old song links to its new domain. Treat both names as one provider. No public iframe was verified. The audio integration is **unofficial, high risk and disabled in preview**.

## Embed Methods

### Authorized song audio (`unofficial-song-audio`)

~~~html
<audio controls preload="none" data-song-id="{id}" aria-label="Treblo authorized song audio"></audio>
~~~

For an ordinary submission, look up an authorized recording by song ID. If none is available, ask for a permitted file. For your own API jobs, [Treblo’s API](https://treblo.com/developers/docs/reference) supports `GET /v1/generations/{task_id}` on `api.treblo.com`. It returns `song_paths` on success. A pasted song UUID is insufficient to call this endpoint.

The following server-side example takes an existing, trusted mapping to a specific task and output. Here, `public` and `authorized` are flags from the application’s own approval record. The caller obtains the result with its own authorized API credentials. It keeps the URL out of the public queue and passes it only to a trusted media handler.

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

#### Matching an approved metadata export

Where the provider permits direct playback, an export can also supply the recording. Pass only trusted server records for this provider. Each record pairs a public song ID with the fields of that specific recording. The application sets the approval flags independently of those fields. Reject conflicting matches and verify the media type and any redirects before delivery.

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

## URL Formats & Edge Cases

- Accept `https://treblo.com/song/<id>` and `https://sonauto.ai/song/<id>`. Normalize to the same queue key, such as `treblo:<id>`. Preserve case and remove tracking parameters.
- The legacy **intro** example redirects to the new host with `?from=sonauto`. It should not produce a second queue entry. Use a separate occurrence ID for intentional repeats.
- A profile, style index, playlist or editor route is outside the matcher.

## Pitfalls & Gotchas

When permitted to process provider metadata, distinguish the matched song’s audio fields from nearby recommendations. A page title may include both a creator credit and a provider suffix. Never guess a recording from the cover image or the first audio URL on the page.

For approved local files use `media-src 'self'`. Restrict direct playback to explicitly permitted media origins. An access challenge, expired result or unmatched task should leave the item pending.

## Legal & Terms of Service Notes

[Treblo’s terms](https://treblo.com/tos) restrict unauthorized framing, linking and automated access. Review the [API terms](https://treblo.com/api-terms) before using generation results. Do not retry a blocked page through another host or treat a publicly visible title as permission to stream the recording.

## Verification & Changelog

- **2026-12-30** — Verified a public song listing and the Sonauto HTTP 301 redirect. Direct automated page access returned HTTP 403. Tested the mapping logic with synthetic task data only. Live API resolution and playback remain unverified.
