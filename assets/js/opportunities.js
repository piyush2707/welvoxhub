
(() => {
  const grid = document.getElementById("opGrid");
  const search = document.getElementById("opSearch");
  const filters = document.getElementById("opFilters");
  const count = document.getElementById("resultCount");
  const empty = document.getElementById("emptyState");

  if (!grid || !search || !filters || !count || !empty) return;

  let opportunities = [];
  let activeFilter = "all";

  const safeText = (value) => String(value ?? "")
    .replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]);

  function render() {
    const term = search.value.trim().toLowerCase();

    const filtered = opportunities.filter((item) => {
      const matchesCategory =
        activeFilter === "all" || item.category === activeFilter;

      const searchable = [
        item.title,
        item.description,
        item.region,
        item.sourceType,
        ...(item.tags || [])
      ].join(" ").toLowerCase();

      return matchesCategory && searchable.includes(term);
    });

    count.textContent = `${filtered.length} SOURCES FOUND`;

    grid.innerHTML = filtered.map((item, index) => `
      <article class="op-card" style="animation-delay:${Math.min(index * 45, 250)}ms">
        <div class="card-top">
          <span class="card-category">${safeText(item.category)}</span>
          <span class="card-region">${safeText(item.region)}</span>
        </div>
        <h3>${safeText(item.title)}</h3>
        <p>${safeText(item.description)}</p>
        <div class="card-bottom">
          <span class="source-label">${safeText(item.sourceType)}</span>
          <a class="source-link"
             href="${safeText(item.url)}"
             target="_blank"
             rel="noopener noreferrer">
            Visit source ↗
          </a>
        </div>
      </article>
    `).join("");

    empty.hidden = filtered.length !== 0;
    grid.hidden = filtered.length === 0;
  }

  filters.addEventListener("click", (event) => {
    const button = event.target.closest("[data-filter]");
    if (!button) return;

    activeFilter = button.dataset.filter;

    filters.querySelectorAll(".filter-btn").forEach((item) => {
      const selected = item === button;
      item.classList.toggle("active", selected);
      item.setAttribute("aria-pressed", String(selected));
    });

    render();
  });

  search.addEventListener("input", render);

  fetch("data/opportunities.json")
    .then((response) => {
      if (!response.ok) {
        throw new Error("Could not load the opportunity directory.");
      }
      return response.json();
    })
    .then((data) => {
      if (!Array.isArray(data)) {
        throw new Error("The opportunity data format is invalid.");
      }

      opportunities = data.filter((item) =>
        item &&
        typeof item.title === "string" &&
        typeof item.description === "string" &&
        typeof item.url === "string" &&
        /^https:\/\//i.test(item.url)
      );

      render();
    })
    .catch((error) => {
      console.error(error);
      count.textContent = "DIRECTORY COULD NOT LOAD";
      grid.hidden = true;
      empty.hidden = false;
      empty.querySelector("h3").textContent = "We couldn't load the directory.";
      empty.querySelector("p").textContent =
        "Please check the data/opportunities.json file and refresh the page.";
    });
})();
