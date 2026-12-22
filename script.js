const GITHUB_USERNAME = "compleksityy";
const GITHUB_API = "https://api.github.com/users/" + GITHUB_USERNAME + "/repos?type=public&sort=updated&direction=desc&per_page=100";
const CACHE_KEY = "compleksity-github-repositories-v2";
const CACHE_DURATION = 5 * 60 * 1000;
const LANGUAGE_LIMIT = 4;

const projectGrid = document.getElementById("project-grid");
const projectStatus = document.getElementById("project-status");
const projectSearch = document.getElementById("project-search");
const projectSort = document.getElementById("project-sort");
const languageFilters = document.getElementById("language-filters");
const refreshButton = document.getElementById("refresh-projects");
const repoCount = document.getElementById("repo-count");
const starCount = document.getElementById("star-count");
const githubSync = document.getElementById("github-sync");
const year = document.getElementById("year");

let allProjects = [];
let featuredLanguages = [];
let activeLanguage = "all";
let activeSearch = "";
let activeSort = "updated";
let syncMessage = "Connecting to GitHub";

const LANGUAGE_COLORS = {
  "JavaScript": "#e8c75a",
  "TypeScript": "#6da8ee",
  "Python": "#75a9d8",
  "Rust": "#d99566",
  "HTML": "#e58a68",
  "CSS": "#8d9df0",
  "Shell": "#9bbf86",
  "C#": "#a58bd7",
  "Go": "#78c9d3",
  "Java": "#db9b67",
  "C++": "#83a4e8",
  "PHP": "#a8a5dd"
};

if (year) year.textContent = String(new Date().getFullYear());

function createIcon(name, className) {
  const icon = document.createElement("i");
  icon.setAttribute("data-lucide", name);
  icon.setAttribute("aria-hidden", "true");
  if (className) icon.className = className;
  return icon;
}

function refreshIcons() {
  if (window.lucide && typeof window.lucide.createIcons === "function") {
    window.lucide.createIcons();
  }
}

function readCache() {
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY));
    if (cached && Array.isArray(cached.repositories)) return cached;
  } catch {
    return null;
  }
  return null;
}

function writeCache(repositories) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({
      savedAt: Date.now(),
      repositories: repositories
    }));
  } catch {
    return;
  }
}

function formatCount(value) {
  return new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 1
  }).format(Number(value) || 0);
}

function formatUpdatedDate(value) {
  if (!value) return "date unavailable";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "date unavailable";
  return "updated " + new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric"
  }).format(date);
}

function getPublicProjects(repositories) {
  return repositories
    .filter(function (repository) {
      return !repository.fork &&
        repository.name.toLowerCase() !== GITHUB_USERNAME + ".github.io";
    })
    .sort(function (a, b) {
      return new Date(b.updated_at) - new Date(a.updated_at);
    });
}

function updateSnapshot() {
  const stars = allProjects.reduce(function (total, repository) {
    return total + (Number(repository.stargazers_count) || 0);
  }, 0);

  if (repoCount) repoCount.textContent = formatCount(allProjects.length);
  if (starCount) starCount.textContent = formatCount(stars);
  if (githubSync) githubSync.textContent = syncMessage;
}

function setStatus(visible, total) {
  if (!projectStatus) return;
  if (total === 0) {
    projectStatus.textContent = syncMessage;
    return;
  }
  projectStatus.textContent = visible + " of " + total + " projects" + (syncMessage ? " · " + syncMessage : "");
}

function createFilterButton(label, value, count) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "filter-chip" + (activeLanguage === value ? " is-active" : "");
  button.dataset.language = value;
  button.setAttribute("aria-pressed", activeLanguage === value ? "true" : "false");
  button.textContent = count === undefined ? label : label + " " + count;
  button.addEventListener("click", function () {
    activeLanguage = value;
    renderFilters();
    renderProjects();
  });
  return button;
}

function renderFilters() {
  if (!languageFilters) return;

  const counts = Object.create(null);
  allProjects.forEach(function (repository) {
    const language = repository.language || "Other";
    counts[language] = (counts[language] || 0) + 1;
  });

  const ranked = Object.keys(counts).filter(function (language) {
    return language !== "Other";
  }).sort(function (a, b) {
    return counts[b] - counts[a] || a.localeCompare(b);
  });

  featuredLanguages = ranked.slice(0, LANGUAGE_LIMIT);
  const hasOther = ranked.length > LANGUAGE_LIMIT || counts.Other > 0;

  if (activeLanguage !== "all" && activeLanguage !== "other" && featuredLanguages.indexOf(activeLanguage) === -1) {
    activeLanguage = "all";
  }

  languageFilters.replaceChildren();
  languageFilters.append(createFilterButton("All", "all", allProjects.length));

  featuredLanguages.forEach(function (language) {
    languageFilters.append(createFilterButton(language, language, counts[language]));
  });

  if (hasOther) {
    const otherCount = allProjects.length - featuredLanguages.reduce(function (sum, language) {
      return sum + counts[language];
    }, 0);
    languageFilters.append(createFilterButton("Other", "other", otherCount));
  }

  refreshIcons();
}

function createProjectCard(repository) {
  const card = document.createElement("a");
  card.className = "project-card";
  card.href = repository.html_url;
  card.target = "_blank";
  card.rel = "noopener noreferrer";
  card.setAttribute("aria-label", repository.name + " on GitHub");

  const top = document.createElement("div");
  top.className = "project-card-top";

  const language = document.createElement("span");
  language.className = "project-language";
  const languageDot = document.createElement("span");
  languageDot.className = "language-dot";
  const languageName = repository.language || "Other";
  languageDot.style.setProperty("--language-color", LANGUAGE_COLORS[languageName] || "#83b5ff");
  language.append(languageDot, document.createTextNode(languageName));

  const updated = document.createElement("span");
  updated.className = "project-updated";
  updated.textContent = formatUpdatedDate(repository.updated_at);
  top.append(language, updated);

  const title = document.createElement("h3");
  title.textContent = repository.name;

  const description = document.createElement("p");
  description.className = "project-card-description";
  description.textContent = repository.description || "A public project. Open the repository to explore the code.";

  const bottom = document.createElement("div");
  bottom.className = "project-card-bottom";

  const stats = document.createElement("span");
  stats.className = "project-stats";

  const stars = document.createElement("span");
  stars.className = "project-stat";
  stars.append(createIcon("star"), document.createTextNode(formatCount(repository.stargazers_count)));

  const forks = document.createElement("span");
  forks.className = "project-stat";
  forks.append(createIcon("git-fork"), document.createTextNode(formatCount(repository.forks_count)));

  stats.append(stars, forks);

  const arrow = document.createElement("span");
  arrow.className = "project-arrow";
  arrow.append(createIcon("arrow-up-right"));
  bottom.append(stats, arrow);

  card.append(top, title, description, bottom);
  return card;
}

function renderEmptyState(title, description, showReset) {
  if (!projectGrid) return;

  const state = document.createElement("div");
  state.className = "empty-state";
  state.append(createIcon("search-x"));

  const heading = document.createElement("h3");
  heading.textContent = title;

  const message = document.createElement("p");
  message.textContent = description;
  state.append(heading, message);

  if (showReset) {
    const reset = document.createElement("button");
    reset.type = "button";
    reset.textContent = "Clear filters";
    reset.addEventListener("click", function () {
      activeLanguage = "all";
      activeSearch = "";
      if (projectSearch) projectSearch.value = "";
      renderFilters();
      renderProjects();
    });
    state.append(reset);
  }

  projectGrid.append(state);
}

function renderProjects() {
  if (!projectGrid) return;

  const query = activeSearch.trim().toLowerCase();
  let visible = allProjects.filter(function (repository) {
    const matchesLanguage = activeLanguage === "all" ||
      (activeLanguage === "other"
        ? !repository.language || featuredLanguages.indexOf(repository.language) === -1
        : repository.language === activeLanguage);

    const searchable = [
      repository.name,
      repository.description || "",
      repository.language || ""
    ].join(" ").toLowerCase();

    return matchesLanguage && (!query || searchable.indexOf(query) !== -1);
  });

  if (activeSort === "stars") {
    visible.sort(function (a, b) {
      return (b.stargazers_count || 0) - (a.stargazers_count || 0);
    });
  } else if (activeSort === "name") {
    visible.sort(function (a, b) {
      return a.name.localeCompare(b.name);
    });
  } else {
    visible.sort(function (a, b) {
      return new Date(b.updated_at) - new Date(a.updated_at);
    });
  }

  projectGrid.replaceChildren();

  if (!visible.length) {
    renderEmptyState(
      allProjects.length ? "Nothing found this time." : "No public projects found.",
      allProjects.length
        ? "Try a different search or language, or clear the filters."
        : "The public repository feed is empty. Check GitHub directly for the latest work.",
      allProjects.length > 0
    );
  } else {
    visible.forEach(function (repository) {
      projectGrid.append(createProjectCard(repository));
    });
  }

  projectGrid.setAttribute("aria-busy", "false");
  setStatus(visible.length, allProjects.length);
  updateSnapshot();
  refreshIcons();
}

async function loadRepositories(forceRefresh) {
  if (!projectGrid) return;

  const cached = readCache();
  const isFresh = cached && Date.now() - cached.savedAt < CACHE_DURATION;

  if (!forceRefresh && isFresh) {
    allProjects = getPublicProjects(cached.repositories);
    syncMessage = "cached · " + formatUpdatedDate(cached.savedAt).replace("updated ", "");
    renderFilters();
    renderProjects();
    return;
  }

  if (cached && !forceRefresh) {
    allProjects = getPublicProjects(cached.repositories);
    syncMessage = "showing saved data";
    renderFilters();
    renderProjects();
  } else if (!allProjects.length) {
    projectGrid.setAttribute("aria-busy", "true");
    syncMessage = "connecting to GitHub";
    updateSnapshot();
  }

  if (refreshButton) {
    refreshButton.disabled = true;
    refreshButton.setAttribute("aria-busy", "true");
  }

  try {
    const response = await fetch(GITHUB_API, {
      headers: { Accept: "application/vnd.github+json" }
    });

    if (!response.ok) {
      if (response.status === 403 || response.status === 429) {
        throw new Error("GitHub rate limit reached");
      }
      throw new Error("GitHub returned " + response.status);
    }

    const repositories = await response.json();
    if (!Array.isArray(repositories)) {
      throw new Error("Unexpected GitHub response");
    }

    writeCache(repositories);
    allProjects = getPublicProjects(repositories);
    syncMessage = "synced just now";
    renderFilters();
    renderProjects();
  } catch (error) {
    if (cached && Array.isArray(cached.repositories)) {
      allProjects = getPublicProjects(cached.repositories);
      syncMessage = "offline · showing saved data";
      renderFilters();
      renderProjects();
    } else {
      allProjects = [];
      syncMessage = error && error.message === "GitHub rate limit reached"
        ? "GitHub rate limit reached"
        : "couldn't reach GitHub";
      renderFilters();
      renderProjects();
    }
  } finally {
    if (refreshButton) {
      refreshButton.disabled = false;
      refreshButton.removeAttribute("aria-busy");
    }
  }
}

if (projectSearch) {
  projectSearch.addEventListener("input", function (event) {
    activeSearch = event.target.value;
    renderProjects();
  });
}

if (projectSort) {
  projectSort.addEventListener("change", function (event) {
    activeSort = event.target.value;
    renderProjects();
  });
}

if (refreshButton) {
  refreshButton.addEventListener("click", function () {
    syncMessage = "refreshing";
    updateSnapshot();
    loadRepositories(true);
  });
}

document.addEventListener("keydown", function (event) {
  if (event.key === "/" && !event.ctrlKey && !event.metaKey && !event.altKey) {
    const target = event.target;
    const isTyping = target && (
      target.tagName === "INPUT" ||
      target.tagName === "TEXTAREA" ||
      target.isContentEditable
    );
    if (!isTyping && projectSearch) {
      event.preventDefault();
      projectSearch.focus();
    }
  }
  if (event.key === "Escape" && document.activeElement === projectSearch && projectSearch) {
    projectSearch.value = "";
    activeSearch = "";
    renderProjects();
    projectSearch.blur();
  }
});

loadRepositories(false);
refreshIcons();