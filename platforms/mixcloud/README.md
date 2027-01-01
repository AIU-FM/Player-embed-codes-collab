# Mixcloud

## Overview & Official Status

Mixcloud offers an [official widget](https://help.mixcloud.com/hc/en-us/articles/31904550121628-How-to-embed-content-on-other-sites) for audio uploads. These two methods cover individual shows, including DJ sets and podcasts. Choose the iframe for a known public show and oEmbed when you also need station, title or thumbnail information.

## Embed Methods

### Official show iframe (`official-iframe-show`)

~~~html
<iframe width="100%" height="120" loading="lazy"
  src="https://player-widget.mixcloud.com/widget/iframe/?feed=https%3A%2F%2Fwww.mixcloud.com%2F{user}%2F{slug}%2F&amp;hide_cover=1"
  allow="encrypted-media; fullscreen; autoplay; web-share"
  referrerpolicy="strict-origin-when-cross-origin" title="Mixcloud show player"></iframe>
~~~

The feed contains the entire canonical show URL, encoded once. The catalog template already encodes the separators. When constructing the URL with `URLSearchParams`, supply the plain canonical URL. Use a literal `&` in the URL and `&amp;` in HTML.

### Official show discovery (`official-oembed-show`)

The [example episode](https://www.mixcloud.com/mixcloud/how-ableton-was-born-in-berlin-robert-henke-aka-monolake/) advertises a JSON oEmbed endpoint. Use the two matched path segments to build the request.

~~~js
const endpoint = new URL("https://app.mixcloud.com/oembed/");
endpoint.searchParams.set("url", "https://www.mixcloud.com/" + user + "/" + slug + "/");
~~~

Fetch JSON server-side with a timeout and response size limit. Check for `provider_name === "Mixcloud"`, `type === "rich"` and the expected canonical show URL. Read `title`, `author_name` and `thumbnail_url` as metadata. Use the iframe template above instead of injecting provider HTML.

## URL Formats & Edge Cases

- Match a public upload at `https://www.mixcloud.com/<user>/<slug>/`. The pattern handles ASCII letters, numbers, underscores and hyphens. Ignore optional tracking parameters and fragments.
- Profile, post, playlist and genre pages use other routes. A URL match alone cannot prove an upload exists. Use discovery for ambiguous links.
- Keep the complete username and slug, including their case. A slug by itself does not identify the show.

## Pitfalls & Gotchas

- Add `https://player-widget.mixcloud.com` to `frame-src`. The compact 120-pixel widget hides cover art. Keep the player visible.
- For queue integration, the optional [Widget API](https://www.mixcloud.com/developers/widget/) provides asynchronous playback events. Wait for `ready`, handle `ended` and `error` separately, and detach old listeners on a track change. Only that integration needs the additional API script from `https://widget.mixcloud.com`.
- The uploader may be a station. Preserve any separate artist credit. Provide a link back to the show if playback is unavailable.

## Legal & Terms of Service Notes

Follow the [Mixcloud Terms of Use](https://www.mixcloud.com/terms/). Keep the official widget and respect Mixcloud’s playback restrictions. Confirm separate rights for any rebroadcast.

## Nightwire implementation notes

Use the official widget JS API and keep the full show key (/user/slug/) as cue identity. The widget reports play/pause/progress/buffering/ended; advance only on ended for the identified show after playback. Unlike SoundCloud, progression values are seconds. Check whether volume is supported before calling it.

The corresponding wire protocol exchanges JSON messages: the parent sends {type:"getApi"}; the widget responds with mixcloud:"playerWidget", type:"api" and advertised methods. Calls use {type:"method",data:{methodId,methodName,args}}; match the getCurrentKey methodResponse by methodId. Accept events only from the current widget window and exact player-widget.mixcloud.com origin. Prefer the official SDK rather than copying an undocumented transport contract.

Mixcloud oEmbed supplies title, author and thumbnail. Verify the feed in the returned iframe address against the selected show; do not inject its HTML. Lyrics are not assumed. Nightwire's clean track card and widget control are independent; normal browser embedding requirements remain applicable.

## Verification & Changelog

- **2026-12-30** — The official Mixcloud podcast example returned a rich oEmbed response. The local catalog preview loaded the episode title, station, duration and play control in Chrome. Audio and Widget API events remain untested.

- **2027-01-01 ? Nightwire follow-up:** extracted from the 14-provider Stable implementation at b1abfc4, including prior focused synthetic lifecycle tests and host-reported live playback retests. Not a new live test of the catalog iframe or every natural end. Distinct desktop-only behavior is noted above; existing method verification dates and examples are unchanged.
