import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { execFileSync } from "node:child_process";
import { buildArtifacts, parseBuildArgs } from "../build.mjs";

const VALID_README = `# Platform

## Overview & Official Status

Overview.

## Embed Methods

Methods.

## URL Formats & Edge Cases

Formats.

## Pitfalls & Gotchas

Gotchas.

## Legal & Terms of Service Notes

Legal notes.

## Verification & Changelog

- 2026-12-30: Verified.
`;

const ROOT_README_WITH_MARKERS = `# Player Embed Codes Collab

Intro text.

## Supported Platforms

<!-- PLATFORMS_TABLE:START -->
stale placeholder
<!-- PLATFORMS_TABLE:END -->

Footer text.
`;

function makePlatform(slug, name, domain, extraMethods = []) {
  return {
    slug,
    name,
    homepage: `https://${domain}`,
    category: "ai-music",
    domains: [domain],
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
            regex: `^https://${domain.replace(".", "\\.")}/track/(?<id>[a-z0-9-]+)$`,
            flags: "i"
          }
        ],
        embed: {
          srcTemplate: `https://${domain}/embed/{id}`,
          htmlTemplate: `<iframe src="https://${domain}/embed/{id}" width="100%" height="152" loading="lazy" title="${name}"></iframe>`,
          defaultWidth: "100%",
          defaultHeight: "152",
          requiresServer: false
        },
        examples: {
          valid: [
            {
              url: `https://${domain}/track/demo-1`,
              expectedParams: { id: "demo-1" },
              expectedEmbedSrc: `https://${domain}/embed/demo-1`,
              label: "Demo Track",
              livePreview: true
            }
          ],
          invalid: [
            {
              url: `https://${domain}/about`,
              reason: "Not a track"
            }
          ]
        },
        legal: {
          risk: "low",
          summary: "Official embed provided by the platform."
        },
        gotchas: ["Private tracks return 404."]
      },
      ...extraMethods
    ]
  };
}

function createFixtureRepo(t, { platforms = {}, rootReadme = ROOT_README_WITH_MARKERS } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "embed-build-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));

  const platformsDir = path.join(root, "platforms");
  fs.mkdirSync(path.join(platformsDir, "_template"), { recursive: true });
  fs.mkdirSync(path.join(root, "preview"), { recursive: true });

  fs.writeFileSync(
    path.join(platformsDir, "_template", "platform.json"),
    JSON.stringify(makePlatform("example-platform", "Example", "example.test"), null, 2)
  );
  fs.writeFileSync(path.join(platformsDir, "_template", "README.md"), VALID_README);
  fs.writeFileSync(
    path.join(platformsDir, "index.json"),
    JSON.stringify({ schemaVersion: 1, repository: "AIU-FM/Player-embed-codes-collab", platforms: [] }, null, 2) + "\n"
  );
  fs.writeFileSync(path.join(root, "README.md"), rootReadme);

  for (const [slug, data] of Object.entries(platforms)) {
    const dir = path.join(platformsDir, slug);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "platform.json"), JSON.stringify(data, null, 2));
    fs.writeFileSync(path.join(dir, "README.md"), VALID_README);
  }

  return root;
}

test("builds empty registry.json, empty platforms/index.json, and empty-state README table when only _template exists", (t) => {
  const root = createFixtureRepo(t);
  const res = buildArtifacts(root);

  assert.equal(res.platformCount, 0);
  const registry = JSON.parse(fs.readFileSync(path.join(root, "preview", "registry.json"), "utf8"));
  assert.equal(registry.repository, "AIU-FM/Player-embed-codes-collab");
  assert.equal(registry.repoUrl, "https://github.com/AIU-FM/Player-embed-codes-collab");
  assert.equal(registry.pagesUrl, "https://aiu-fm.github.io/Player-embed-codes-collab/");
  assert.deepEqual(registry.platforms, []);

  const index = JSON.parse(fs.readFileSync(path.join(root, "platforms", "index.json"), "utf8"));
  assert.deepEqual(index.platforms, []);

  const readme = fs.readFileSync(path.join(root, "README.md"), "utf8");
  assert.match(readme, /No platforms added yet/i);
  assert.match(readme, /agent-guides\/contribute-from-repo\.md/);
});

test("bundles multiple platforms sorted alphabetically by slug, excludes _template, and pre-renders previewExamples", (t) => {
  const root = createFixtureRepo(t, {
    platforms: {
      "zeta-beats": makePlatform("zeta-beats", "Zeta Beats", "zetabeats.example"),
      "alpha-synth": makePlatform("alpha-synth", "Alpha Synth", "alphasynth.example")
    }
  });

  const res = buildArtifacts(root);
  assert.equal(res.platformCount, 2);

  const registry = JSON.parse(fs.readFileSync(path.join(root, "preview", "registry.json"), "utf8"));
  assert.deepEqual(
    registry.platforms.map((p) => p.slug),
    ["alpha-synth", "zeta-beats"]
  );
  assert.equal(
    registry.platforms[0].readmeUrl,
    "https://github.com/AIU-FM/Player-embed-codes-collab/blob/main/platforms/alpha-synth/README.md"
  );
  assert.equal(registry.platforms[0].methods[0].previewExamples.length, 1);
  assert.equal(
    registry.platforms[0].methods[0].previewExamples[0].embedSrc,
    "https://alphasynth.example/embed/demo-1"
  );
  assert.match(
    registry.platforms[0].methods[0].previewExamples[0].renderedHtml,
    /https:\/\/alphasynth\.example\/embed\/demo-1/
  );

  const index = JSON.parse(fs.readFileSync(path.join(root, "platforms", "index.json"), "utf8"));
  assert.deepEqual(
    index.platforms.map((p) => p.slug),
    ["alpha-synth", "zeta-beats"]
  );
  assert.equal(index.platforms[0].definitionPath, "platforms/alpha-synth/platform.json");
  assert.equal(index.platforms[0].readmePath, "platforms/alpha-synth/README.md");

  const readme = fs.readFileSync(path.join(root, "README.md"), "utf8");
  assert.match(readme, /\| \[Alpha Synth\]\(platforms\/alpha-synth\/README\.md\) \|/);
  assert.match(readme, /\| \[Zeta Beats\]\(platforms\/zeta-beats\/README\.md\) \|/);
});

test("with previewOnly: true writes only preview/registry.json without modifying platforms/index.json or README.md", (t) => {
  const root = createFixtureRepo(t, {
    platforms: {
      "alpha-synth": makePlatform("alpha-synth", "Alpha Synth", "alphasynth.example")
    }
  });
  const readmeBefore = fs.readFileSync(path.join(root, "README.md"), "utf8");
  const indexBefore = fs.readFileSync(path.join(root, "platforms", "index.json"), "utf8");

  const res = buildArtifacts(root, { previewOnly: true });
  assert.equal(res.readmeUpdated, false);
  assert.equal(fs.existsSync(path.join(root, "preview", "registry.json")), true);
  assert.equal(fs.readFileSync(path.join(root, "README.md"), "utf8"), readmeBefore);
  assert.equal(fs.readFileSync(path.join(root, "platforms", "index.json"), "utf8"), indexBefore);
});

test("with catalogOnly: true updates platforms/index.json and README.md without writing preview/registry.json", (t) => {
  const root = createFixtureRepo(t, {
    platforms: {
      "alpha-synth": makePlatform("alpha-synth", "Alpha Synth", "alphasynth.example")
    }
  });

  const res = buildArtifacts(root, { catalogOnly: true });
  assert.equal(res.readmeUpdated, true);
  assert.equal(fs.existsSync(path.join(root, "preview", "registry.json")), false);
  const index = JSON.parse(fs.readFileSync(path.join(root, "platforms", "index.json"), "utf8"));
  assert.equal(index.platforms.length, 1);
  assert.match(fs.readFileSync(path.join(root, "README.md"), "utf8"), /Alpha Synth/);
});

test("is deterministic across repeated runs (byte-identical outputs)", (t) => {
  const root = createFixtureRepo(t, {
    platforms: {
      "alpha-synth": makePlatform("alpha-synth", "Alpha Synth", "alphasynth.example")
    }
  });

  buildArtifacts(root);
  const index1 = fs.readFileSync(path.join(root, "platforms", "index.json"), "utf8");
  const readme1 = fs.readFileSync(path.join(root, "README.md"), "utf8");
  const reg1 = fs.readFileSync(path.join(root, "preview", "registry.json"), "utf8");

  buildArtifacts(root);
  assert.equal(fs.readFileSync(path.join(root, "platforms", "index.json"), "utf8"), index1);
  assert.equal(fs.readFileSync(path.join(root, "README.md"), "utf8"), readme1);
  assert.equal(fs.readFileSync(path.join(root, "preview", "registry.json"), "utf8"), reg1);
});

test("fails clearly when README.md is missing PLATFORMS_TABLE markers in catalog mode", (t) => {
  const root = createFixtureRepo(t, { rootReadme: "# Missing markers\n" });
  assert.throws(() => buildArtifacts(root, { catalogOnly: true }), /PLATFORMS_TABLE/);
});

test("checkMarkers verifies README markers without modifying files and fails when missing", (t) => {
  const goodRoot = createFixtureRepo(t);
  const readmeBefore = fs.readFileSync(path.join(goodRoot, "README.md"), "utf8");
  const indexBefore = fs.readFileSync(path.join(goodRoot, "platforms", "index.json"), "utf8");

  const res = buildArtifacts(goodRoot, { checkMarkers: true });
  assert.equal(res.readmeUpdated, false);
  assert.equal(fs.existsSync(path.join(goodRoot, "preview", "registry.json")), false);
  assert.equal(fs.readFileSync(path.join(goodRoot, "README.md"), "utf8"), readmeBefore);
  assert.equal(fs.readFileSync(path.join(goodRoot, "platforms", "index.json"), "utf8"), indexBefore);

  const badRoot = createFixtureRepo(t, { rootReadme: "# Missing markers\n" });
  assert.throws(() => buildArtifacts(badRoot, { checkMarkers: true }), /PLATFORMS_TABLE/);
});

test("rejects unknown CLI flags instead of silently running full build", (t) => {
  assert.throws(() => parseBuildArgs(["--preview"]), /unknown.*flag|--preview/i);
  assert.throws(
    () => parseBuildArgs(["--preview-only", "--catalog-only"]),
    /combine/i
  );

  const root = createFixtureRepo(t);
  const scriptPath = path.resolve(import.meta.dirname, "../build.mjs");
  assert.throws(
    () => execFileSync(process.execPath, [scriptPath, "--preview"], { cwd: root, stdio: "pipe" }),
    (err) => err.status === 1
  );
  assert.equal(fs.existsSync(path.join(root, "preview", "registry.json")), false);
});
