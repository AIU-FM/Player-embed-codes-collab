const ALLOWED_IFRAME_FEATURES = new Set([
  "autoplay",
  "clipboard-write",
  "encrypted-media",
  "fullscreen",
  "picture-in-picture",
  "web-share"
]);

const DEFAULT_IFRAME_ALLOW =
  "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture";

const ALLOWED_REFERRER_POLICIES = new Set([
  "no-referrer",
  "no-referrer-when-downgrade",
  "origin",
  "origin-when-cross-origin",
  "same-origin",
  "strict-origin",
  "strict-origin-when-cross-origin",
  "unsafe-url"
]);

const DEFAULT_REFERRER_POLICY = "strict-origin-when-cross-origin";

/**
 * Filter platforms by text query (name, slug, domain), support level, and status.
 * Returns shallow copies of matching platforms with only their matching methods.
 */
export function filterPlatforms(platforms, { query = "", support = "all", status = "all" } = {}) {
  const normalizedQuery = query.trim().toLowerCase();
  const filtered = [];

  for (const platform of platforms) {
    if (normalizedQuery.length > 0) {
      const haystacks = [
        platform.name ?? "",
        platform.slug ?? "",
        platform.category ?? "",
        ...(platform.domains ?? [])
      ].map((s) => s.toLowerCase());
      if (!haystacks.some((h) => h.includes(normalizedQuery))) {
        continue;
      }
    }

    const matchingMethods = (platform.methods ?? []).filter((method) => {
      if (support !== "all" && method.support !== support) return false;
      if (status !== "all" && method.status !== status) return false;
      return true;
    });

    if (matchingMethods.length > 0) {
      filtered.push({
        ...platform,
        methods: matchingMethods
      });
    }
  }

  return filtered;
}

/**
 * Strictly validate that a preview embed URL is a clean HTTPS URL with no unresolved placeholders.
 */
export function validatePreviewUrl(url) {
  if (typeof url !== "string" || url.length === 0) return false;
  if (/[{}]/.test(url)) return false;
  if (/[\s\u0000-\u001F\u007F]/.test(url)) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Resolve a safe `allow` attribute string for preview iframes.
 */
export function resolveIframeAllow(iframeAllow) {
  if (!Array.isArray(iframeAllow) || iframeAllow.length === 0) {
    return DEFAULT_IFRAME_ALLOW;
  }
  const safe = iframeAllow.filter((token) => ALLOWED_IFRAME_FEATURES.has(token));
  return safe.length > 0 ? safe.join("; ") : DEFAULT_IFRAME_ALLOW;
}

/**
 * Resolve a valid `referrerPolicy` attribute string for preview iframes.
 */
export function resolveReferrerPolicy(referrerPolicy) {
  if (typeof referrerPolicy === "string" && ALLOWED_REFERRER_POLICIES.has(referrerPolicy)) {
    return referrerPolicy;
  }
  return DEFAULT_REFERRER_POLICY;
}

/**
 * Build ordered display badge descriptors for a platform embed method.
 */
export function getMethodBadges(method) {
  const badges = [
    {
      text: method.support,
      className: method.support === "official" ? "badge-official" : "badge-unofficial"
    },
    {
      text: method.status,
      className: method.status === "broken" ? "badge-broken" : ""
    },
    { text: method.mechanism, className: "" }
  ];

  for (const entityType of method.entityTypes ?? []) {
    badges.push({ text: entityType, className: "" });
  }

  if (method.lastVerified) {
    badges.push({ text: `verified ${method.lastVerified}`, className: "" });
  }

  return badges;
}

/**
 * Build a pre-filled GitHub issue URL for reporting a broken embed.
 */
export function buildBrokenIssueUrl(baseIssueUrl, platform, method) {
  const url = new URL(baseIssueUrl);
  url.searchParams.set("title", `Broken embed: ${platform.name} (${method.id})`);
  return url.toString();
}
