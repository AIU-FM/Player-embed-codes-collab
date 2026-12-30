import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

import {
  BROKEN_EMBED_ISSUE_URL,
  PAGES_URL,
  REPO_FULL_NAME,
  REPO_URL,
  TEMPLATE_DIR_NAME
} from "./lib/constants.mjs";
import { renderHtmlTemplate, renderSrcTemplate } from "./lib/template.mjs";
import { validateRepository } from "./validate.mjs";

const TABLE_START_MARKER = "<!-- PLATFORMS_TABLE:START -->";
const TABLE_END_MARKER = "<!-- PLATFORMS_TABLE:END -->";

function loadPlatforms(rootDir) {
  const platformsDir = path.join(rootDir, "platforms");
  const entries = fs
    .readdirSync(platformsDir, { withFileTypes: true })
    .filter(
      (entry) =>
        entry.isDirectory() &&
        !entry.name.startsWith(".") &&
        entry.name !== TEMPLATE_DIR_NAME
    )
    .sort((a, b) => a.name.localeCompare(b.name));

  return entries.map((entry) => {
    const filePath = path.join(platformsDir, entry.name, "platform.json");
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  });
}

function buildPreviewRegistry(platforms) {
  return {
    schemaVersion: 1,
    repository: REPO_FULL_NAME,
    repoUrl: REPO_URL,
    pagesUrl: PAGES_URL,
    brokenEmbedIssueUrl: BROKEN_EMBED_ISSUE_URL,
    platforms: platforms.map((platform) => {
      const { $schema: _ignored, ...rest } = platform;
      return {
        ...rest,
        readmeUrl: `${REPO_URL}/blob/main/platforms/${platform.slug}/README.md`,
        definitionUrl: `${REPO_URL}/blob/main/platforms/${platform.slug}/platform.json`,
        methods: platform.methods.map((method) => {
          const previewExamples = [];
          if (method.renderableInPreview && method.embed?.srcTemplate) {
            for (const ex of method.examples.valid) {
              if (ex.livePreview === true) {
                const rendered = renderSrcTemplate(method.embed.srcTemplate, ex.expectedParams);
                if (rendered.ok) {
                  previewExamples.push({
                    label: ex.label ?? ex.url,
                    url: ex.url,
                    embedSrc: rendered.url,
                    renderedHtml: renderHtmlTemplate(method.embed.htmlTemplate, ex.expectedParams)
                  });
                }
              }
            }
          }
          return {
            ...method,
            previewExamples
          };
        })
      };
    })
  };
}

function buildCompactIndex(platforms) {
  return {
    schemaVersion: 1,
    repository: REPO_FULL_NAME,
    platforms: platforms.map((platform) => ({
      slug: platform.slug,
      name: platform.name,
      category: platform.category,
      domains: platform.domains,
      definitionPath: `platforms/${platform.slug}/platform.json`,
      readmePath: `platforms/${platform.slug}/README.md`,
      methods: platform.methods.map((method) => ({
        id: method.id,
        label: method.label,
        support: method.support,
        status: method.status,
        mechanism: method.mechanism,
        entityTypes: method.entityTypes,
        lastVerified: method.lastVerified,
        legalRisk: method.legal.risk,
        requiresServer: method.embed.requiresServer
      }))
    }))
  };
}

function formatPlatformTable(platforms) {
  if (platforms.length === 0) {
    return "_No platforms added yet. Be the first to contribute using [`agent-guides/contribute-from-repo.md`](agent-guides/contribute-from-repo.md) and [`platforms/_template/`](platforms/_template/)._";
  }

  const rows = [
    "| Platform | Category | Methods | Status | Last Verified | Docs |",
    "| --- | --- | --- | --- | --- | --- |"
  ];

  for (const platform of platforms) {
    const officialCount = platform.methods.filter((m) => m.support === "official").length;
    const unofficialCount = platform.methods.filter((m) => m.support === "unofficial").length;
    const methodSummaryParts = [];
    if (officialCount > 0) methodSummaryParts.push(`${officialCount} official`);
    if (unofficialCount > 0) methodSummaryParts.push(`${unofficialCount} unofficial`);

    const statuses = [...new Set(platform.methods.map((m) => m.status))].join(", ");
    const latestVerified = platform.methods
      .map((m) => m.lastVerified)
      .sort()
      .at(-1);

    rows.push(
      `| [${platform.name}](platforms/${platform.slug}/README.md) | \`${platform.category}\` | ${methodSummaryParts.join(", ")} | ${statuses} | ${latestVerified} | [JSON](platforms/${platform.slug}/platform.json) · [Guide](platforms/${platform.slug}/README.md) |`
    );
  }

  return rows.join("\n");
}

const ALLOWED_CLI_FLAGS = new Set(["--preview-only", "--catalog-only", "--check-markers"]);

/**
 * Parse and validate CLI arguments for scripts/build.mjs.
 *
 * @param {string[]} argv
 * @returns {{ previewOnly: boolean, catalogOnly: boolean, checkMarkers: boolean }}
 */
export function parseBuildArgs(argv) {
  for (const arg of argv) {
    if (!ALLOWED_CLI_FLAGS.has(arg)) {
      throw new Error(
        `Unknown CLI flag "${arg}". Allowed flags: ${[...ALLOWED_CLI_FLAGS].join(", ")}.`
      );
    }
  }
  const args = new Set(argv);
  const previewOnly = args.has("--preview-only");
  const catalogOnly = args.has("--catalog-only");
  const checkMarkers = args.has("--check-markers");

  const activeCount = [previewOnly, catalogOnly, checkMarkers].filter(Boolean).length;
  if (activeCount > 1) {
    throw new Error("Cannot combine --preview-only, --catalog-only, and --check-markers.");
  }

  return { previewOnly, catalogOnly, checkMarkers };
}

function assertReadmeMarkers(rootDir) {
  const readmePath = path.join(rootDir, "README.md");
  if (!fs.existsSync(readmePath)) {
    throw new Error(`Cannot check platform table markers: missing README.md at ${readmePath}`);
  }
  const content = fs.readFileSync(readmePath, "utf8");
  const startIdx = content.indexOf(TABLE_START_MARKER);
  const endIdx = content.indexOf(TABLE_END_MARKER);

  if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) {
    throw new Error(
      `README.md is missing valid ${TABLE_START_MARKER} ... ${TABLE_END_MARKER} markers.`
    );
  }
  return { readmePath, content, startIdx, endIdx };
}

function updateReadmeTable(rootDir, platforms) {
  const { readmePath, content, startIdx, endIdx } = assertReadmeMarkers(rootDir);

  const before = content.slice(0, startIdx + TABLE_START_MARKER.length);
  const after = content.slice(endIdx);
  const tableBlock = `\n${formatPlatformTable(platforms)}\n`;
  const updated = `${before}${tableBlock}${after}`;

  fs.writeFileSync(readmePath, updated, "utf8");
  return true;
}

/**
 * Validate and build preview/registry.json, platforms/index.json, and the README catalog table.
 *
 * @param {string} rootDir
 * @param {{ previewOnly?: boolean, catalogOnly?: boolean, checkMarkers?: boolean }} [options]
 */
export function buildArtifacts(rootDir, options = {}) {
  const { previewOnly = false, catalogOnly = false, checkMarkers = false } = options;
  const activeCount = [previewOnly, catalogOnly, checkMarkers].filter(Boolean).length;
  if (activeCount > 1) {
    throw new Error("Cannot combine --preview-only, --catalog-only, and --check-markers.");
  }

  const validation = validateRepository(rootDir);
  if (!validation.ok) {
    throw new Error(
      `Refusing to build invalid repository:\n${validation.errors.map((e) => `  - ${e}`).join("\n")}`
    );
  }

  const platforms = loadPlatforms(rootDir);
  const result = {
    platformCount: platforms.length,
    previewPath: undefined,
    indexPath: undefined,
    readmeUpdated: false
  };

  if (checkMarkers) {
    assertReadmeMarkers(rootDir);
    return result;
  }

  if (!catalogOnly) {
    const previewDir = path.join(rootDir, "preview");
    fs.mkdirSync(previewDir, { recursive: true });
    const previewPath = path.join(previewDir, "registry.json");
    const registry = buildPreviewRegistry(platforms);
    fs.writeFileSync(previewPath, `${JSON.stringify(registry, null, 2)}\n`, "utf8");
    result.previewPath = previewPath;
  }

  if (!previewOnly) {
    assertReadmeMarkers(rootDir);
    const indexPath = path.join(rootDir, "platforms", "index.json");
    const indexData = buildCompactIndex(platforms);
    fs.writeFileSync(indexPath, `${JSON.stringify(indexData, null, 2)}\n`, "utf8");
    result.indexPath = indexPath;
    result.readmeUpdated = updateReadmeTable(rootDir, platforms);
  }

  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const options = parseBuildArgs(process.argv.slice(2));
    const res = buildArtifacts(process.cwd(), options);
    if (options.checkMarkers) {
      console.log(`Verified README.md catalog markers (${res.platformCount} platform(s)).`);
    } else {
      const targets = [];
      if (res.previewPath) targets.push("preview/registry.json");
      if (res.indexPath) targets.push("platforms/index.json");
      if (res.readmeUpdated) targets.push("README.md");
      console.log(`Built ${targets.join(", ")} for ${res.platformCount} platform(s).`);
    }
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}
