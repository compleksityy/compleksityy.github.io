const USERNAME = "compleksityy";
const API = `https://api.github.com/users/${USERNAME}/repos?type=public&sort=updated&direction=desc&per_page=100`;
const CACHE_KEY = "compleksity-portfolio-projects-v4";
const CACHE_MS = 5 * 60 * 1000;
const MAX_PROJECTS = 7;

const projectList = document.getElementById("project-list");
const feedNote = document.getElementById("feed-note");
const year = document.getElementById("year");

if (year) year.textContent = String(new Date().getFullYear());

function icons() {
  if (window.lucide && typeof window.lucide.createIcons === "function") {
    window.lucide.createIcons();
  }
}

function getCache() {
  try {
    const value = JSON.parse(localStorage.getItem(CACHE_KEY));
    return value && Array.isArray(value.repositories) ? value : null;
  } catch {
    return null;
  }
}

function saveCache(repositories) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ savedAt: Date.now(), repositories }));
  } catch {}
}

function shortDate(dateString) {
  if (!dateString) return "";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric" }).format(date);
}

function makeRow(repository, index) {
  const link = document.createElement("a");
  link.className = "project-row";
  link.href = repository.html_url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.setAttribute("aria-label", `View ${repository.name} on GitHub`);

  const number = document.createElement("span");
  number.className = "project-number";
  number.textContent = String(index + 1).padStart(2, "0");

  const name = document.createElement("span");
  name.className = "project-name";
  name.textContent = repository.name;

  const description = document.createElement("span");
  description.className = "project-description";
  description.textContent = repository.description || "An experiment in progress. Explore the repository.";

  const meta = document.createElement("span");
  meta.className = "project-meta";
  meta.textContent = [repository.language, shortDate(repository.updated_at)].filter(Boolean).join(" · ");

  const arrow = document.createElement("i");
  arrow.className = "project-arrow";
  arrow.setAttribute("data-lucide", "arrow-up-right");
  arrow.setAttribute("aria-hidden", "true");

  link.append(number, name, description, meta, arrow);
  return link;
}

function render(repositories, message) {
  if (!projectList) return;
  const projects = repositories
    .filter(repo => !repo.fork && repo.name.toLowerCase() !== USERNAME + ".github.io")
    .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))
    .slice(0, MAX_PROJECTS);

  projectList.replaceChildren();
  projects.forEach((repo, index) => projectList.append(makeRow(repo, index)));

  if (!projects.length) {
    const empty = document.createElement("p");
    empty.className = "feed-note";
    empty.textContent = "No public projects found. Visit GitHub for the full list.";
    projectList.append(empty);
  }

  projectList.setAttribute("aria-busy", "false");
  if (feedNote) feedNote.textContent = message;
  icons();
}

async function loadProjects() {
  const cached = getCache();
  if (cached && Date.now() - cached.savedAt < CACHE_MS) {
    render(cached.repositories, "A selection of public repositories.");
    return;
  }
  if (cached) render(cached.repositories, "Showing saved projects while GitHub refreshes.");

  try {
    const response = await fetch(API, { headers: { Accept: "application/vnd.github+json" } });
    if (!response.ok) throw new Error("GitHub API request failed");
    const repositories = await response.json();
    if (!Array.isArray(repositories)) throw new Error("Invalid GitHub response");
    saveCache(repositories);
    render(repositories, "A selection of public repositories.");
  } catch {
    if (cached) {
      render(cached.repositories, "Showing saved projects. GitHub is currently unavailable.");
    } else {
      render([], "Couldn't load projects right now.");
    }
  }
}

loadProjects();
icons();

(function initScene() {
  const canvas = document.getElementById("ambient-canvas");
  if (!canvas || !window.THREE) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.z = 7;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  } catch {
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
  renderer.setClearColor(0x000000, 0);

  const group = new THREE.Group();
  scene.add(group);

  const geometry = new THREE.IcosahedronGeometry(1.5, 4);
  const material = new THREE.MeshPhysicalMaterial({
    color: 0x1d62c8,
    metalness: 0.65,
    roughness: 0.23,
    transmission: 0.12,
    transparent: true,
    opacity: 0.82,
    clearcoat: 0.9,
    clearcoatRoughness: 0.18,
    wireframe: false
  });
  const orb = new THREE.Mesh(geometry, material);
  group.add(orb);

  const wire = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.54, 2),
    new THREE.MeshBasicMaterial({ color: 0x3988ff, wireframe: true, transparent: true, opacity: 0.16 })
  );
  group.add(wire);

  const ringMaterial = new THREE.MeshBasicMaterial({ color: 0x3988ff, transparent: true, opacity: 0.28 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.004, 8, 180), ringMaterial);
  ring.rotation.x = 1.0;
  ring.rotation.y = -0.3;
  group.add(ring);

  const pointLight = new THREE.PointLight(0x5599ff, 22, 12);
  pointLight.position.set(2.4, 2.2, 3.2);
  scene.add(pointLight);

  const ambientLight = new THREE.AmbientLight(0x4169a4, 1.4);
  scene.add(ambientLight);

  const mouse = { x: 0, y: 0 };
  let width = 0;
  let height = 0;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.position.z = width < 700 ? 8.2 : 6.8;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener("resize", resize, { passive: true });

  window.addEventListener("pointermove", event => {
    mouse.x = (event.clientX / window.innerWidth - 0.5) * 2;
    mouse.y = (event.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });

  let frame = 0;
  function animate() {
    if (document.hidden) {
      requestAnimationFrame(animate);
      return;
    }
    frame += 0.006;
    group.rotation.y += ((mouse.x * 0.18) - group.rotation.y) * 0.018;
    group.rotation.x += ((-mouse.y * 0.11) - group.rotation.x) * 0.018;
    orb.rotation.y += reduceMotion ? 0 : 0.0018;
    orb.rotation.x += reduceMotion ? 0 : 0.0007;
    wire.rotation.copy(orb.rotation);
    ring.rotation.z = Math.sin(frame * 0.6) * 0.08;
    group.position.y = reduceMotion ? 0 : Math.sin(frame) * 0.045;
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }
  animate();
})();