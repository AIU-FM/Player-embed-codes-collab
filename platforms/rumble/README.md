# Rumble

## Overview & Official Status

Use Rumble’s [official player](https://rumble.support/en/help/rumble-basics-how-to-embed-your-video) for videos. A listener normally pastes a **watch link**. Resolve it with [Rumble’s registered oEmbed endpoint](https://oembed.com/providers.json). An existing embed link can go straight to the iframe method.

## Embed Methods

### Official video discovery (`official-oembed-video`)

Construct the request from the validated `page` capture. For example, [this public watch page](https://rumble.com/v7klmmc-three-sticks-and-an-apple-welsh-new-year-folk-song-calennig-tradition-arden.html) starts with **v7klmmc**. The corresponding player uses **v7if9ou**. Substituting the watch ID into an iframe would select the wrong resource.

~~~js
const endpoint = new URL("https://rumble.com/api/Media/oembed.json");
endpoint.searchParams.set("url", "https://rumble.com/" + page);
~~~

1. Request JSON from the fixed endpoint on your backend. Omit credentials, reject redirects and limit response time and size.
2. Check for a successful JSON response with `type === "video"` and `provider_name === "Rumble.com"`. Use `title`, `author_name`, `thumbnail_url` and `duration` (seconds) when available. Label the author as the uploader unless a performer credit is known.
3. Extract the iframe’s decoded `src` with an inert HTML parser. Check it against the player pattern below. Build a fresh iframe from the captured ID. Never insert the response HTML directly. On failure, offer the original watch page.

### Official video iframe (`official-iframe-video`)

~~~html
<iframe src="https://rumble.com/embed/{id}/" width="100%" height="315"
  loading="lazy" allow="autoplay; fullscreen; picture-in-picture"
  referrerpolicy="strict-origin-when-cross-origin" title="Rumble video player"></iframe>
~~~

## URL Formats & Edge Cases

- The watch matcher accepts `/v…-title.html` and the short `/v…` form. The captured path excludes query parameters such as `e9s`.
- The player matcher accepts `/embed/v…/` and the publisher-prefixed `/embed/u….v…/` form. Preserve the whole captured path segment.
- This standard template drops query options. If you have a monetized player, handle its approved publisher settings separately. Do not copy arbitrary query strings into the player.
- Channel pages, livestream directories and unrecognized paths are outside these patterns.

## Pitfalls & Gotchas

Allow `https://rumble.com` in `frame-src`. Apply a responsive 16:9 container for landscape videos, or use the dimensions from oEmbed. Plan for a user click before playback. Loading the frame alone does not confirm that a video started or ended. Keep manual queue controls available.

## Legal & Terms of Service Notes

Use the player as supplied for public videos where embedding is enabled. Retain its branding, controls and attribution. Review [Rumble’s terms](https://rumble.com/s/terms) before using publisher or monetization features. Check broadcast permissions separately.

## Verification & Changelog

- **2026-12-30** — Both forms of the watch URL returned the same player via oEmbed. The local catalog preview loaded the Ardentara video title in Chrome. The iframe remains experimental pending playback testing. The static preview uses the resolved player URL and skips the backend lookup.
