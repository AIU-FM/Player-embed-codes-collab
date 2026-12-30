# Mureka

## Overview & Official Status

Nightwire loads the song-detail page in a dedicated webview and presents a separate now-playing card in the main window. The unofficial `track-card` method describes the portable half of this technique. It has no verified browser iframe or direct audio URL. Here `api-proxy` means your own metadata resolver.

## Embed Methods

### Track card (`track-card`)

```html
<article data-track-id="{id}"><img alt="" hidden><h3></h3><pre></pre></article>
```

Use the [bounded page reader rules](../treblo/README.md#embed-methods) on the canonical public song-detail page. Pass the text of the inline initial-state assignment and the page's og:image. Parse data only. Leave the card empty on a conflicting identity.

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
    cover: /^https:\/\/static-cos\.mureka\.ai\//i.test(image) ? image : ''
  }
}
```

If the verified song has no structured lyrics, look only at visible `.lyrics-wrap .lyrics .line` text on that song, skipping "No lyrics". Keep sidebar text out. See [displaying the track](../udio/README.md#displaying-the-track) for rendering and cue changes.

### How the desktop host starts playback

1. Bind the webview to the current cue and song-detail URL. Keep its provider controls available. A successful card lookup is independent of playback.
2. If the track has no ready audio element, let the user activate the song's Play control once. It can be a div containing a play icon. A synthetic click can do nothing. Surface any consent or login prompts.
3. The player can create an Audio object outside the document. Nightwire tracks those objects from page initialization alongside DOM media. Ignore errored cover videos and wait for actual song playback. See the [desktop state example](../udio/README.md#desktop-playback-state).
4. On timeout, offer retry or manual advance. Release the previous webview on cue changes.

## URL Formats & Edge Cases

Accept `https://www.mureka.ai/song-detail/<id>` or the bare domain. Keep case and numeric IDs intact. The 8 to 64 character bound is an application guard. Ignore tracking parameters.

## Pitfalls & Gotchas

A web page cannot inspect another origin's iframe this way. Never feed the song page or a guessed og:audio value into an audio element. Allow https://static-cos.mureka.ai in img-src for the cover.

## Legal & Terms of Service Notes

Check provider terms before reading public page state or displaying artwork and lyrics separately. Preserve attribution and access controls. This method serves no media.

## Verification & Changelog

- 2026-12-30 - Added the desktop playback sequence and offline metadata example. Experimental, with no live preview.
