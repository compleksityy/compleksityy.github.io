const GITHUB_USERNAME = "compleksityy";
const GITHUB_API = `https://api.github.com/users/${GITHUB_USERNAME}/repos?type=public&sort=updated&direction=desc&per_page=100`;
const CACHE_KEY = "compleksity-github-repositories";
const CACHE_DURATION = 5 * 60 * 1000;

const projectList = document.getElementById("project-list");
const projectStatus = document.getElementById("project-status");
const refreshButton = document.getElementById("refresh-projects");
const year = document.getElementById("year");

if (year) year.textContent = new Date().getFullYear();

function setStatus(message) {
  if (projectStatus) projectStatus.textContent = message;
}

function readCache() {
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY));
    if (cached && Array.isArray(cached.repositories)) return cached;
  } catch {
    // Ignore invalid or unavailable browser storage.
  }
  return null;
}

function writeCache(repositories) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({
      savedAt: Date.now(),
      repositories
    }));
  } catch {
    // The site still works when browser storage is unavailable.
  }
}

function formatUpdatedDate(dateString) {
  if (!dateString) return "";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "";
  return `updated ${new Intl.DateTimeFormat("en-GB", {
    month: "short",
    year: "numeric"
  }).format(date)}`;
}

function createProjectElement(repository) {
  const link = document.createElement("a");
  link.className = "project";
  link.href = repository.html_url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";

  const name = document.createElement("span");
  name.className = "project-name";
  name.textContent = repository.name;

  const description = document.createElement("span");
  description.className = "project-description";
  description.textContent = repository.description || "No description set on GitHub.";

  const metadata = document.createElement("span");
  metadata.className = "project-tech";
  const details = [];
  if (repository.language) details.push(repository.language);
  if (repository.archived) details.push("archived");
  const updated = formatUpdatedDate(repository.updated_at);
  if (updated) details.push(updated);
  metadata.textContent = details.join(" / ");

  const arrow = document.createElement("span");
  arrow.className = "project-link";
  arrow.textContent = "↗";
  arrow.setAttribute("aria-hidden", "true");

  link.append(name, description, metadata, arrow);
  return link;
}

function renderRepositories(repositories, message) {
  if (!projectList) return;

  projectList.replaceChildren();

  if (!repositories.length) {
    const empty = document.createElement("p");
    empty.className = "project-message";
    empty.textContent = "No public repositories to show yet.";
    projectList.append(empty);
    setStatus(message || "0 repositories");
    return;
  }

  repositories.forEach(repository => {
    projectList.append(createProjectElement(repository));
  });

  setStatus(message || `${repositories.length} public ${repositories.length === 1 ? "repository" : "repositories"}`);
}

function getPublicProjects(repositories) {
  return repositories
    .filter(repository =>
      !repository.fork &&
      repository.name.toLowerCase() !== `${GITHUB_USERNAME}.github.io`
    )
    .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));
}

async function loadRepositories(forceRefresh = false) {
  if (!projectList) return;

  const cached = readCache();
  const cacheIsFresh = cached && Date.now() - cached.savedAt < CACHE_DURATION;

  if (!forceRefresh && cacheIsFresh) {
    const projects = getPublicProjects(cached.repositories);
    renderRepositories(projects, `${projects.length} public ${projects.length === 1 ? "repository" : "repositories"}`);
    return;
  }

  if (cached && !forceRefresh) {
    renderRepositories(
      getPublicProjects(cached.repositories),
      "Showing saved projects while checking GitHub…"
    );
  } else {
    setStatus("Loading repositories…");
  }

  if (refreshButton) {
    refreshButton.disabled = true;
    refreshButton.textContent = "loading…";
  }

  try {
    const response = await fetch(GITHUB_API, {
      headers: { Accept: "application/vnd.github+json" }
    });

    if (!response.ok) {
      if (response.status === 403 || response.status === 429) {
        throw new Error("GitHub's API rate limit has been reached. Try again in a little while.");
      }
      throw new Error(`GitHub returned ${response.status}.`);
    }

    const repositories = await response.json();
    if (!Array.isArray(repositories)) {
      throw new Error("GitHub returned an unexpected response.");
    }

    writeCache(repositories);
    const projects = getPublicProjects(repositories);
    renderRepositories(projects);
  } catch (error) {
    if (cached && Array.isArray(cached.repositories)) {
      const projects = getPublicProjects(cached.repositories);
      renderRepositories(projects, "Couldn't reach GitHub. Showing saved projects.");
    } else {
      projectList.replaceChildren();
      const message = document.createElement("p");
      message.className = "project-message";
      message.textContent = "Couldn't load repositories. Check your connection or open GitHub directly.";
      projectList.append(message);
      setStatus("GitHub unavailable");
    }
  } finally {
    if (refreshButton) {
      refreshButton.disabled = false;
      refreshButton.textContent = "refresh ↻";
    }
  }
}

if (refreshButton) {
  refreshButton.addEventListener("click", () => loadRepositories(true));
}

loadRepositories();
