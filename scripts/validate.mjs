import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

import {
  ALLOWED_IFRAME_FEATURES,
  ALLOWED_REFERRER_POLICIES,
  ALLOWED_REGEX_FLAGS,
  CATEGORIES,
  CSP_DIRECTIVES,
  DOMAIN_REGEX,
  ENTITY_TYPES,
  ISO_DATE_REGEX,
  LEGAL_RISKS,
  MECHANISMS,
  PREVIEW_SAFE_MECHANISMS,
  REQUIRED_README_SECTIONS,
  SLUG_REGEX,
  STATUSES,
  SUPPORTS,
  TEMPLATE_DIR_NAME,
  TEMPLATE_SLUG
} from "./lib/constants.mjs";
import { renderSrcTemplate } from "./lib/template.mjs";

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isValidUri(value) {
  if (typeof value !== "string" || value.trim().length === 0) return false;
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
}

function checkUnknownKeys(obj, allowedKeys, context, errors) {
  for (const key of Object.keys(obj)) {
    if (!allowedKeys.has(key)) {
      errors.push(`${context}: unknown property "${key}".`);
    }
  }
}

function isHttpsUrl(value) {
  if (typeof value !== "string" || !value.startsWith("https://")) return false;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

function isValidIsoDate(value) {
  if (typeof value !== "string" || !ISO_DATE_REGEX.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

function validateReadme(readmePath, prefix, errors) {
  if (!fs.existsSync(readmePath)) {
    errors.push(`${prefix}: missing required README.md.`);
    return;
  }

  const content = fs.readFileSync(readmePath, "utf8");
  const lines = content.split(/\r?\n/);

  /** @type {Map<string, string[]>} */
  const sections = new Map();
  let currentHeading = null;

  for (const line of lines) {
    if (/^##\s+/.test(line)) {
      currentHeading = line.trim();
      if (!sections.has(currentHeading)) {
        sections.set(currentHeading, []);
      }
      continue;
    }
    if (currentHeading !== null) {
      sections.get(currentHeading).push(line);
    }
  }

  for (const requiredHeading of REQUIRED_README_SECTIONS) {
    if (!sections.has(requiredHeading)) {
      errors.push(`${prefix}: README.md is missing required heading "${requiredHeading}".`);
      continue;
    }
    const body = sections.get(requiredHeading).join("\n").trim();
    if (body.length === 0) {
      errors.push(`${prefix}: README.md section "${requiredHeading}" is empty.`);
    }
  }
}

function validateMethod(method, index, prefix, seenMethodIds, seenUnofficialRef, errors) {
  const mp = `${prefix} method[${index}]`;
  if (!isPlainObject(method)) {
    errors.push(`${mp}: must be an object.`);
    return;
  }

  const allowedMethodKeys = new Set([
    "id",
    "label",
    "support",
    "status",
    "lastVerified",
    "entityTypes",
    "mechanism",
    "renderableInPreview",
    "urlPatterns",
    "embed",
    "csp",
    "examples",
    "legal",
    "gotchas"
  ]);
  for (const key of Object.keys(method)) {
    if (!allowedMethodKeys.has(key)) {
      errors.push(`${mp}: unknown property "${key}".`);
    }
  }

  const id = method.id;
  const labelPrefix = typeof id === "string" && id.length > 0 ? `${prefix} method "${id}"` : mp;

  if (typeof id !== "string" || !SLUG_REGEX.test(id)) {
    errors.push(`${labelPrefix}: "id" must be a lowercase kebab-case string.`);
  } else if (seenMethodIds.has(id)) {
    errors.push(`${labelPrefix}: duplicate method id "${id}".`);
  } else {
    seenMethodIds.add(id);
  }

  if (typeof method.label !== "string" || method.label.trim().length === 0) {
    errors.push(`${labelPrefix}: "label" must be a non-empty string.`);
  }

  if (!SUPPORTS.includes(method.support)) {
    errors.push(`${labelPrefix}: "support" must be one of ${SUPPORTS.join(", ")}.`);
  } else if (method.support === "unofficial") {
    seenUnofficialRef.value = true;
  } else if (method.support === "official" && seenUnofficialRef.value) {
    errors.push(`${labelPrefix}: official methods must appear before unofficial methods.`);
  }

  if (!STATUSES.includes(method.status)) {
    errors.push(`${labelPrefix}: "status" must be one of ${STATUSES.join(", ")}.`);
  }

  if (!isValidIsoDate(method.lastVerified)) {
    errors.push(`${labelPrefix}: "lastVerified" must be a valid YYYY-MM-DD date.`);
  }

  if (!Array.isArray(method.entityTypes) || method.entityTypes.length === 0) {
    errors.push(`${labelPrefix}: "entityTypes" must be a non-empty array.`);
  } else {
    const seenTypes = new Set();
    for (const et of method.entityTypes) {
      if (!ENTITY_TYPES.includes(et)) {
        errors.push(`${labelPrefix}: invalid entityType "${et}".`);
      } else if (seenTypes.has(et)) {
        errors.push(`${labelPrefix}: duplicate entityType "${et}".`);
      }
      seenTypes.add(et);
    }
  }

  if (!MECHANISMS.includes(method.mechanism)) {
    errors.push(`${labelPrefix}: "mechanism" must be one of ${MECHANISMS.join(", ")}.`);
  }

  if (typeof method.renderableInPreview !== "boolean") {
    errors.push(`${labelPrefix}: "renderableInPreview" must be a boolean.`);
  }

  // Validate urlPatterns & compile RegExps
  /** @type {RegExp[]} */
  const compiledPatterns = [];
  if (!Array.isArray(method.urlPatterns) || method.urlPatterns.length === 0) {
    errors.push(`${labelPrefix}: "urlPatterns" must be a non-empty array.`);
  } else {
    const allowedPatternKeys = new Set(["regex", "flags", "notes"]);
    method.urlPatterns.forEach((pattern, pIdx) => {
      if (!isPlainObject(pattern)) {
        errors.push(`${labelPrefix}: urlPatterns[${pIdx}] must be an object.`);
        return;
      }
      checkUnknownKeys(pattern, allowedPatternKeys, `${labelPrefix}: urlPatterns[${pIdx}]`, errors);
      if (pattern.notes !== undefined && typeof pattern.notes !== "string") {
        errors.push(`${labelPrefix}: urlPatterns[${pIdx}].notes must be a string.`);
      }
      if (typeof pattern.regex !== "string" || pattern.regex.length === 0) {
        errors.push(`${labelPrefix}: urlPatterns[${pIdx}].regex must be a non-empty string.`);
        return;
      }
      if (pattern.flags !== undefined) {
        if (typeof pattern.flags !== "string" || !ALLOWED_REGEX_FLAGS.test(pattern.flags)) {
          errors.push(
            `${labelPrefix}: urlPatterns[${pIdx}].flags ${JSON.stringify(pattern.flags)} is invalid (must be a string using only "i", "u", "v"; stateful "g"/"y" flags are forbidden).`
          );
          return;
        }
      }
      const flags = pattern.flags ?? "";
      try {
        compiledPatterns.push(new RegExp(pattern.regex, flags));
      } catch (err) {
        errors.push(`${labelPrefix}: urlPatterns[${pIdx}] has invalid regex: ${err.message}`);
      }
    });
  }

  // Validate embed
  if (!isPlainObject(method.embed)) {
    errors.push(`${labelPrefix}: "embed" must be an object.`);
  } else {
    const embed = method.embed;
    const allowedEmbedKeys = new Set([
      "srcTemplate",
      "htmlTemplate",
      "defaultWidth",
      "defaultHeight",
      "iframeAllow",
      "referrerPolicy",
      "oembedEndpoint",
      "requiresServer"
    ]);
    for (const key of Object.keys(embed)) {
      if (!allowedEmbedKeys.has(key)) {
        errors.push(`${labelPrefix}: embed has unknown property "${key}".`);
      }
    }

    if (typeof embed.htmlTemplate !== "string" || embed.htmlTemplate.trim().length === 0) {
      errors.push(`${labelPrefix}: embed.htmlTemplate must be a non-empty string.`);
    } else if (method.mechanism === "iframe" && /<script[\s>]/i.test(embed.htmlTemplate)) {
      errors.push(
        `${labelPrefix}: embed.htmlTemplate must not contain <script> tags when mechanism is "iframe".`
      );
    }

    if (typeof embed.requiresServer !== "boolean") {
      errors.push(`${labelPrefix}: embed.requiresServer must be a boolean.`);
    }

    if (
      embed.defaultWidth !== undefined &&
      (typeof embed.defaultWidth !== "string" || embed.defaultWidth.trim().length === 0)
    ) {
      errors.push(`${labelPrefix}: embed.defaultWidth must be a non-empty string.`);
    }

    if (
      embed.defaultHeight !== undefined &&
      (typeof embed.defaultHeight !== "string" || embed.defaultHeight.trim().length === 0)
    ) {
      errors.push(`${labelPrefix}: embed.defaultHeight must be a non-empty string.`);
    }

    if (embed.srcTemplate !== undefined) {
      if (typeof embed.srcTemplate !== "string" || !embed.srcTemplate.startsWith("https://")) {
        errors.push(`${labelPrefix}: embed.srcTemplate must start with "https://".`);
      }
    }

    if (method.mechanism === "iframe" && !embed.srcTemplate) {
      errors.push(`${labelPrefix}: embed.srcTemplate is required when mechanism is "iframe".`);
    }

    if (method.mechanism === "oembed") {
      if (!isHttpsUrl(embed.oembedEndpoint)) {
        errors.push(`${labelPrefix}: embed.oembedEndpoint must be an https:// URL when mechanism is "oembed".`);
      }
    } else if (embed.oembedEndpoint !== undefined && !isHttpsUrl(embed.oembedEndpoint)) {
      errors.push(`${labelPrefix}: embed.oembedEndpoint must be an https:// URL.`);
    }

    if (embed.iframeAllow !== undefined) {
      if (!Array.isArray(embed.iframeAllow)) {
        errors.push(`${labelPrefix}: embed.iframeAllow must be an array.`);
      } else {
        const seenFeatures = new Set();
        for (const token of embed.iframeAllow) {
          if (!ALLOWED_IFRAME_FEATURES.includes(token)) {
            errors.push(
              `${labelPrefix}: embed.iframeAllow contains disallowed feature "${token}". Allowed: ${ALLOWED_IFRAME_FEATURES.join(", ")}.`
            );
          } else if (seenFeatures.has(token)) {
            errors.push(`${labelPrefix}: embed.iframeAllow contains duplicate feature "${token}".`);
          }
          seenFeatures.add(token);
        }
      }
    }

    if (
      embed.referrerPolicy !== undefined &&
      !ALLOWED_REFERRER_POLICIES.includes(embed.referrerPolicy)
    ) {
      errors.push(
        `${labelPrefix}: embed.referrerPolicy "${embed.referrerPolicy}" is invalid.`
      );
    }

    if (method.renderableInPreview === true) {
      if (!PREVIEW_SAFE_MECHANISMS.includes(method.mechanism)) {
        errors.push(
          `${labelPrefix}: renderableInPreview can only be true when mechanism is one of ${PREVIEW_SAFE_MECHANISMS.join(", ")}.`
        );
      }
      if (method.status === "broken") {
        errors.push(`${labelPrefix}: renderableInPreview must be false when status is "broken".`);
      }
      if (!embed.srcTemplate || !embed.srcTemplate.startsWith("https://")) {
        errors.push(
          `${labelPrefix}: renderableInPreview requires an https:// embed.srcTemplate.`
        );
      }
    }
  }

  // Validate csp (optional)
  if (method.csp !== undefined) {
    if (!isPlainObject(method.csp)) {
      errors.push(`${labelPrefix}: "csp" must be an object.`);
    } else {
      for (const [directive, values] of Object.entries(method.csp)) {
        if (!CSP_DIRECTIVES.includes(directive)) {
          errors.push(`${labelPrefix}: unknown csp directive "${directive}".`);
          continue;
        }
        if (
          !Array.isArray(values) ||
          values.some((v) => typeof v !== "string" || v.trim().length === 0)
        ) {
          errors.push(`${labelPrefix}: csp.${directive} must be an array of non-empty strings.`);
        }
      }
    }
  }

  // Validate examples & run regex/template assertions
  if (!isPlainObject(method.examples)) {
    errors.push(`${labelPrefix}: "examples" must be an object with "valid" and "invalid" arrays.`);
  } else {
    checkUnknownKeys(method.examples, new Set(["valid", "invalid"]), `${labelPrefix}: examples`, errors);
    const { valid, invalid } = method.examples;
    const allowedValidKeys = new Set(["url", "expectedParams", "expectedEmbedSrc", "label", "livePreview"]);
    const allowedInvalidKeys = new Set(["url", "reason"]);
    if (!Array.isArray(valid) || valid.length === 0) {
      errors.push(`${labelPrefix}: examples.valid must be a non-empty array.`);
    } else {
      let hasLivePreview = false;
      valid.forEach((ex, exIdx) => {
        if (!isPlainObject(ex)) {
          errors.push(`${labelPrefix}: examples.valid[${exIdx}] must be an object.`);
          return;
        }
        checkUnknownKeys(ex, allowedValidKeys, `${labelPrefix}: examples.valid[${exIdx}]`, errors);
        if (ex.label !== undefined && typeof ex.label !== "string") {
          errors.push(`${labelPrefix}: examples.valid[${exIdx}].label must be a string.`);
        }
        if (ex.livePreview !== undefined && typeof ex.livePreview !== "boolean") {
          errors.push(`${labelPrefix}: examples.valid[${exIdx}].livePreview must be a boolean.`);
        }
        if (ex.expectedEmbedSrc !== undefined && !isHttpsUrl(ex.expectedEmbedSrc)) {
          errors.push(
            `${labelPrefix}: examples.valid[${exIdx}].expectedEmbedSrc must be a valid https:// URL.`
          );
        }
        if (typeof ex.url !== "string" || ex.url.trim().length === 0) {
          errors.push(`${labelPrefix}: examples.valid[${exIdx}].url must be a non-empty string.`);
          return;
        }
        if (!isValidUri(ex.url)) {
          errors.push(`${labelPrefix}: examples.valid[${exIdx}].url "${ex.url}" is not a valid URL.`);
        }
        if (!isPlainObject(ex.expectedParams)) {
          errors.push(`${labelPrefix}: examples.valid[${exIdx}].expectedParams must be an object.`);
          return;
        }
        if (ex.livePreview === true) {
          hasLivePreview = true;
        }

        if (compiledPatterns.length > 0) {
          let matched = null;
          for (const regex of compiledPatterns) {
            const m = regex.exec(ex.url);
            if (m) {
              matched = m;
              break;
            }
          }
          if (!matched) {
            errors.push(
              `${labelPrefix}: examples.valid[${exIdx}] URL "${ex.url}" did not match any urlPattern.`
            );
          } else {
            const groups = matched.groups ?? {};
            const expectedKeys = Object.keys(ex.expectedParams).sort();
            const actualKeys = Object.keys(groups).filter((k) => groups[k] !== undefined).sort();
            const paramsEqual =
              expectedKeys.length === actualKeys.length &&
              expectedKeys.every((k, i) => k === actualKeys[i] && groups[k] === ex.expectedParams[k]);

            if (!paramsEqual) {
              errors.push(
                `${labelPrefix}: examples.valid[${exIdx}] expectedParams mismatch for "${ex.url}". Expected ${JSON.stringify(ex.expectedParams)}, got ${JSON.stringify(groups)}.`
              );
            }
          }
        }

        if (method.embed && typeof method.embed.srcTemplate === "string") {
          const rendered = renderSrcTemplate(method.embed.srcTemplate, ex.expectedParams);
          if (!rendered.ok) {
            errors.push(
              `${labelPrefix}: examples.valid[${exIdx}] srcTemplate failed: ${rendered.error}`
            );
          } else if (
            ex.expectedEmbedSrc !== undefined &&
            rendered.url !== ex.expectedEmbedSrc
          ) {
            errors.push(
              `${labelPrefix}: examples.valid[${exIdx}] expectedEmbedSrc mismatch. Expected "${ex.expectedEmbedSrc}", got "${rendered.url}".`
            );
          }
        }
      });

      if (method.renderableInPreview === true && !hasLivePreview) {
        errors.push(
          `${labelPrefix}: renderableInPreview is true, so at least one examples.valid entry must set livePreview: true.`
        );
      }
    }

    if (!Array.isArray(invalid) || invalid.length === 0) {
      errors.push(`${labelPrefix}: examples.invalid must be a non-empty array.`);
    } else {
      invalid.forEach((ex, exIdx) => {
        if (!isPlainObject(ex)) {
          errors.push(`${labelPrefix}: examples.invalid[${exIdx}] must be an object.`);
          return;
        }
        checkUnknownKeys(ex, allowedInvalidKeys, `${labelPrefix}: examples.invalid[${exIdx}]`, errors);
        if (typeof ex.url !== "string" || ex.url.trim().length === 0) {
          errors.push(`${labelPrefix}: examples.invalid[${exIdx}].url must be a non-empty string.`);
          return;
        }
        if (typeof ex.reason !== "string" || ex.reason.trim().length === 0) {
          errors.push(`${labelPrefix}: examples.invalid[${exIdx}].reason must be a non-empty string.`);
        }
        for (const regex of compiledPatterns) {
          if (regex.test(ex.url)) {
            errors.push(
              `${labelPrefix}: invalid example "${ex.url}" unexpectedly matched pattern /${regex.source}/${regex.flags}.`
            );
            break;
          }
        }
      });
    }
  }

  // Validate legal
  if (!isPlainObject(method.legal)) {
    errors.push(`${labelPrefix}: "legal" must be an object.`);
  } else {
    checkUnknownKeys(
      method.legal,
      new Set(["risk", "summary", "tosReference", "requiresAttribution"]),
      `${labelPrefix}: legal`,
      errors
    );
    if (method.legal.tosReference !== undefined && typeof method.legal.tosReference !== "string") {
      errors.push(`${labelPrefix}: legal.tosReference must be a string.`);
    }
    if (
      method.legal.requiresAttribution !== undefined &&
      typeof method.legal.requiresAttribution !== "boolean"
    ) {
      errors.push(`${labelPrefix}: legal.requiresAttribution must be a boolean.`);
    }
    if (!LEGAL_RISKS.includes(method.legal.risk)) {
      errors.push(`${labelPrefix}: legal.risk must be one of ${LEGAL_RISKS.join(", ")}.`);
    }
    if (typeof method.legal.summary !== "string" || method.legal.summary.trim().length === 0) {
      errors.push(`${labelPrefix}: legal.summary must be a non-empty string.`);
    }
    if (method.support === "unofficial") {
      if (method.legal.risk === "low") {
        errors.push(`${labelPrefix}: unofficial methods cannot have legal.risk "low" (must be "medium" or "high").`);
      }
      if (typeof method.legal.summary !== "string" || method.legal.summary.trim().length < 20) {
        errors.push(
          `${labelPrefix}: unofficial methods require a substantive legal.summary (>= 20 characters).`
        );
      }
    }
  }

  // Validate gotchas
  if (!Array.isArray(method.gotchas)) {
    errors.push(`${labelPrefix}: "gotchas" must be an array of strings.`);
  } else {
    if (method.gotchas.some((g) => typeof g !== "string" || g.trim().length === 0)) {
      errors.push(`${labelPrefix}: all items in "gotchas" must be non-empty strings.`);
    }
    if (method.support === "unofficial" && method.gotchas.length === 0) {
      errors.push(`${labelPrefix}: unofficial methods must include at least one entry in "gotchas".`);
    }
  }
}

function validatePlatformDir(dirPath, dirName, isTemplate, globalDomains, errors) {
  const prefix = `[${dirName}]`;
  const jsonPath = path.join(dirPath, "platform.json");
  const readmePath = path.join(dirPath, "README.md");

  validateReadme(readmePath, prefix, errors);

  if (!fs.existsSync(jsonPath)) {
    errors.push(`${prefix}: missing required platform.json.`);
    return;
  }

  let data;
  try {
    data = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
  } catch (err) {
    errors.push(`${prefix}: platform.json is not valid JSON: ${err.message}`);
    return;
  }

  if (!isPlainObject(data)) {
    errors.push(`${prefix}: platform.json root must be a JSON object.`);
    return;
  }

  const allowedRootKeys = new Set([
    "$schema",
    "slug",
    "name",
    "homepage",
    "category",
    "domains",
    "docsUrl",
    "tosUrl",
    "methods"
  ]);
  for (const key of Object.keys(data)) {
    if (!allowedRootKeys.has(key)) {
      errors.push(`${prefix}: unknown root property "${key}".`);
    }
  }

  if (data.$schema !== undefined && typeof data.$schema !== "string") {
    errors.push(`${prefix}: "$schema" must be a string.`);
  }

  if (typeof data.slug !== "string" || !SLUG_REGEX.test(data.slug)) {
    errors.push(`${prefix}: "slug" must be lowercase kebab-case.`);
  } else if (isTemplate) {
    if (data.slug !== TEMPLATE_SLUG) {
      errors.push(`${prefix}: template slug must be "${TEMPLATE_SLUG}", got "${data.slug}".`);
    }
  } else if (data.slug !== dirName) {
    errors.push(`${prefix}: slug "${data.slug}" does not match folder name "${dirName}".`);
  }

  if (typeof data.name !== "string" || data.name.trim().length === 0) {
    errors.push(`${prefix}: "name" must be a non-empty string.`);
  }

  if (!isHttpsUrl(data.homepage)) {
    errors.push(`${prefix}: "homepage" must be a valid https:// URL.`);
  }

  if (!CATEGORIES.includes(data.category)) {
    errors.push(`${prefix}: "category" must be one of ${CATEGORIES.join(", ")}.`);
  }

  if (data.docsUrl !== undefined && !isHttpsUrl(data.docsUrl)) {
    errors.push(`${prefix}: "docsUrl" must be a valid https:// URL.`);
  }

  if (data.tosUrl !== undefined && !isHttpsUrl(data.tosUrl)) {
    errors.push(`${prefix}: "tosUrl" must be a valid https:// URL.`);
  }

  if (!Array.isArray(data.domains) || data.domains.length === 0) {
    errors.push(`${prefix}: "domains" must be a non-empty array of lowercase hostnames.`);
  } else {
    const localDomains = new Set();
    for (const domain of data.domains) {
      if (typeof domain !== "string" || !DOMAIN_REGEX.test(domain)) {
        errors.push(`${prefix}: invalid lowercase domain "${domain}".`);
        continue;
      }
      const lower = domain.toLowerCase();
      if (localDomains.has(lower)) {
        errors.push(`${prefix}: duplicate domain "${lower}" within platform.`);
      }
      localDomains.add(lower);

      if (!isTemplate) {
        if (globalDomains.has(lower)) {
          errors.push(
            `${prefix}: duplicate domain "${lower}" is already claimed by platform "${globalDomains.get(lower)}".`
          );
        } else {
          globalDomains.set(lower, dirName);
        }
      }
    }
  }

  if (!Array.isArray(data.methods) || data.methods.length === 0) {
    errors.push(`${prefix}: "methods" must be a non-empty array.`);
  } else {
    const seenMethodIds = new Set();
    const seenUnofficialRef = { value: false };
    data.methods.forEach((method, idx) => {
      validateMethod(method, idx, prefix, seenMethodIds, seenUnofficialRef, errors);
    });
  }
}

/**
 * Validate all platform definitions and the _template directory under `<rootDir>/platforms`.
 *
 * @param {string} rootDir
 * @returns {{ ok: boolean, errors: string[], platformCount: number, templateChecked: boolean }}
 */
export function validateRepository(rootDir) {
  const errors = [];
  const platformsDir = path.join(rootDir, "platforms");

  if (!fs.existsSync(platformsDir)) {
    return {
      ok: false,
      errors: [`Missing required directory: ${platformsDir}`],
      platformCount: 0,
      templateChecked: false
    };
  }

  const entries = fs.readdirSync(platformsDir, { withFileTypes: true }).sort((a, b) =>
    a.name.localeCompare(b.name)
  );

  /** @type {Map<string, string>} */
  const globalDomains = new Map();
  let platformCount = 0;
  let templateChecked = false;

  for (const entry of entries) {
    if (entry.name.startsWith(".") || entry.name === "index.json") {
      continue;
    }

    const fullPath = path.join(platformsDir, entry.name);
    if (!entry.isDirectory()) {
      errors.push(`[platforms]: unexpected file "${entry.name}" (only platform directories and index.json are allowed).`);
      continue;
    }

    if (entry.name === TEMPLATE_DIR_NAME) {
      templateChecked = true;
      validatePlatformDir(fullPath, entry.name, true, globalDomains, errors);
      continue;
    }

    if (!SLUG_REGEX.test(entry.name)) {
      errors.push(`[${entry.name}]: platform directory name must be lowercase kebab-case.`);
    }

    platformCount += 1;
    validatePlatformDir(fullPath, entry.name, false, globalDomains, errors);
  }

  if (!templateChecked) {
    errors.push(`[${TEMPLATE_DIR_NAME}]: missing required template directory platforms/_template/.`);
  }

  return {
    ok: errors.length === 0,
    errors,
    platformCount,
    templateChecked
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rootDir = process.cwd();
  const result = validateRepository(rootDir);
  if (!result.ok) {
    console.error(`Validation failed with ${result.errors.length} error(s):`);
    for (const err of result.errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }
  console.log(
    `Validation passed: ${result.platformCount} platform(s) validated (template verified).`
  );
}
