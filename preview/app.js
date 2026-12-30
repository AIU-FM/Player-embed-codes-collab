import {
  buildBrokenIssueUrl,
  filterPlatforms,
  resolveIframeAllow,
  resolveReferrerPolicy,
  validatePreviewUrl
} from "./helpers.mjs";

const searchInput = document.getElementById("search");
const supportSelect = document.getElementById("support-filter");
const statusSelect = document.getElementById("status-filter");
const loadAllBtn = document.getElementById("load-all-btn");
const summaryEl = document.getElementById("result-summary");
const catalogEl = document.getElementById("catalog");

let registryData = null;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function externalLink(href, label, className = "") {
  const a = el("a", className, label);
  a.href = href;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  return a;
}

function mountLiveEmbed(container, platform, method, example) {
  container.replaceChildren();

  if (!validatePreviewUrl(example.embedSrc)) {
    container.appendChild(
      el("p", "legal-note", "Preview blocked: embed URL failed strict HTTPS validation.")
    );
    return;
  }

  if (method.mechanism === "iframe") {
    const iframe = document.createElement("iframe");
    iframe.src = example.embedSrc;
    iframe.width = method.embed.defaultWidth ?? "100%";
    iframe.height = method.embed.defaultHeight ?? "180";
    iframe.loading = "lazy";
    iframe.allow = resolveIframeAllow(method.embed.iframeAllow);
    iframe.referrerPolicy = resolveReferrerPolicy(method.embed.referrerPolicy);
    iframe.title = `${platform.name} — ${method.label}`;
    container.appendChild(iframe);
    return;
  }

  if (method.mechanism === "audio-element") {
    const audio = document.createElement("audio");
    audio.controls = true;
    audio.preload = "none";
    audio.src = example.embedSrc;
    container.appendChild(audio);
  }
}

function renderMethod(platform, method) {
  const card = el("article", "method-card");

  const header = el("div", "method-header");
  header.appendChild(el("h3", "", method.label));

  const badges = el("div", "badges");
  badges.appendChild(
    el(
      "span",
      `badge ${method.support === "official" ? "badge-official" : "badge-unofficial"}`,
      method.support
    )
  );
  badges.appendChild(
    el(
      "span",
      `badge ${method.status === "broken" ? "badge-broken" : ""}`,
      method.status
    )
  );
  badges.appendChild(el("span", "badge", method.mechanism));
  badges.appendChild(el("span", "badge", `verified ${method.lastVerified}`));
  header.appendChild(badges);
  card.appendChild(header);

  if (method.support === "unofficial") {
    const warn = el("div", "legal-warning");
    const strong = el("strong", "", `Unofficial (${method.legal.risk} legal/ToS risk): `);
    warn.appendChild(strong);
    warn.appendChild(document.createTextNode(method.legal.summary));
    card.appendChild(warn);
  } else {
    card.appendChild(
      el("p", "legal-note", `Legal (${method.legal.risk} risk): ${method.legal.summary}`)
    );
  }

  // Live preview box
  const previewBox = el("div", "preview-box");
  const previewExamples = method.previewExamples ?? [];
  if (method.renderableInPreview && previewExamples.length > 0) {
    const first = previewExamples[0];
    const actions = el("div", "preview-actions");
    const mount = el("div", "embed-mount");

    const loadBtn = el("button", "btn btn-primary btn-small", `Load Live Embed (${first.label})`);
    loadBtn.type = "button";
    loadBtn.dataset.liveLoadBtn = "true";
    loadBtn.addEventListener("click", () => {
      mountLiveEmbed(mount, platform, method, first);
      loadBtn.textContent = "Reload Live Embed";
    });
    actions.appendChild(loadBtn);

    if (validatePreviewUrl(first.url)) {
      actions.appendChild(externalLink(first.url, "Open Example Track", "btn btn-secondary btn-small"));
    }

    if (registryData?.brokenEmbedIssueUrl) {
      actions.appendChild(
        externalLink(
          buildBrokenIssueUrl(registryData.brokenEmbedIssueUrl, platform, method),
          "Report Broken Embed",
          "btn btn-secondary btn-small"
        )
      );
    }

    previewBox.appendChild(actions);
    previewBox.appendChild(mount);
  } else {
    const reason =
      method.status === "broken"
        ? "Live preview disabled because this method is currently marked broken."
        : method.embed?.requiresServer
          ? "Live preview unavailable in static browser mode (requires server-side oEmbed/proxy)."
          : "Live browser preview is disabled for this method; inspect the reference snippet below.";
    previewBox.appendChild(el("p", "legal-note", reason));
  }
  card.appendChild(previewBox);

  // Copyable HTML snippet
  const snippetHeader = el("div", "snippet-header");
  snippetHeader.appendChild(el("strong", "", "Reference HTML Snippet"));
  const copyBtn = el("button", "btn btn-secondary btn-small", "Copy Snippet");
  copyBtn.type = "button";
  const snippetText =
    previewExamples[0]?.renderedHtml ?? method.embed?.htmlTemplate ?? "";
  copyBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(snippetText);
      copyBtn.textContent = "Copied!";
      setTimeout(() => {
        copyBtn.textContent = "Copy Snippet";
      }, 1500);
    } catch {
      copyBtn.textContent = "Copy failed";
    }
  });
  snippetHeader.appendChild(copyBtn);
  card.appendChild(snippetHeader);

  const pre = el("pre", "code-block");
  const code = el("code", "", snippetText);
  pre.appendChild(code);
  card.appendChild(pre);

  // Collapsible technical details (gotchas, CSP, regexes)
  const details = el("details");
  details.appendChild(el("summary", "", "Gotchas, CSP & URL Patterns"));

  if (method.gotchas?.length) {
    details.appendChild(el("p", "", "Gotchas:"));
    const ul = el("ul");
    for (const g of method.gotchas) {
      ul.appendChild(el("li", "", g));
    }
    details.appendChild(ul);
  }

  if (method.csp && Object.keys(method.csp).length > 0) {
    details.appendChild(el("p", "", "Required CSP Directives:"));
    const ul = el("ul");
    for (const [directive, domains] of Object.entries(method.csp)) {
      ul.appendChild(el("li", "", `${directive}: ${domains.join(" ")}`));
    }
    details.appendChild(ul);
  }

  if (method.urlPatterns?.length) {
    details.appendChild(el("p", "", "URL Regex Patterns:"));
    const ul = el("ul");
    for (const pat of method.urlPatterns) {
      ul.appendChild(
        el("li", "", `/${pat.regex}/${pat.flags ?? ""}${pat.notes ? ` — ${pat.notes}` : ""}`)
      );
    }
    details.appendChild(ul);
  }

  card.appendChild(details);
  return card;
}

function renderPlatform(platform) {
  const section = el("section", "platform-card");

  const header = el("div", "platform-header");
  const titleWrap = el("div");
  titleWrap.appendChild(el("h2", "", platform.name));

  const meta = el("div", "platform-meta");
  meta.appendChild(el("span", "", `Category: ${platform.category}`));
  meta.appendChild(el("span", "", `Domains: ${platform.domains.join(", ")}`));
  titleWrap.appendChild(meta);
  header.appendChild(titleWrap);

  const links = el("div", "header-links");
  if (validatePreviewUrl(platform.homepage)) {
    links.appendChild(externalLink(platform.homepage, "Homepage", "btn btn-secondary btn-small"));
  }
  if (validatePreviewUrl(platform.readmeUrl)) {
    links.appendChild(externalLink(platform.readmeUrl, "Full Guide (README)", "btn btn-secondary btn-small"));
  }
  header.appendChild(links);
  section.appendChild(header);

  for (const method of platform.methods) {
    section.appendChild(renderMethod(platform, method));
  }

  return section;
}

function renderCatalog() {
  if (!registryData) return;

  const allPlatforms = registryData.platforms ?? [];
  catalogEl.replaceChildren();

  if (allPlatforms.length === 0) {
    summaryEl.textContent = "0 platforms registered yet.";
    const empty = el("div", "empty-state");
    empty.appendChild(el("h2", "", "No platforms added yet"));
    empty.appendChild(
      el(
        "p",
        "",
        "This catalog is ready for its first community embed definitions. Point your AI coding agent at your existing project and this repository to extract and submit working platform embeds."
      )
    );
    empty.appendChild(
      externalLink(
        "https://github.com/AIU-FM/Player-embed-codes-collab/blob/main/agent-guides/contribute-from-repo.md",
        "Read the Agent Contribution Playbook",
        "btn btn-primary"
      )
    );
    catalogEl.appendChild(empty);
    return;
  }

  const visible = filterPlatforms(allPlatforms, {
    query: searchInput.value,
    support: supportSelect.value,
    status: statusSelect.value
  });

  const methodCount = visible.reduce((sum, p) => sum + p.methods.length, 0);
  summaryEl.textContent = `Showing ${visible.length} of ${allPlatforms.length} platform(s) (${methodCount} matching method(s)).`;

  if (visible.length === 0) {
    const empty = el("div", "empty-state");
    empty.appendChild(el("p", "", "No platforms match the current filter criteria."));
    catalogEl.appendChild(empty);
    return;
  }

  for (const platform of visible) {
    catalogEl.appendChild(renderPlatform(platform));
  }
}

async function init() {
  try {
    const response = await fetch("./registry.json", { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} while loading ./registry.json`);
    }
    registryData = await response.json();
    renderCatalog();
  } catch (err) {
    summaryEl.textContent = "Unable to load catalog.";
    const box = el("div", "error-state");
    box.appendChild(el("strong", "", "Could not load preview/registry.json. "));
    box.appendChild(
      document.createTextNode(
        `If running locally, run "npm run build:preview" first and serve preview/ over HTTP. (${err.message})`
      )
    );
    catalogEl.replaceChildren(box);
  }
}

searchInput.addEventListener("input", renderCatalog);
supportSelect.addEventListener("change", renderCatalog);
statusSelect.addEventListener("change", renderCatalog);
loadAllBtn.addEventListener("click", () => {
  const buttons = catalogEl.querySelectorAll('button[data-live-load-btn="true"]');
  for (const btn of buttons) {
    btn.click();
  }
});

init();
