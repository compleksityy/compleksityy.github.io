const GITHUB_USERNAME = "compleksityy";
const GITHUB_API = "https://api.github.com/users/" + GITHUB_USERNAME + "/repos?type=public&sort=updated&direction=desc&per_page=100";
const CACHE_KEY = "compleksity-github-projects-v3";
const CACHE_DURATION = 5 * 60 * 1000;
const MAX_PROJECTS = 6;

const projectGrid = document.getElementById("project-grid");
const projectStatus = document.getElementById("project-status");
const year = document.getElementById("year");

if (year) year.textContent = String(new Date().getFullYear());

function refreshIcons() {
  if (window.lucide && typeof window.lucide.createIcons === "function") {
    window.lucide.createIcons();
  }
}

function readCache() {
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY));
    return cached && Array.isArray(cached.repositories) ? cached : null;
  } catch {
    return null;
  }
}

function writeCache(repositories) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({
      savedAt: Date.now(),
      repositories: repositories
    }));
  } catch {
    // The live feed still works when browser storage is unavailable.
  }
}

function formatUpdatedDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", {
    month: "short",
    year: "numeric"
  }).format(date);
}

function getProjects(repositories) {
  return repositories
    .filter(function (repository) {
      return !repository.fork &&
        repository.name.toLowerCase() !== GITHUB_USERNAME + ".github.io";
    })
    .sort(function (a, b) {
      return new Date(b.updated_at) - new Date(a.updated_at);
    })
    .slice(0, MAX_PROJECTS);
}

function createProjectCard(repository) {
  const card = document.createElement("a");
  card.className = "project-card";
  card.href = repository.html_url;
  card.target = "_blank";
  card.rel = "noopener noreferrer";
  card.setAttribute("aria-label", "View " + repository.name + " on GitHub");

  const top = document.createElement("div");
  top.className = "project-card-top";

  const language = document.createElement("span");
  language.className = "project-language";

  const dot = document.createElement("span");
  dot.className = "language-dot";
  dot.setAttribute("aria-hidden", "true");

  language.append(dot, document.createTextNode(repository.language || "Project"));

  const updated = document.createElement("span");
  updated.className = "project-updated";
  updated.textContent = formatUpdatedDate(repository.updated_at);

  top.append(language, updated);

  const title = document.createElement("h3");
  title.textContent = repository.name;

  const description = document.createElement("p");
  description.className = "project-card-description";
  description.textContent = repository.description ||
    "A small project. Visit the repository to explore the code.";

  const bottom = document.createElement("div");
  bottom.className = "project-card-bottom";

  const open = document.createElement("span");
  open.className = "project-open";
  open.append(document.createTextNode("View project"));
  const arrow = document.createElement("i");
  arrow.setAttribute("data-lucide", "arrow-up-right");
  arrow.setAttribute("aria-hidden", "true");
  open.append(arrow);

  bottom.append(open);
  card.append(top, title, description, bottom);

  return card;
}

function renderProjects(repositories, status) {
  if (!projectGrid) return;

  const projects = getProjects(repositories);
  projectGrid.replaceChildren();

  if (!projects.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "Couldn't find any public projects. Visit GitHub to see the full list.";
    projectGrid.append(empty);
  } else {
    projects.forEach(function (repository) {
      projectGrid.append(createProjectCard(repository));
    });
  }

  projectGrid.setAttribute("aria-busy", "false");
  if (projectStatus) {
    const dot = document.createElement("span");
    dot.className = "online-dot";
    dot.setAttribute("aria-hidden", "true");
    projectStatus.replaceChildren(dot, document.createTextNode(status));
  }

  refreshIcons();
}

async function loadRepositories() {
  const cached = readCache();
  const fresh = cached && Date.now() - cached.savedAt < CACHE_DURATION;

  if (fresh) {
    renderProjects(cached.repositories, "Latest projects · live from GitHub");
    return;
  }

  if (cached) {
    renderProjects(cached.repositories, "Showing saved projects while checking GitHub");
  }

  try {
    const response = await fetch(GITHUB_API, {
      headers: { Accept: "application/vnd.github+json" }
    });

    if (!response.ok) throw new Error("GitHub returned " + response.status);

    const repositories = await response.json();
    if (!Array.isArray(repositories)) throw new Error("Unexpected GitHub response");

    writeCache(repositories);
    renderProjects(repositories, "Latest projects · live from GitHub");
  } catch {
    if (cached) {
      renderProjects(cached.repositories, "Showing saved projects · GitHub is unavailable");
      return;
    }

    renderProjects([], "Couldn't connect to GitHub · try again later");
  }
}

loadRepositories();
refreshIcons();