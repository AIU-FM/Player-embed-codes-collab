# Souxes

Souxes streams music, podcasts, and audiobooks across `souxes.com`, `share.souxes.com`, and legacy `souxes.lovable.app` URLs.

## Overview & Official Status

- **Official (`official-iframe` & `official-iframe-system-playlist`):** Souxes provides official iframe embeds at `https://souxes.com/embed/{entityType}/{id}` covering `track`, `release`, `playlist`, `system_playlist`, `show`, `episode`, `book`, and `chapter`.

## Embed Methods

### 1. Official Embed Iframe (`official-iframe` — Official)

```html
<iframe
  src="https://souxes.com/embed/{entityType}/{id}"
  width="100%"
  height="340"
  frameborder="0"
  loading="lazy"
  allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
  referrerpolicy="strict-origin-when-cross-origin"
  title="Souxes player"
></iframe>
```

- Supported `{entityType}` values: `release`, `track`, `show`, `episode`, `book`, `chapter`, `playlist`, `system_playlist`.
- Optional query parameter: `?item=<itemId>` selects a specific track/episode/chapter inside a `release`, `show`, or `book` embed.

### 2. Official System Playlist Embed Iframe (`official-iframe-system-playlist` — Official)

```html
<iframe
  src="https://souxes.com/embed/system_playlist/{id}"
  width="100%"
  height="340"
  frameborder="0"
  loading="lazy"
  allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
  referrerpolicy="strict-origin-when-cross-origin"
  title="Souxes playlist player"
></iframe>
```

## URL Formats & Edge Cases

- **Tracks & releases:** `https://souxes.com/track/<id>`, `https://www.souxes.com/release/<id>`
- **Specific track inside a release:** `https://www.souxes.com/release/<releaseId>?track=<trackId>` (or `?item=<trackId>`) → normalize query parameter to `?item=<trackId>` on `https://souxes.com/embed/release/<releaseId>?item=<trackId>`.
- **System playlists:** `https://souxes.com/playlist/system/<id>` → rewrite to `https://souxes.com/embed/system_playlist/<id>`.
- **Alternate hosts:** `share.souxes.com` and legacy `souxes.lovable.app` URLs normalize to `https://souxes.com/embed/...`.
- **Already-embedded URLs:** Incoming `/embed/<entityType>/<id>` URLs can be normalized directly without doubling `/embed/`.

## Pitfalls & Gotchas

- **SPA metadata limitation:** Souxes is a client-rendered SPA, so server-side HTML scraping of `<title>` / `og:title` often returns only the generic site title (`"Souxes — Stream Music, Podcasts & Audiobooks"`). Guard against storing that generic string as a track title.
- **Sizing:** Recommended iframe height is `340px` (minimum `220px`) to prevent clipping on releases and playlists.
- **CSP headers:** Add `https://souxes.com` to `frame-src`.

## Legal & Terms of Service Notes

- Uses Souxes' official `/embed/` player routes.
- Do not hardcode or redistribute backend API keys/tokens extracted from client bundles for metadata scraping; rely on official embed rendering and standard public metadata only.
- Subject to Souxes' Terms of Service and individual creator copyrights.
- *Reminder: This documentation is community-maintained technical guidance and not legal advice.*

## Nightwire implementation notes

The selected item is authoritative for title, artist, duration and lyrics. A release can be an album or a single; its cover is shared by the tracks. Canonicalize a release's track query without discarding the selection. Existing whole-release/playlist methods remain valid.

~~~js
function selectedSouxesEmbed(raw) {
  const u = new URL(raw)
  if (u.protocol !== 'https:' || u.username || u.password || u.port ||
      !['souxes.com','www.souxes.com','share.souxes.com','souxes.lovable.app'].includes(u.hostname))
    return null
  const m = u.pathname.match(/^\/(?:embed\/)?(release|show|book)\/([A-Za-z0-9_-]{1,64})\/?$/)
  const items = [...u.searchParams.getAll('item'), ...u.searchParams.getAll('track')]
  if (items.length !== 1 || !/^[A-Za-z0-9_-]{1,64}$/.test(items[0]) || !m) return null
  const out = new URL('https://souxes.com/embed/' + m[1] + '/' + m[2])
  out.searchParams.set('item', items[0])
  return out.href
}
~~~

Artwork precedence: selected-track cover, parent release cover, then expanded-player cover only if its identity is the selected track. The observed image origin is `https://yixeafrbxojatigjfdmu.supabase.co/storage/v1/render/image/public/cover-images/` (also public object path); restrict to the exact host/path and image MIME, refuse traversal or foreign redirects. Never add a wildcard Supabase origin.

**Timed lyrics discovery (unofficial metadata, not an official API contract).** The HTML shell often has no lyrics. The expanded player exposes a real guest lyrics response, a JSON array with one row containing a `lyrics` string in LRC format. In the permitted guest player context, match the selected UUID and observe only that lyrics response. Nightwire's backend fallback also discovers the public client configuration from first-party JavaScript: the important correction was to consider `link rel="modulepreload"` assets, not just script tags. Follow only bounded first-party module references, never execute downloaded scripts; accept only a provider-published public guest client configuration for its exact approved origin. Never copy or publish keys, replay user credentials, or bypass access denial. Cache configuration briefly and fail closed. If the provider allows this access, the request shape is `/rest/v1/tracks?select=lyrics&id=eq.<selected-track-uuid>` on its established lyrics service. Reject redirects, oversized/malformed results and ambiguous rows. Distinguish empty published lyrics from extraction failure. Existing official iframe remains the playback path; this is separate metadata enrichment, not an audio resolver.

~~~js
function parseLrc(text) {
  return text.split(/\r?\n/).flatMap(line => {
    const stamps = [...line.matchAll(/\[(\d+):(\d{2})(?:\.(\d{1,3}))?\]/g)]
    const label = line.replace(/\[\d+:\d{2}(?:\.\d{1,3})?\]/g, '').trim()
    return stamps.filter(m => Number(m[2]) < 60 && label).map(m => ({
      time: Number(m[1]) * 60 + Number(m[2]) + Number('0.' + (m[3] || '0')),
      text: label
    }))
  }).sort((a,b) => a.time - b.time)
}
function activeLine(lines, seconds) {
  let index = -1
  for (let i = 0; i < lines.length && lines[i].time <= seconds; i++) index = i
  return index
}
~~~

Render via textContent; highlight using actual media time, including seeks. Before the first timestamp highlight nothing; do not invent timing for untimed lyrics. The host confirmed lyrics appeared and highlighted in time on the final Nightwire build. No lyrics text, credential, or new track example is included here.

## Verification & Changelog

- **2026-12-30:** Extracted from `fm-playlist` (official `/embed/` entity routing, `/playlist/system/<id>` rewrite, `?track=` → `?item=` mapping, height sizing, and SPA title caveat).

- **2027-01-01 ? Nightwire follow-up:** extracted from the 14-provider Stable implementation at b1abfc4, including prior focused synthetic lifecycle tests and host-reported live playback retests. Not a new live test of the catalog iframe or every natural end. Distinct desktop-only behavior is noted above; existing method verification dates and examples are unchanged.
