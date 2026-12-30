const PLACEHOLDER_REGEX = /\{([a-zA-Z0-9_]+)\}/g;

/**
 * Render an HTTPS embed src template by substituting `{key}` placeholders.
 * Rejects missing params, remaining placeholders, whitespace/control chars, or non-HTTPS URLs.
 *
 * @param {string} srcTemplate
 * @param {Record<string, string>} params
 * @returns {{ ok: true, url: string } | { ok: false, error: string }}
 */
export function renderSrcTemplate(srcTemplate, params) {
  if (typeof srcTemplate !== "string" || srcTemplate.length === 0) {
    return { ok: false, error: "srcTemplate must be a non-empty string." };
  }

  const missingKeys = [];
  const rendered = srcTemplate.replace(PLACEHOLDER_REGEX, (_match, key) => {
    if (!params || !Object.hasOwn(params, key) || typeof params[key] !== "string") {
      missingKeys.push(key);
      return `{${key}}`;
    }
    return params[key];
  });

  if (missingKeys.length > 0) {
    return {
      ok: false,
      error: `Missing parameter(s) for srcTemplate placeholders: ${missingKeys.join(", ")}.`
    };
  }

  if (/\{[^}]*\}/.test(rendered)) {
    return {
      ok: false,
      error: `Unresolved placeholder remains in rendered srcTemplate: "${rendered}".`
    };
  }

  if (/[\s\u0000-\u001F\u007F]/.test(rendered)) {
    return {
      ok: false,
      error: `Rendered embed URL contains whitespace or control characters: "${rendered}".`
    };
  }

  let parsed;
  try {
    parsed = new URL(rendered);
  } catch {
    return {
      ok: false,
      error: `Rendered embed URL is not a valid URL: "${rendered}".`
    };
  }

  if (parsed.protocol !== "https:") {
    return {
      ok: false,
      error: `Rendered embed URL must use https:// protocol (got "${parsed.protocol}").`
    };
  }

  return { ok: true, url: rendered };
}

/**
 * Render an HTML snippet template by substituting `{key}` placeholders.
 *
 * @param {string} htmlTemplate
 * @param {Record<string, string>} params
 * @returns {string}
 */
export function renderHtmlTemplate(htmlTemplate, params) {
  if (typeof htmlTemplate !== "string") return "";
  return htmlTemplate.replace(PLACEHOLDER_REGEX, (match, key) => {
    if (params && Object.hasOwn(params, key) && typeof params[key] === "string") {
      return params[key];
    }
    return match;
  });
}
