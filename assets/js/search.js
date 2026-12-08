
(() => {
  "use strict";

  const DATA_FILES = [
    { file: "data/skills.json", type: "Skill", page: "skills.html" },
    { file: "data/ai-tools.json", type: "AI Tool", page: "ai-tools.html" },
    { file: "data/opportunities.json", type: "Opportunity", page: "opportunities.html" },
    { file: "data/startups.json", type: "Startup", page: "startups.html" },
    { file: "data/creators.json", type: "Creator", page: "creators.html" },
    { file: "data/projects.json", type: "Project", page: "projects.html" },
    { file: "data/learning-paths.json", type: "Learning", page: "learning.html" }
  ];

  const el = {
    form: document.getElementById("globalSearchForm"),
    input: document.getElementById("globalSearchInput"),
    grid: document.getElementById("resultsGrid"),
    count: document.getElementById("resultCount"),
    total: document.getElementById("totalCount"),
    label: document.getElementById("activeSearchLabel"),
    empty: document.getElementById("emptyState"),
    error: document.getElementById("loadError"),
    clear: document.getElementById("clearSearch"),
    reset: document.getElementById("resetSearch"),
    filters: document.getElementById("filterBar"),
    year: document.getElementById("year")
  };

  let resources = [];
  let activeFilter = "all";
  let searchTerm = "";

  if (el.year) {
    el.year.textContent = new Date().getFullYear();
  }

  function text(value) {
    return typeof value === "string" ? value : "";
  }

  function safeUrl(value) {
    if (typeof value !== "string") return "";

    try {
      const url = new URL(value, window.location.href);

      if (url.protocol === "https:" || url.protocol === "http:") {
        return url.href;
      }
    } catch (error) {
      return "";
    }

    return "";
  }

  function makeResource(item, config, index) {
    const title = text(item.name || item.title);

    if (!title) return null;

    const description = text(item.description);
    const extras = [];

    if (Array.isArray(item.tags)) extras.push(...item.tags);
    if (Array.isArray(item.tools)) extras.push(...item.tools);
    if (Array.isArray(item.skills)) extras.push(...item.skills);

    const category = text(item.category);

    if (config.type === "Skill") {
      extras.push(item.owner, item.type, item.sourceType);
    }

    if (config.type === "Opportunity") {
      extras.push(item.region, item.sourceType);
    }

    if (config.type === "Project") {
      extras.push(item.difficulty, item.duration, item.outcome);
    }

    if (config.type === "Learning") {
      extras.push(item.level, item.duration);
    }

    return {
      id: text(item.id),
      fallbackId: String(index),
      title,
      description,
      type: config.type,
      category,
      originalUrl: safeUrl(item.url),
      source: text(item.owner || item.sourceType || category || config.type),
      searchText: [
        title,
        description,
        category,
        ...extras
      ].filter(Boolean).join(" ").toLowerCase()
    };
  }

  async function loadCollection(config) {
    const response = await fetch(config.file);

    if (!response.ok) {
      throw new Error("Could not load " + config.file);
    }

    const data = await response.json();

    if (!Array.isArray(data)) {
      throw new Error("Invalid collection: " + config.file);
    }

    return data
      .map((item, index) => makeResource(item, config, index))
      .filter(Boolean);
  }

  function getDetailUrl(resource) {
    const params = new URLSearchParams();

    params.set("type", resource.type);

    if (resource.id) {
      params.set("id", resource.id);
    } else {
      params.set("name", resource.title);
    }

    return "resource.html?" + params.toString();
  }

  function createCard(resource, index) {
    const article = document.createElement("article");
    article.className = "resource-card";

    const top = document.createElement("div");
    top.className = "card-top";

    const type = document.createElement("span");
    type.className = "card-type";
    type.textContent = resource.type;

    const number = document.createElement("span");
    number.className = "card-number";
    number.textContent = String(index + 1).padStart(2, "0");

    top.append(type, number);

    const title = document.createElement("h3");
    title.textContent = resource.title;

    const description = document.createElement("p");
    description.textContent =
      resource.description || "Explore this resource on WelvoxHub.";

    const bottom = document.createElement("div");
    bottom.className = "card-bottom";

    const source = document.createElement("span");
    source.className = "card-source";
    source.textContent = resource.source;

    const link = document.createElement("a");
    link.className = "card-open";
    link.href = getDetailUrl(resource);
    link.textContent = "View details ↗";

    bottom.append(source, link);
    article.append(top, title, description, bottom);

    return article;
  }

  function matchesSearch(resource) {
    if (!searchTerm) return true;

    const words = searchTerm.split(/\s+/).filter(Boolean);

    return words.every(word => resource.searchText.includes(word));
  }

  function getResults() {
    return resources.filter(resource => {
      const matchesType =
        activeFilter === "all" || resource.type === activeFilter;

      return matchesType && matchesSearch(resource);
    });
  }

  function render() {
    if (!el.grid) return;

    const results = getResults();
    el.grid.replaceChildren();

    results.forEach((resource, index) => {
      el.grid.appendChild(createCard(resource, index));
    });

    if (el.count) {
      el.count.textContent =
        results.length + (results.length === 1 ? " result" : " results");
    }

    if (el.total) {
      el.total.textContent = resources.length;
    }

    if (el.label) {
      el.label.textContent = searchTerm
        ? 'Results for "' + searchTerm + '"'
        : activeFilter === "all"
          ? "Showing all resources"
          : "Showing " + activeFilter + " resources";
    }

    if (el.empty) {
      el.empty.hidden = results.length !== 0;
    }

    el.grid.hidden = results.length === 0;
  }

  function updateFilterButtons() {
    if (!el.filters) return;

    el.filters.querySelectorAll("[data-filter]").forEach(button => {
      const active = button.dataset.filter === activeFilter;

      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
  }

  function runSearch(value) {
    searchTerm = text(value).trim().toLowerCase();
    render();
  }

  function clearAll() {
    searchTerm = "";
    activeFilter = "all";

    if (el.input) el.input.value = "";

    updateFilterButtons();
    render();

    const url = new URL(window.location.href);
    url.searchParams.delete("q");
    window.history.replaceState({}, "", url);
  }

  async function initialize() {
    if (!el.grid) return;

    const initialQuery =
      new URLSearchParams(window.location.search).get("q") || "";

    if (el.input) {
      el.input.value = initialQuery;
    }

    searchTerm = initialQuery.trim().toLowerCase();

    const collections = await Promise.allSettled(
      DATA_FILES.map(loadCollection)
    );

    let failed = false;

    collections.forEach((result, index) => {
      if (result.status === "fulfilled") {
        resources.push(...result.value);
      } else {
        failed = true;
        console.error(
          "WelvoxHub could not load:",
          DATA_FILES[index].file,
          result.reason
        );
      }
    });

    resources.sort((a, b) => a.title.localeCompare(b.title));

    if (el.error) {
      el.error.hidden = !failed;
    }

    render();

    if (resources.length === 0 && el.error) {
      el.error.hidden = false;
    }
  }

  if (el.form) {
    el.form.addEventListener("submit", event => {
      event.preventDefault();
      runSearch(el.input ? el.input.value : "");
    });
  }

  if (el.input) {
    el.input.addEventListener("input", event => {
      runSearch(event.target.value);
    });
  }

  if (el.filters) {
    el.filters.addEventListener("click", event => {
      const button = event.target.closest("[data-filter]");
      if (!button) return;

      activeFilter = button.dataset.filter;
      updateFilterButtons();
      render();
    });
  }

  document.querySelectorAll("[data-query]").forEach(button => {
    button.addEventListener("click", () => {
      const query = button.dataset.query || "";

      if (el.input) {
        el.input.value = query;
        el.input.focus();
      }

      runSearch(query);
    });
  });

  if (el.clear) {
    el.clear.addEventListener("click", clearAll);
  }

  if (el.reset) {
    el.reset.addEventListener("click", clearAll);
  }

  initialize().catch(error => {
    console.error("WelvoxHub search failed:", error);

    if (el.error) el.error.hidden = false;
    if (el.count) el.count.textContent = "Unable to load resources";
    if (el.grid) el.grid.replaceChildren();
  });

})();
