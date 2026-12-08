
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

  const elements = {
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

  if (elements.year) {
    elements.year.textContent = new Date().getFullYear();
  }

  function safeText(value) {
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
    const title = safeText(item.name || item.title);
    const description = safeText(item.description);

    if (!title) return null;

    let url = safeUrl(item.url);
    let extra = [];

    if (Array.isArray(item.tags)) {
      extra.push(...item.tags);
    }

    if (Array.isArray(item.tools)) {
      extra.push(...item.tools);
    }

    if (Array.isArray(item.skills)) {
      extra.push(...item.skills);
    }

    let category = safeText(item.category);

    if (config.type === "Skill") {
      extra.push(item.owner, item.type, item.sourceType);
    }

    if (config.type === "AI Tool") {
      extra.push(item.category);
    }

    if (config.type === "Opportunity") {
      extra.push(item.region, item.sourceType);
    }

    if (config.type === "Project") {
      extra.push(item.difficulty, item.duration, item.outcome);
      url = "projects.html";
    }

    if (config.type === "Learning") {
      extra.push(item.level, item.duration);

      if (Array.isArray(item.steps)) {
        item.steps.forEach(step => {
          extra.push(step.title, step.description);

          if (!url && step.url) {
            url = safeUrl(step.url);
          }
        });
      }

      if (!url) {
        url = "learning.html#paths";
      }
    }

    if (config.type === "Startup") {
      extra.push(item.category);
    }

    if (config.type === "Creator") {
      extra.push(item.category);
    }

    if (!url) {
      url = config.page;
    }

    return {
      id: config.type.toLowerCase().replace(/\s+/g, "-") + "-" +
        (safeText(item.id) || index),
      title,
      description,
      type: config.type,
      category,
      url,
      source: safeText(item.owner || item.sourceType || category || config.type),
      searchText: [
        title,
        description,
        category,
        ...extra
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
    link.href = resource.url;
    link.textContent = "Explore ↗";

    if (/^https?:\/\//i.test(resource.url)) {
      link.target = "_blank";
      link.rel = "noopener noreferrer";
    }

    bottom.append(source, link);
    article.append(top, title, description, bottom);

    return article;
  }

  function getFilteredResources() {
    return resources.filter(resource => {
      const matchesFilter =
        activeFilter === "all" || resource.type === activeFilter;

      const matchesSearch =
        !searchTerm || resource.searchText.includes(searchTerm);

      return matchesFilter && matchesSearch;
    });
  }

  function render() {
    if (!elements.grid) return;

    const results = getFilteredResources();

    elements.grid.replaceChildren();

    results.forEach((resource, index) => {
      elements.grid.appendChild(createCard(resource, index));
    });

    elements.count.textContent =
      results.length + (results.length === 1 ? " result" : " results");

    elements.total.textContent = resources.length;

    elements.label.textContent = searchTerm
      ? 'Results for "' + searchTerm + '"'
      : activeFilter === "all"
        ? "Showing all resources"
        : "Showing " + activeFilter + " resources";

    elements.empty.hidden = results.length !== 0;

    if (elements.grid) {
      elements.grid.hidden = results.length === 0;
    }
  }

  function updateFilterButtons() {
    if (!elements.filters) return;

    elements.filters.querySelectorAll("[data-filter]").forEach(button => {
      const active = button.dataset.filter === activeFilter;

      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
  }

  function runSearch(value) {
    searchTerm = safeText(value).trim().toLowerCase();
    render();
  }

  function clearAll() {
    searchTerm = "";
    activeFilter = "all";

    if (elements.input) {
      elements.input.value = "";
    }

    updateFilterButtons();
    render();
  }

  async function initialize() {
    if (!elements.grid) return;

    try {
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
            "WelvoxHub search could not load:",
            DATA_FILES[index].file,
            result.reason
          );
        }
      });

      if (elements.error) {
        elements.error.hidden = !failed;
      }

      resources.sort((a, b) =>
        a.title.localeCompare(b.title)
      );

      render();

      if (resources.length === 0 && elements.error) {
        elements.error.hidden = false;
      }

    } catch (error) {
      console.error("WelvoxHub search error:", error);

      if (elements.error) {
        elements.error.hidden = false;
      }

      if (elements.count) {
        elements.count.textContent = "Unable to load resources";
      }

      if (elements.grid) {
        elements.grid.replaceChildren();
      }
    }
  }

  if (elements.form) {
    elements.form.addEventListener("submit", event => {
      event.preventDefault();
      runSearch(elements.input ? elements.input.value : "");
    });
  }

  if (elements.input) {
    elements.input.addEventListener("input", event => {
      runSearch(event.target.value);
    });
  }

  if (elements.filters) {
    elements.filters.addEventListener("click", event => {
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

      if (elements.input) {
        elements.input.value = query;
      }

      runSearch(query);

      if (elements.input) {
        elements.input.focus();
      }
    });
  });

  if (elements.clear) {
    elements.clear.addEventListener("click", clearAll);
  }

  if (elements.reset) {
    elements.reset.addEventListener("click", clearAll);
  }

  initialize();

})();
