/* ================================================================
   PUBLICATIONS
   ================================================================
   Publications are loaded from the public ORCID works API.
   ================================================================ */

const ORCID_ID          = "0000-0003-1967-4403";
const ORCID_PROFILE_URL = `https://orcid.org/${ORCID_ID}`;
const ORCID_API_BASE    = "https://pub.orcid.org/v3.0";

/* ================================================================
   GITHUB REPOS
   ================================================================
   GITHUB_USER — your GitHub username (already set).

   PINNED_REPOS — leave empty [] to auto-fetch your top non-fork
   repos sorted by stars. Or fill in exact repo names to control
   which repos appear, e.g.:
     const PINNED_REPOS = ["my-tool", "phd-pipeline", "lab-scripts"];

   CONTRIBUTED_REPOS — public repositories you have contributed to
   but do not own. Use "owner/repo" names, e.g.:
     const CONTRIBUTED_REPOS = ["veg/hyphy", "spond/capheine"];
   ================================================================ */

const GITHUB_USER   = "hverdonk";
const PINNED_REPOS  = ["neuro-cell-classifier", "archival-assistant", "defense-practice"]; // empty = auto-fetch top repos by stars
const CONTRIBUTED_REPOS = ["veg/hyphy", "veg/CAPHEINE", "veg/DRHIP"]; // e.g. ["owner/repo", "another-org/project"]
const MAX_REPOS     = 6;

/* Language dot colours (mirrors GitHub's palette) */
const LANG_COLORS = {
  Python:     "#3572A5",
  R:          "#198CE7",
  JavaScript: "#f1e05a",
  TypeScript: "#3178c6",
  Shell:      "#89e051",
  Perl:       "#0298c3",
  Java:       "#b07219",
  C:          "#555555",
  "C++":      "#f34b7d",
  Snakemake:  "#419179",
  Nextflow:   "#3ac486",
  Julia:      "#a270ba",
  Rust:       "#dea584",
  Go:         "#00ADD8",
  Ruby:       "#701516",
};

/* ================================================================
   Render publications
   ================================================================ */
function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[char]));
}

function getValue(obj, path) {
  return path.reduce((current, key) => current?.[key], obj)?.value || null;
}

function getExternalId(work, type) {
  const ids = work?.["external-ids"]?.["external-id"] || [];
  return ids.find(id => id["external-id-type"] === type)?.["external-id-value"] || null;
}

function getWorkUrl(work) {
  const doi = getExternalId(work, "doi");
  if (doi) return `https://doi.org/${doi}`;

  return work?.url?.value || (work?.path ? `${ORCID_PROFILE_URL}${work.path.replace(`/${ORCID_ID}`, "")}` : null);
}

function formatWorkType(type) {
  return String(type || "work")
    .split("-")
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function getPublicationYear(work) {
  return Number(getValue(work, ["publication-date", "year"])) || 0;
}

function getPublicationTimestamp(work) {
  const year = getPublicationYear(work);
  if (!year) return 0;
  const month = Number(getValue(work, ["publication-date", "month"])) || 1;
  const day = Number(getValue(work, ["publication-date", "day"])) || 1;
  return Date.UTC(year, month - 1, day);
}

function pickPreferredSummary(group) {
  const summaries = group?.["work-summary"] || [];
  return [...summaries].sort((a, b) => {
    const displayDiff = Number(b["display-index"] || 0) - Number(a["display-index"] || 0);
    if (displayDiff !== 0) return displayDiff;
    return (b["last-modified-date"]?.value || 0) - (a["last-modified-date"]?.value || 0);
  })[0] || null;
}

function getAuthorHTML(work) {
  const contributors = work?.contributors?.contributor || [];
  const authors = contributors
    .filter(contributor => contributor["contributor-attributes"]?.["contributor-role"] !== "editor")
    .map(contributor => contributor["credit-name"]?.value)
    .filter(Boolean);

  if (authors.length === 0) return "";

  return authors.map(name => {
    const safeName = escapeHTML(name);
    return /hannah\s+(?:elaine\s+|e\.?\s+)?verdonk/i.test(name) ? `<strong>${safeName}</strong>` : safeName;
  }).join(", ");
}

async function fetchORCIDJSON(path) {
  const res = await fetch(`${ORCID_API_BASE}/${ORCID_ID}${path}`, {
    headers: { Accept: "application/vnd.orcid+json" },
  });
  if (!res.ok) throw new Error(`ORCID API error: ${res.status}`);
  return res.json();
}

function normalizeWork(work) {
  const title = getValue(work, ["title", "title"]) || "Untitled work";
  const journal = getValue(work, ["journal-title"]);
  const year = getPublicationYear(work);
  const type = formatWorkType(work.type);
  const doi = getExternalId(work, "doi");
  const pmid = getExternalId(work, "pmid");
  const url = getWorkUrl(work);

  return {
    title,
    authors: getAuthorHTML(work),
    venueParts: [journal, type, year || null].filter(Boolean),
    timestamp: getPublicationTimestamp(work),
    doi,
    pmid,
    url,
  };
}

function renderPublications(publications) {
  const list = document.getElementById("pubs-list");
  if (!list) return;

  if (publications.length === 0) {
    list.innerHTML = '<li class="state-msg">No public ORCID works found.</li>';
    return;
  }

  const sorted = [...publications].sort((a, b) => b.timestamp - a.timestamp);

  list.innerHTML = sorted.map(pub => {
    const links = [];
    if (pub.doi)  links.push(`<a class="pub-link" href="https://doi.org/${escapeHTML(pub.doi)}" target="_blank" rel="noopener noreferrer">DOI</a>`);
    if (pub.pmid) links.push(`<a class="pub-link" href="https://pubmed.ncbi.nlm.nih.gov/${encodeURIComponent(pub.pmid)}/" target="_blank" rel="noopener noreferrer">PubMed</a>`);
    if (pub.url && !pub.doi && !pub.pmid) links.push(`<a class="pub-link" href="${escapeHTML(pub.url)}" target="_blank" rel="noopener noreferrer">Link</a>`);

    return `<li>
      <div class="pub-content">
        <span class="pub-title">${escapeHTML(pub.title)}</span>
        ${pub.authors ? `<span class="pub-authors">${pub.authors}</span>` : ""}
        <span class="pub-venue">${pub.venueParts.map(escapeHTML).join(" &middot; ")}</span>
        ${links.length ? `<div class="pub-links">${links.join("")}</div>` : ""}
      </div>
    </li>`;
  }).join("");
}

async function loadPublications() {
  const list = document.getElementById("pubs-list");
  if (!list) return;

  list.innerHTML = '<li class="state-msg">Loading publications from ORCID...</li>';

  try {
    const works = await fetchORCIDJSON("/works");
    const summaries = (works.group || []).map(pickPreferredSummary).filter(Boolean);
    const detailedWorks = await Promise.all(summaries.map(async summary => {
      if (!summary["put-code"]) return summary;
      try {
        return await fetchORCIDJSON(`/work/${summary["put-code"]}`);
      } catch (err) {
        console.warn("ORCID work detail fetch failed:", err);
        return summary;
      }
    }));

    renderPublications(detailedWorks.map(normalizeWork));
  } catch (err) {
    list.innerHTML = `<li class="state-msg">Could not load ORCID publications. <a href="${ORCID_PROFILE_URL}" target="_blank" rel="noopener noreferrer">View on ORCID</a>.</li>`;
    console.error("ORCID fetch error:", err);
  }
}

function initProfileLinks() {
  document.querySelectorAll("#link-orcid, #link-orcid-pubs, #card-orcid").forEach(link => {
    link.href = ORCID_PROFILE_URL;
  });

  const orcidHandle = document.querySelector("#card-orcid .contact-handle");
  if (orcidHandle) orcidHandle.textContent = ORCID_ID;
}

/* ================================================================
   Fetch and render GitHub repos
   ================================================================ */
function normalizeRepo(repo, relation = "owned") {
  return {
    ...repo,
    relation,
  };
}

function renderRepoCard(repo) {
  const color = LANG_COLORS[repo.language] || "#888";
  const langTag = repo.language
    ? `<span class="repo-lang"><span class="lang-dot" style="background:${color}"></span>${escapeHTML(repo.language)}</span>`
    : "";
  const isContributed = repo.relation === "contributed";
  const cardClass = isContributed ? "repo-card repo-card-contributed" : "repo-card";
  const owner = repo.owner?.login || repo.full_name?.split("/")[0] || GITHUB_USER;
  const displayName = isContributed ? repo.full_name : repo.name;

  return `<a href="${escapeHTML(repo.html_url)}" target="_blank" rel="noopener noreferrer" class="${cardClass}">
    <span class="repo-card-top">
      <span class="repo-name">${escapeHTML(displayName)}</span>
      ${isContributed ? '<span class="repo-badge">Contributed</span>' : ""}
    </span>
    ${isContributed ? `<span class="repo-owner">Owned by ${escapeHTML(owner)}</span>` : ""}
    <p class="repo-desc">${escapeHTML(repo.description || "No description provided.")}</p>
    <div class="repo-meta">
      ${langTag}
      <span title="Stars"><i class="fa-regular fa-star" aria-hidden="true"></i> ${repo.stargazers_count}</span>
      <span title="Forks"><i class="fa-solid fa-code-fork" aria-hidden="true"></i> ${repo.forks_count}</span>
    </div>
  </a>`;
}

async function loadRepos() {
  const grid = document.getElementById("repos-grid");
  if (!grid) return;

  try {
    let repos;

    if (PINNED_REPOS.length > 0) {
      const results = await Promise.all(
        PINNED_REPOS.map(name =>
          fetch(`https://api.github.com/repos/${GITHUB_USER}/${name}`)
            .then(r => r.ok ? r.json() : null)
            .catch(() => null)
        )
      );
      repos = results.filter(Boolean);
    } else {
      const res = await fetch(
        `https://api.github.com/users/${GITHUB_USER}/repos?sort=pushed&per_page=100`
      );
      if (!res.ok) throw new Error(`GitHub API error: ${res.status}`);
      const all = await res.json();
      repos = all
        .filter(r => !r.fork && !r.archived)
        .sort((a, b) => b.stargazers_count - a.stargazers_count)
        .slice(0, MAX_REPOS);
    }

    repos = repos.map(repo => normalizeRepo(repo, "owned"));

    if (CONTRIBUTED_REPOS.length > 0) {
      const contributed = await Promise.all(
        CONTRIBUTED_REPOS.map(fullName =>
          fetch(`https://api.github.com/repos/${fullName}`)
            .then(r => r.ok ? r.json() : null)
            .catch(() => null)
        )
      );
      repos = repos.concat(contributed.filter(Boolean).map(repo => normalizeRepo(repo, "contributed")));
    }

    if (repos.length === 0) {
      grid.innerHTML = `<p class="state-msg">No repositories found. <a href="https://github.com/${GITHUB_USER}" target="_blank" rel="noopener noreferrer">View on GitHub →</a></p>`;
      return;
    }

    grid.innerHTML = repos.map(renderRepoCard).join("");

  } catch (err) {
    grid.innerHTML = `<p class="state-msg">Could not load repositories — <a href="https://github.com/${GITHUB_USER}" target="_blank" rel="noopener noreferrer">view on GitHub →</a></p>`;
    console.error("GitHub fetch error:", err);
  }
}

/* ================================================================
   Mobile nav toggle
   ================================================================ */
function initNav() {
  const toggle = document.querySelector(".nav-toggle");
  const links  = document.getElementById("nav-links");
  if (!toggle || !links) return;

  toggle.addEventListener("click", () => {
    const open = links.classList.toggle("open");
    toggle.setAttribute("aria-expanded", open);
  });

  // Close menu when a nav link is clicked
  links.querySelectorAll("a").forEach(a => {
    a.addEventListener("click", () => {
      links.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
    });
  });
}

/* ================================================================
   Init
   ================================================================ */
document.addEventListener("DOMContentLoaded", () => {
  initNav();
  initProfileLinks();
  loadPublications();
  loadRepos();
});
