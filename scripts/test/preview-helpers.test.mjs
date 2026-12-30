import test from "node:test";
import assert from "node:assert/strict";

import {
  buildBrokenIssueUrl,
  filterPlatforms,
  getMethodBadges,
  resolveIframeAllow,
  resolveReferrerPolicy,
  validatePreviewUrl
} from "../../preview/helpers.mjs";

const SAMPLE_PLATFORMS = [
  {
    slug: "suno",
    name: "Suno",
    domains: ["suno.com", "suno.ai"],
    methods: [
      { id: "official-iframe", support: "official", status: "working" },
      { id: "unofficial-audio", support: "unofficial", status: "experimental" }
    ]
  },
  {
    slug: "broken-host",
    name: "Broken Host",
    domains: ["broken.example"],
    methods: [{ id: "unofficial-scrape", support: "unofficial", status: "broken" }]
  }
];

test("filterPlatforms matches by name, slug, or domain and filters by support and status", () => {
  const byDomain = filterPlatforms(SAMPLE_PLATFORMS, { query: "SUNO.AI", support: "all", status: "all" });
  assert.equal(byDomain.length, 1);
  assert.equal(byDomain[0].slug, "suno");

  const officialOnly = filterPlatforms(SAMPLE_PLATFORMS, { query: "", support: "official", status: "all" });
  assert.equal(officialOnly.length, 1);
  assert.deepEqual(
    officialOnly[0].methods.map((m) => m.id),
    ["official-iframe"]
  );

  const brokenOnly = filterPlatforms(SAMPLE_PLATFORMS, { query: "", support: "all", status: "broken" });
  assert.equal(brokenOnly.length, 1);
  assert.equal(brokenOnly[0].slug, "broken-host");

  const noMatch = filterPlatforms(SAMPLE_PLATFORMS, { query: "nonexistent", support: "all", status: "all" });
  assert.equal(noMatch.length, 0);
});

test("validatePreviewUrl accepts valid https URLs and rejects http, javascript, data, and unresolved placeholders", () => {
  assert.equal(validatePreviewUrl("https://suno.com/embed/12345"), true);
  assert.equal(validatePreviewUrl("http://suno.com/embed/12345"), false);
  assert.equal(validatePreviewUrl("javascript:alert(1)"), false);
  assert.equal(validatePreviewUrl("data:text/html,<h1>hi</h1>"), false);
  assert.equal(validatePreviewUrl("https://suno.com/embed/{id}"), false);
  assert.equal(validatePreviewUrl("https://suno.com/embed/{id"), false);
  assert.equal(validatePreviewUrl("https://suno.com/embed/123}"), false);
  assert.equal(validatePreviewUrl(""), false);
});

test("getMethodBadges includes support, status, mechanism, entityTypes, and verified date", () => {
  const badges = getMethodBadges({
    support: "official",
    status: "working",
    mechanism: "iframe",
    entityTypes: ["track", "playlist"],
    lastVerified: "2026-12-30"
  });
  const texts = badges.map((b) => b.text);
  assert.deepEqual(texts, [
    "official",
    "working",
    "iframe",
    "track",
    "playlist",
    "verified 2026-12-30"
  ]);
});

test("resolveIframeAllow filters against safe allowlist and falls back to default", () => {
  assert.equal(
    resolveIframeAllow(["autoplay", "encrypted-media", "camera", "microphone"]),
    "autoplay; encrypted-media"
  );
  assert.equal(
    resolveIframeAllow(undefined),
    "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
  );
  assert.equal(
    resolveIframeAllow(["camera"]),
    "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
  );
});

test("resolveReferrerPolicy validates policy and falls back to strict-origin-when-cross-origin", () => {
  assert.equal(resolveReferrerPolicy("no-referrer"), "no-referrer");
  assert.equal(resolveReferrerPolicy("invalid-value"), "strict-origin-when-cross-origin");
  assert.equal(resolveReferrerPolicy(undefined), "strict-origin-when-cross-origin");
});

test("buildBrokenIssueUrl pre-fills title with platform name and method ID", () => {
  const url = buildBrokenIssueUrl(
    "https://github.com/AIU-FM/Player-embed-codes-collab/issues/new?template=broken-embed.md",
    { slug: "suno", name: "Suno" },
    { id: "official-iframe" }
  );
  const parsed = new URL(url);
  assert.equal(parsed.searchParams.get("template"), "broken-embed.md");
  assert.match(parsed.searchParams.get("title") ?? "", /Suno.*official-iframe/);
});
