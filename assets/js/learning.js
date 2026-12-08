
(() => {
  const grid = document.getElementById("pathGrid");
  const search = document.getElementById("pathSearch");
  const filters = document.getElementById("pathFilters");
  const count = document.getElementById("pathCount");
  const empty = document.getElementById("noPaths");

  if (!grid || !search || !filters || !count || !empty) return;

  const STORAGE_KEY = "welvoxhub-learning-progress-v1";
  let paths = [];
  let activeFilter = "all";
  let progress = {};

  try {
    progress = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    if (!progress || typeof progress !== "object" || Array.isArray(progress)) {
      progress = {};
    }
  } catch {
    progress = {};
  }

  const safeText = (value) => String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);

  function completedCount(path) {
    const completed = progress[path.id] || [];
    return completed.filter(index =>
      Number.isInteger(index) &&
      index >= 0 &&
      index < path.steps.length
    ).length;
  }

  function render() {
    const term = search.value.trim().toLowerCase();

    const filtered = paths.filter(path => {
      const categoryMatch =
        activeFilter === "all" || path.category === activeFilter;

      const searchText = [
        path.title,
        path.description,
        path.level,
        path.category
      ].join(" ").toLowerCase();

      return categoryMatch && searchText.includes(term);
    });

    count.textContent = `${filtered.length} LEARNING PATHS`;

    grid.innerHTML = filtered.map((path, index) => {
      const done = completedCount(path);
      const total = path.steps.length;
      const percent = total ? Math.round(done / total * 100) : 0;

      const steps = path.steps.map((step, stepIndex) => {
        const checked = (progress[path.id] || []).includes(stepIndex);

        return `
          <label class="path-step">
            <input
              type="checkbox"
              data-path="${safeText(path.id)}"
              data-step="${stepIndex}"
              ${checked ? "checked" : ""}
            >
            <span>
              <a href="${safeText(step.url)}"
                 target="_blank"
                 rel="noopener noreferrer">${safeText(step.title)} ↗</a>
              <br>${safeText(step.description)}
            </span>
          </label>
        `;
      }).join("");

      return `
        <article class="path-card" data-card="${safeText(path.id)}"
          style="animation-delay:${Math.min(index * 50, 250)}ms">
          <div class="path-card-top">
            <span class="path-category">${safeText(path.category)}</span>
            <span class="path-level">${safeText(path.level)}</span>
          </div>
          <h3>${safeText(path.title)}</h3>
          <p>${safeText(path.description)}</p>
          <div class="path-stats">
            <span>${safeText(path.duration)}</span>
            <span>${total} learning steps</span>
          </div>
          <div class="path-progress">
            <span style="width:${percent}%"></span>
          </div>
          <div class="path-card-bottom">
            <span class="progress-label">${done}/${total} completed · ${percent}%</span>
            <button class="path-action" type="button"
              data-toggle="${safeText(path.id)}"
              aria-expanded="false">View path +</button>
          </div>
          <div class="path-details">
            <h4>Your learning checklist</h4>
            ${steps}
          </div>
        </article>
      `;
    }).join("");

    empty.hidden = filtered.length !== 0;
    grid.hidden = filtered.length === 0;
  }

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch (error) {
      console.warn("Progress could not be saved on this device.", error);
    }
  }

  filters.addEventListener("click", event => {
    const button = event.target.closest("[data-filter]");
    if (!button) return;

    activeFilter = button.dataset.filter;

    filters.querySelectorAll("[data-filter]").forEach(item => {
      const selected = item === button;
      item.classList.toggle("active", selected);
      item.setAttribute("aria-pressed", String(selected));
    });

    render();
  });

  search.addEventListener("input", render);

  grid.addEventListener("click", event => {
    const button = event.target.closest("[data-toggle]");
    if (!button) return;

    const card = button.closest(".path-card");
    const expanded = card.classList.toggle("expanded");

    button.textContent = expanded ? "Close path −" : "View path +";
    button.setAttribute("aria-expanded", String(expanded));
  });

  grid.addEventListener("change", event => {
    const checkbox = event.target.closest("[data-step]");
    if (!checkbox) return;

    const pathId = checkbox.dataset.path;
    const stepIndex = Number(checkbox.dataset.step);

    const path = paths.find(item => item.id === pathId);
    if (!path || !Number.isInteger(stepIndex) ||
        stepIndex < 0 || stepIndex >= path.steps.length) return;

    const completed = new Set(progress[pathId] || []);

    if (checkbox.checked) {
      completed.add(stepIndex);
    } else {
      completed.delete(stepIndex);
    }

    progress[pathId] = [...completed].sort((a, b) => a - b);
    saveProgress();
    render();

    const card = grid.querySelector(`[data-card="${pathId}"]`);
    if (card) {
      card.classList.add("expanded");
      const toggle = card.querySelector("[data-toggle]");
      toggle.textContent = "Close path −";
      toggle.setAttribute("aria-expanded", "true");
    }
  });

  fetch("data/learning-paths.json")
    .then(response => {
      if (!response.ok) throw new Error("Learning data could not load.");
      return response.json();
    })
    .then(data => {
      if (!Array.isArray(data)) throw new Error("Invalid learning data.");

      paths = data.filter(path =>
        path &&
        typeof path.id === "string" &&
        typeof path.title === "string" &&
        Array.isArray(path.steps) &&
        path.steps.every(step =>
          step &&
          typeof step.title === "string" &&
          typeof step.description === "string" &&
          typeof step.url === "string" &&
          /^https:\/\//i.test(step.url)
        )
      );

      render();
    })
    .catch(error => {
      console.error(error);
      count.textContent = "LEARNING PATHS COULD NOT LOAD";
      grid.hidden = true;
      empty.hidden = false;
      empty.querySelector("h3").textContent = "We couldn't load the learning paths.";
      empty.querySelector("p").textContent =
        "Check data/learning-paths.json and refresh the page.";
    });
})();
