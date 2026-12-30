import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { validateRepository } from "../validate.mjs";
import { renderSrcTemplate } from "../lib/template.mjs";

const VALID_README = `# Test Platform

## Overview & Official Status

Test platform offers an official embed widget.

## Embed Methods

Use the official iframe embed snippet.

## URL Formats & Edge Cases

Standard track URLs are supported.

## Pitfalls & Gotchas

Private tracks cannot be embedded.

## Legal & Terms of Service Notes

Official embed method documented in platform Terms of Service.

## Verification & Changelog

- 2026-12-30: Verified live.
`;

function makePlatform(overrides = {}) {
  return {
    slug: "test-music",
    name: "Test Music",
    homepage: "https://testmusic.example",
    category: "ai-music",
    domains: ["testmusic.example"],
    methods: [
      {
        id: "official-iframe-track",
        label: "Official Track Iframe",
        support: "official",
        status: "working",
        lastVerified: "2026-12-30",
        entityTypes: ["track"],
        mechanism: "iframe",
        renderableInPreview: true,
        urlPatterns: [
          {
            regex: "^https://testmusic\\.example/track/(?<id>[a-z0-9-]+)(?:[/?#].*)?$",
            flags: "i",
            notes: "Canonical track URL"
          }
        ],
        embed: {
          srcTemplate: "https://testmusic.example/embed/{id}",
          htmlTemplate:
            '<iframe src="https://testmusic.example/embed/{id}" width="100%" height="152" loading="lazy" title="Test Music"></iframe>',
          defaultWidth: "100%",
          defaultHeight: "152",
          iframeAllow: ["autoplay", "encrypted-media"],
          referrerPolicy: "strict-origin-when-cross-origin",
          requiresServer: false
        },
        csp: {
          frameSrc: ["https://testmusic.example"]
        },
        examples: {
          valid: [
            {
              url: "https://testmusic.example/track/song-1",
              expectedParams: { id: "song-1" },
              expectedEmbedSrc: "https://testmusic.example/embed/song-1",
              label: "Demo 1",
              livePreview: true
            },
            {
              url: "https://testmusic.example/track/song-2?utm=share",
              expectedParams: { id: "song-2" },
              expectedEmbedSrc: "https://testmusic.example/embed/song-2",
              label: "Demo 2"
            }
          ],
          invalid: [
            {
              url: "https://testmusic.example/about",
              reason: "About page is not a track"
            }
          ]
        },
        legal: {
          risk: "low",
          summary: "Official embed provided by the platform under standard Terms of Service."
        },
        gotchas: ["Private tracks return 404."]
      }
    ],
    ...overrides
  };
}

function createTempRepo(t, platforms = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "embed-validate-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));

  const platformsDir = path.join(root, "platforms");
  fs.mkdirSync(platformsDir, { recursive: true });

  // Copy real _template by default
  const templateDir = path.join(platformsDir, "_template");
  fs.mkdirSync(templateDir, { recursive: true });
  fs.writeFileSync(
    path.join(templateDir, "platform.json"),
    JSON.stringify(makePlatform({ slug: "example-platform", domains: ["example-music.test"] }), null, 2)
  );
  fs.writeFileSync(path.join(templateDir, "README.md"), VALID_README);
  fs.writeFileSync(
    path.join(platformsDir, "index.json"),
    JSON.stringify({ schemaVersion: 1, repository: "AIU-FM/Player-embed-codes-collab", platforms: [] })
  );

  for (const [dirName, entry] of Object.entries(platforms)) {
    const dir = path.join(platformsDir, dirName);
    fs.mkdirSync(dir, { recursive: true });
    if (entry.platform !== undefined) {
      fs.writeFileSync(
        path.join(dir, "platform.json"),
        typeof entry.platform === "string" ? entry.platform : JSON.stringify(entry.platform, null, 2)
      );
    }
    if (entry.readme !== undefined) {
      fs.writeFileSync(path.join(dir, "README.md"), entry.readme);
    }
  }

  return root;
}

test("passes on repository with empty platforms/ (only _template/ and index.json)", (t) => {
  const root = createTempRepo(t);
  const result = validateRepository(root);
  assert.equal(result.ok, true, result.errors.join("\n"));
  assert.equal(result.platformCount, 0);
  assert.equal(result.templateChecked, true);
});

test("passes on a valid real platform alongside _template/ and ignores dotfiles", (t) => {
  const root = createTempRepo(t, {
    "test-music": { platform: makePlatform(), readme: VALID_README }
  });
  fs.writeFileSync(path.join(root, "platforms", ".DS_Store"), "junk");
  const result = validateRepository(root);
  assert.equal(result.ok, true, result.errors.join("\n"));
  assert.equal(result.platformCount, 1);
});

test("fails when a platform directory is missing platform.json or README.md or unexpected file exists", (t) => {
  const root = createTempRepo(t, {
    "missing-readme": { platform: makePlatform({ slug: "missing-readme" }) },
    "missing-json": { readme: VALID_README }
  });
  fs.writeFileSync(path.join(root, "platforms", "stray.txt"), "oops");
  const result = validateRepository(root);
  assert.equal(result.ok, false);
  assert.match(result.errors.join("\n"), /missing-readme.*README\.md/i);
  assert.match(result.errors.join("\n"), /missing-json.*platform\.json/i);
  assert.match(result.errors.join("\n"), /stray\.txt/i);
});

test("fails when directory name does not match platform.json slug", (t) => {
  const root = createTempRepo(t, {
    "wrong-folder": { platform: makePlatform({ slug: "actual-slug" }), readme: VALID_README }
  });
  const result = validateRepository(root);
  assert.equal(result.ok, false);
  assert.match(result.errors.join("\n"), /slug.*wrong-folder/i);
});

test("fails when two real platforms claim the same domain (case-insensitive)", (t) => {
  const root = createTempRepo(t, {
    "platform-a": {
      platform: makePlatform({ slug: "platform-a", domains: ["shared.example"] }),
      readme: VALID_README
    },
    "platform-b": {
      platform: makePlatform({ slug: "platform-b", domains: ["shared.example"] }),
      readme: VALID_README
    }
  });
  const result = validateRepository(root);
  assert.equal(result.ok, false);
  assert.match(result.errors.join("\n"), /duplicate domain.*shared\.example/i);
});

test("fails when official method appears after unofficial method or method IDs collide", (t) => {
  const p = makePlatform();
  const unofficial = structuredClone(p.methods[0]);
  unofficial.id = "unofficial-first";
  unofficial.support = "unofficial";
  unofficial.legal = {
    risk: "high",
    summary: "Unofficial scraping workaround that may violate Terms of Service."
  };
  const officialDup = structuredClone(p.methods[0]);
  officialDup.id = "unofficial-first";
  p.methods = [unofficial, officialDup];

  const root = createTempRepo(t, { "test-music": { platform: p, readme: VALID_README } });
  const result = validateRepository(root);
  assert.equal(result.ok, false);
  assert.match(result.errors.join("\n"), /official.*before.*unofficial/i);
  assert.match(result.errors.join("\n"), /duplicate method id/i);
});

test("fails when regex has invalid syntax or stateful g/y flags", (t) => {
  const p = makePlatform();
  p.methods[0].urlPatterns = [
    { regex: "^https://testmusic\\.example/track/(?<id>[a-z0-9-]+)$", flags: "gi" },
    { regex: "^https://testmusic\\.example/([broken", flags: "" }
  ];
  const root = createTempRepo(t, { "test-music": { platform: p, readme: VALID_README } });
  const result = validateRepository(root);
  assert.equal(result.ok, false);
  assert.match(result.errors.join("\n"), /flag/i);
  assert.match(result.errors.join("\n"), /invalid regex/i);
});

test("fails when valid example does not match, extracts wrong params, or mismatches expectedEmbedSrc", (t) => {
  const p = makePlatform();
  p.methods[0].examples.valid = [
    {
      url: "https://other.example/track/123",
      expectedParams: { id: "123" },
      livePreview: true
    },
    {
      url: "https://testmusic.example/track/song-1",
      expectedParams: { id: "wrong-id" },
      expectedEmbedSrc: "https://testmusic.example/embed/nope"
    }
  ];
  const root = createTempRepo(t, { "test-music": { platform: p, readme: VALID_README } });
  const result = validateRepository(root);
  assert.equal(result.ok, false);
  assert.match(result.errors.join("\n"), /did not match/i);
  assert.match(result.errors.join("\n"), /expectedParams/i);
  assert.match(result.errors.join("\n"), /expectedEmbedSrc/i);
});

test("fails when an invalid example URL falsely matches a urlPattern", (t) => {
  const p = makePlatform();
  p.methods[0].examples.invalid = [
    {
      url: "https://testmusic.example/track/accidentally-valid",
      reason: "Should not match"
    }
  ];
  const root = createTempRepo(t, { "test-music": { platform: p, readme: VALID_README } });
  const result = validateRepository(root);
  assert.equal(result.ok, false);
  assert.match(result.errors.join("\n"), /invalid example.*matched/i);
});

test("renderSrcTemplate rejects unresolved placeholders and non-HTTPS URLs", () => {
  const missing = renderSrcTemplate("https://test.example/embed/{id}/{missing}", { id: "abc" });
  assert.equal(missing.ok, false);
  assert.match(missing.error, /missing/i);

  const nonHttps = renderSrcTemplate("http://test.example/embed/{id}", { id: "abc" });
  assert.equal(nonHttps.ok, false);
  assert.match(nonHttps.error, /https/i);

  const jsProto = renderSrcTemplate("javascript:alert({id})", { id: "1" });
  assert.equal(jsProto.ok, false);

  const injected = renderSrcTemplate("https://test.example/embed/{id}", { id: "abc def" });
  assert.equal(injected.ok, false);

  const good = renderSrcTemplate("https://test.example/embed/{id}", { id: "abc-123" });
  assert.deepEqual(good, { ok: true, url: "https://test.example/embed/abc-123" });
});

test("fails when renderableInPreview violates safety rules or iframeAllow/referrerPolicy are disallowed", (t) => {
  const p = makePlatform();
  p.methods[0].status = "broken";
  p.methods[0].embed.iframeAllow = ["autoplay", "microphone"];
  p.methods[0].embed.referrerPolicy = "bogus-policy";
  p.methods[0].examples.valid[0].livePreview = false;

  const root = createTempRepo(t, { "test-music": { platform: p, readme: VALID_README } });
  const result = validateRepository(root);
  assert.equal(result.ok, false);
  const combined = result.errors.join("\n");
  assert.match(combined, /broken/i);
  assert.match(combined, /livePreview/i);
  assert.match(combined, /iframeAllow.*microphone/i);
  assert.match(combined, /referrerPolicy/i);
});

test("fails when unofficial method has low legal risk, short summary, or empty gotchas", (t) => {
  const p = makePlatform();
  p.methods[0].support = "unofficial";
  p.methods[0].legal = { risk: "low", summary: "Too short" };
  p.methods[0].gotchas = [];

  const root = createTempRepo(t, { "test-music": { platform: p, readme: VALID_README } });
  const result = validateRepository(root);
  assert.equal(result.ok, false);
  const combined = result.errors.join("\n");
  assert.match(combined, /legal\.risk/i);
  assert.match(combined, /legal\.summary/i);
  assert.match(combined, /gotchas/i);
});

test("fails when README.md is missing a required heading or has an empty section body", (t) => {
  const emptySectionReadme = `# Test Platform

## Overview & Official Status

Has content.

## Embed Methods

## URL Formats & Edge Cases

Has content.

## Pitfalls & Gotchas

Has content.

## Legal & Terms of Service Notes

Has content.
`;
  const root = createTempRepo(t, {
    "test-music": { platform: makePlatform(), readme: emptySectionReadme }
  });
  const result = validateRepository(root);
  assert.equal(result.ok, false);
  const combined = result.errors.join("\n");
  assert.match(combined, /## Embed Methods.*empty/i);
  assert.match(combined, /missing.*## Verification & Changelog/i);
});

test("fails when iframe htmlTemplate contains script tag or srcTemplate uses non-https scheme", (t) => {
  const p = makePlatform();
  p.methods[0].embed.srcTemplate = "http://testmusic.example/embed/{id}";
  p.methods[0].embed.htmlTemplate = '<iframe src="https://x"></iframe><script>alert(1)</script>';
  const root = createTempRepo(t, { "test-music": { platform: p, readme: VALID_README } });
  const result = validateRepository(root);
  assert.equal(result.ok, false);
  const combined = result.errors.join("\n");
  assert.match(combined, /https/i);
  assert.match(combined, /<script/i);
});
