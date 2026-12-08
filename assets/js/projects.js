
const grid = document.getElementById("projectGrid");
const searchInput = document.getElementById("searchInput");
const categoryFilter = document.getElementById("categoryFilter");
const difficultyFilter = document.getElementById("difficultyFilter");
const timeFilter = document.getElementById("timeFilter");
const resultCount = document.getElementById("resultCount");
const emptyState = document.getElementById("emptyState");
const savedToggle = document.getElementById("savedToggle");
const surpriseBtn = document.getElementById("surpriseBtn");
const dialog = document.getElementById("projectDialog");
const dialogContent = document.getElementById("dialogContent");
const dialogClose = document.getElementById("dialogClose");

let projects = [];
let savedOnly = false;
let savedIds = [];

try {
  savedIds = JSON.parse(localStorage.getItem("welvox-project-saves") || "[]");
  if (!Array.isArray(savedIds)) savedIds = [];
} catch {
  savedIds = [];
}

function saveToDevice() {
  try {
    localStorage.setItem("welvox-project-saves", JSON.stringify(savedIds));
  } catch {
    alert("Your browser could not save this idea. Check its storage settings.");
  }
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function renderProjects() {
  const query = searchInput.value.trim().toLowerCase();
  const category = categoryFilter.value;
  const difficulty = difficultyFilter.value;
  const time = timeFilter.value;

  const filtered = projects.filter(project => {
    const searchable = [
      project.title,
      project.description,
      project.category,
      ...(project.tools || []),
      ...(project.skills || [])
    ].join(" ").toLowerCase();

    const matchesSearch = searchable.includes(query);
    const matchesCategory = category === "all" || project.category === category;
    const matchesDifficulty = difficulty === "all" || project.difficulty === difficulty;
    const matchesTime = time === "all" || project.durationGroup === time;
    const matchesSaved = !savedOnly || savedIds.includes(project.id);

    return matchesSearch && matchesCategory &&
      matchesDifficulty && matchesTime && matchesSaved;
  });

  resultCount.textContent = `${filtered.length} project${filtered.length === 1 ? "" : "s"} found`;
  emptyState.hidden = filtered.length !== 0;

  grid.innerHTML = filtered.map(project => {
    const saved = savedIds.includes(project.id);

    return `
      <article class="project-card">
        <div class="card-top">
          <span class="category-tag">${escapeHTML(project.category)}</span>
          <button class="save-button ${saved ? "is-saved" : ""}"
            data-save="${escapeHTML(project.id)}"
            aria-label="${saved ? "Remove saved idea" : "Save idea"}"
            aria-pressed="${saved}">${saved ? "♥" : "♡"}</button>
        </div>
        <h3>${escapeHTML(project.title)}</h3>
        <p>${escapeHTML(project.description)}</p>
        <div class="card-meta">
          <span>${escapeHTML(project.difficulty)}</span>
          <span>${escapeHTML(project.duration)}</span>
        </div>
        <button class="card-open" data-open="${escapeHTML(project.id)}">
          View project blueprint <span>↗</span>
        </button>
      </article>
    `;
  }).join("");
}

function toggleSave(id) {
  if (savedIds.includes(id)) {
    savedIds = savedIds.filter(item => item !== id);
  } else {
    savedIds.push(id);
  }

  saveToDevice();
  renderProjects();
}

function openProject(id) {
  const project = projects.find(item => item.id === id);
  if (!project) return;

  dialogContent.innerHTML = `
    <div class="dialog-content">
      <span class="category-tag">${escapeHTML(project.category)}</span>
      <h2>${escapeHTML(project.title)}</h2>
      <p>${escapeHTML(project.description)}</p>
      <p><strong>Difficulty:</strong> ${escapeHTML(project.difficulty)}
        &nbsp; · &nbsp; <strong>Estimated time:</strong> ${escapeHTML(project.duration)}</p>

      <h3>What you'll build</h3>
      <p>${escapeHTML(project.outcome)}</p>

      <h3>Tools you'll need</h3>
      <ul>${project.tools.map(tool => `<li>${escapeHTML(tool)}</li>`).join("")}</ul>

      <h3>Skills you'll practise</h3>
      <ul>${project.skills.map(skill => `<li>${escapeHTML(skill)}</li>`).join("")}</ul>

      <h3>Your build roadmap</h3>
      <ol>${project.steps.map(step => `<li>${escapeHTML(step)}</li>`).join("")}</ol>

      <button class="primary-button" id="dialogSave" type="button">
        ${savedIds.includes(id) ? "Remove from saved" : "Save this project"} <span>♡</span>
      </button>
    </div>
  `;

  dialog.showModal();

  document.getElementById("dialogSave").addEventListener("click", () => {
    toggleSave(id);
    openProject(id);
  });
}

grid.addEventListener("click", event => {
  const saveButton = event.target.closest("[data-save]");
  const openButton = event.target.closest("[data-open]");

  if (saveButton) toggleSave(saveButton.dataset.save);
  if (openButton) openProject(openButton.dataset.open);
});

[searchInput, categoryFilter, difficultyFilter, timeFilter].forEach(control => {
  control.addEventListener("input", renderProjects);
  control.addEventListener("change", renderProjects);
});

savedToggle.addEventListener("click", () => {
  savedOnly = !savedOnly;
  savedToggle.setAttribute("aria-pressed", String(savedOnly));
  savedToggle.textContent = savedOnly ? "Show all ideas" : "♡ Saved ideas";
  renderProjects();
});

surpriseBtn.addEventListener("click", () => {
  const pool = savedOnly
    ? projects.filter(project => savedIds.includes(project.id))
    : projects;

  if (!pool.length) {
    alert("No saved ideas yet. Save a project first or show all ideas.");
    return;
  }

  const chosen = pool[Math.floor(Math.random() * pool.length)];
  openProject(chosen.id);
});

dialogClose.addEventListener("click", () => dialog.close());

dialog.addEventListener("click", event => {
  if (event.target === dialog) dialog.close();
});

async function loadProjects() {
  try {
    const response = await fetch("data/projects.json");

    if (!response.ok) {
      throw new Error("Could not load the project catalogue.");
    }

    projects = await response.json();

    if (!Array.isArray(projects)) {
      throw new Error("The project catalogue format is invalid.");
    }

    renderProjects();
  } catch (error) {
    resultCount.textContent = "Project ideas could not be loaded.";
    grid.innerHTML = "";
    emptyState.hidden = false;
    emptyState.textContent = "Please refresh the page. If the problem continues, check data/projects.json.";
    console.error(error);
  }
}

loadProjects();
