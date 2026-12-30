export const REPO_OWNER = "AIU-FM";
export const REPO_NAME = "Player-embed-codes-collab";
export const REPO_FULL_NAME = `${REPO_OWNER}/${REPO_NAME}`;
export const REPO_URL = `https://github.com/${REPO_FULL_NAME}`;
export const PAGES_URL = `https://${REPO_OWNER.toLowerCase()}.github.io/${REPO_NAME}/`;
export const BROKEN_EMBED_ISSUE_URL = `${REPO_URL}/issues/new?template=broken-embed.md`;

export const TEMPLATE_DIR_NAME = "_template";
export const TEMPLATE_SLUG = "example-platform";

export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const DOMAIN_REGEX = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/;
export const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
export const ALLOWED_REGEX_FLAGS = /^[iuv]*$/;

export const CATEGORIES = Object.freeze([
  "ai-music",
  "streaming",
  "audio-hosting",
  "distribution",
  "other"
]);

export const SUPPORTS = Object.freeze(["official", "unofficial"]);

export const STATUSES = Object.freeze(["working", "degraded", "broken", "experimental"]);

export const ENTITY_TYPES = Object.freeze([
  "track",
  "playlist",
  "album",
  "profile",
  "other"
]);

export const MECHANISMS = Object.freeze([
  "iframe",
  "oembed",
  "audio-element",
  "script-widget",
  "api-proxy"
]);

export const PREVIEW_SAFE_MECHANISMS = Object.freeze(["iframe", "audio-element"]);

export const LEGAL_RISKS = Object.freeze(["low", "medium", "high"]);

export const ALLOWED_IFRAME_FEATURES = Object.freeze([
  "autoplay",
  "clipboard-write",
  "encrypted-media",
  "fullscreen",
  "picture-in-picture",
  "web-share"
]);

export const DEFAULT_IFRAME_ALLOW = Object.freeze([
  "autoplay",
  "clipboard-write",
  "encrypted-media",
  "fullscreen",
  "picture-in-picture"
]);

export const ALLOWED_REFERRER_POLICIES = Object.freeze([
  "no-referrer",
  "no-referrer-when-downgrade",
  "origin",
  "origin-when-cross-origin",
  "same-origin",
  "strict-origin",
  "strict-origin-when-cross-origin",
  "unsafe-url"
]);

export const DEFAULT_REFERRER_POLICY = "strict-origin-when-cross-origin";

export const CSP_DIRECTIVES = Object.freeze([
  "frameSrc",
  "mediaSrc",
  "scriptSrc",
  "connectSrc",
  "imgSrc"
]);

export const REQUIRED_README_SECTIONS = Object.freeze([
  "## Overview & Official Status",
  "## Embed Methods",
  "## URL Formats & Edge Cases",
  "## Pitfalls & Gotchas",
  "## Legal & Terms of Service Notes",
  "## Verification & Changelog"
]);
