
/* =========================================
   WELVOXHUB — SKILLS LIBRARY
   Enhanced Resource Cards
   ========================================= */

const grid = document.getElementById("resourceGrid");
const search = document.getElementById("searchInput");
const category = document.getElementById("categoryFilter");
const source = document.getElementById("sourceFilter");
const count = document.getElementById("resourceCount");
const empty = document.getElementById("emptyState");

let resources = [];
let currentPage = 1;

const PAGE_SIZE = 24;

/* =========================================
   STYLES
   ========================================= */

const libraryStyles = document.createElement("style");

libraryStyles.textContent = `
  .library-controls {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin: 18px 0 25px;
  }

  .library-controls select {
    min-height: 42px;
    border: 1px solid rgba(23,23,23,.18);
    background: #f2f0e9;
    padding: 0 14px;
    font: inherit;
    font-size: 11px;
    color: #171717;
    border-radius: 0;
    max-width: 100%;
  }

  .resource-card {
    min-width: 0;
  }

  .resource-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
  }

  .resource-type,
  .source-label {
    overflow-wrap: anywhere;
  }

  .resource-quality {
    display: inline-flex;
    align-items: center;
    width: fit-content;
    margin-top: 13px;
    padding: 6px 9px;
    font-size: 9px;
    font-weight: 700;
    letter-spacing: .5px;
    border: 1px solid currentColor;
  }

  .resource-quality.review {
    color: #8b5b1e;
    background: #f7eddc;
  }

  .resource-quality.unreviewed {
    color: #77766f;
    background: #e8e6de;
  }

  .resource-quality.verified {
    color: #376b3d;
    background: #e5f0e3;
  }

  .resource-meta {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
    margin: 17px 0;
    padding: 13px 0;
    border-top: 1px solid rgba(23,23,23,.12);
    border-bottom: 1px solid rgba(23,23,23,.12);
  }

  .resource-meta-item {
    min-width: 0;
  }

  .resource-meta-label {
    display: block;
    margin-bottom: 4px;
    color: #77766f;
    font-size: 9px;
    font-weight: 700;
    letter-spacing: .8px;
    text-transform: uppercase;
  }

  .resource-meta-value {
    display: block;
    color: #171717;
    font-size: 11px;
    line-height: 1.5;
    overflow-wrap: anywhere;
  }

  .resource-quality-note {
    display: block;
    margin-top: 7px;
    color: #77766f;
    font-size: 10px;
    line-height: 1.5;
  }

  .resource-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 13px 0;
  }

  .resource-tags span {
    overflow-wrap: anywhere;
  }

  .load-more-button {
    display: block;
    margin: 35px auto 0;
    padding: 15px 24px;
    background: #171717;
    color: #f2f0e9;
    border: 1px solid #171717;
    font: inherit;
    font-size: 12px;
    font-weight: 700;
    cursor: pointer;
    transition: background .2s ease, color .2s ease;
  }

  .load-more-button:hover {
    background: transparent;
    color: #171717;
  }

  .load-more-button:focus-visible,
  .library-controls select:focus-visible {
    outline: 2px solid #52732c;
    outline-offset: 3px;
  }

  .resource-link {
    display: inline-block;
    margin-right: 12px;
    margin-top: 10px;
  }

  @media (max-width: 650px) {
    .library-controls {
      flex-direction: column;
    }

    .library-controls select {
      width: 100%;
    }

    .resource-meta {
      grid-template-columns: 1fr 1fr;
    }
  }

  @media (max-width: 360px) {
    .resource-meta {
      grid-template-columns: 1fr;
    }
  }
`;

document.head.appendChild(libraryStyles);

/* =========================================
   CREATE SORT CONTROL
   ========================================= */

const controls = document.createElement("div");
controls.className = "library-controls";

const sort = document.createElement("select");
sort.id = "sortFilter";
sort.setAttribute("aria-label", "Sort resources");

const sortOptions = [
  ["name-asc", "Name: A to Z"],
  ["name-desc", "Name: Z to A"],
  ["category", "Category"]
];

sortOptions.forEach(([value, label]) => {
  const option = document.createElement("option");
  option.value = value;
  option.textContent = label;
  sort.appendChild(option);
});

controls.appendChild(sort);

const filterRow = document.querySelector(".filter-row");

if (filterRow) {
  filterRow.insertAdjacentElement("afterend", controls);
} else if (grid) {
  grid.insertAdjacentElement("beforebegin", controls);
}

/* =========================================
   CREATE LOAD MORE BUTTON
   ========================================= */

const loadMoreButton = document.createElement("button");

loadMoreButton.type = "button";
loadMoreButton.className = "load-more-button";
loadMoreButton.textContent = "Load more resources ↓";
loadMoreButton.hidden = true;

if (grid) {
  grid.insertAdjacentElement("afterend", loadMoreButton);
}

/* =========================================
   RESOURCE HELPERS
   ========================================= */

function getItemName(item) {
  return item.name || item.title || "Untitled resource";
}

function getCategory(item) {
  return item.category || "uncategorized";
}

function getSource(item) {
  return item.sourceType || "unspecified";
}

function formatLabel(value) {
  return String(value)
    .replace(/[-_]/g, " ")
    .replace(/\b\w/g, letter => letter.toUpperCase());
}

function safeText(value) {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return "";
  }

  if (Array.isArray(value)) {
    return value
      .filter(Boolean)
      .map(String)
      .join(", ");
  }

  if (typeof value === "object") {
    return "";
  }

  return String(value);
}

function getSafeUrl(value) {
  try {
    const url = new URL(value, window.location.href);

    if (
      url.protocol === "https:" ||
      url.protocol === "http:"
    ) {
      return url.href;
    }
  } catch (error) {
    return "";
  }

  return "";
}

/* =========================================
   QUALITY INDICATORS
   ========================================= */

function getQuality(item) {
  const status = String(
    item.verificationStatus || ""
  ).toLowerCase();

  if (!status) {
    return {
      label: "NOT REVIEWED",
      className: "unreviewed",
      explanation: "No verification status recorded."
    };
  }

  if (
    status.includes("independently verified") &&
    !status.includes("not independently verified")
  ) {
    return {
      label: "VERIFIED",
      className: "verified",
      explanation: item.verificationStatus
    };
  }

  return {
    label: "NEEDS REVIEW",
    className: "review",
    explanation: item.verificationStatus
  };
}

/* =========================================
   RESOURCE DETAIL URL
   ========================================= */

function getDetailUrl(item) {
  const params = new URLSearchParams();

  params.set("type", "Skill");

  if (item.id) {
    params.set("id", String(item.id));
  } else {
    params.set("name", getItemName(item));
  }

  return "resource.html?" + params.toString();
}

/* =========================================
   DYNAMIC FILTERS
   ========================================= */

function populateFilters() {
  const categories = [
    ...new Set(resources.map(getCategory))
  ].sort();

  const sources = [
    ...new Set(resources.map(getSource))
  ].sort();

  category.replaceChildren();

  const allCategories = document.createElement("option");
  allCategories.value = "all";
  allCategories.textContent = "All categories";

  category.appendChild(allCategories);

  categories.forEach(value => {
    const option = document.createElement("option");

    option.value = value;
    option.textContent = formatLabel(value);

    category.appendChild(option);
  });

  source.replaceChildren();

  const allSources = document.createElement("option");
  allSources.value = "all";
  allSources.textContent = "All sources";

  source.appendChild(allSources);

  sources.forEach(value => {
    const option = document.createElement("option");

    option.value = value;
    option.textContent =
      value === "unspecified"
        ? "Unspecified source"
        : formatLabel(value);

    source.appendChild(option);
  });
}

/* =========================================
   CREATE RESOURCE METADATA
   Only display fields present in the data.
   ========================================= */

function createMetadata(item) {
  const metadata = document.createElement("div");
  metadata.className = "resource-meta";

  const fields = [
    {
      label: "Category",
      value: item.category
    },
    {
      label: "Publisher",
      value: item.owner
    },
    {
      label: "Compatibility",
      value:
        item.compatibility ||
        item.supportedAgents ||
        item.supportedPlatforms
    },
    {
      label: "License",
      value: item.license
    },
    {
      label: "Difficulty",
      value: item.difficulty
    },
    {
      label: "Resource type",
      value: item.type || "Skill"
    }
  ];

  let visibleFields = 0;

  fields.forEach(field => {
    const value = safeText(field.value);

    if (!value) return;

    const wrapper = document.createElement("div");
    wrapper.className = "resource-meta-item";

    const label = document.createElement("span");
    label.className = "resource-meta-label";
    label.textContent = field.label;

    const content = document.createElement("span");
    content.className = "resource-meta-value";
    content.textContent = value;

    wrapper.append(label, content);
    metadata.appendChild(wrapper);

    visibleFields++;
  });

  return visibleFields ? metadata : null;
}

/* =========================================
   RESOURCE CARD
   ========================================= */

function createCard(item) {
  const card = document.createElement("article");
  card.className = "resource-card";

  const top = document.createElement("div");
  top.className = "resource-top";

  const type = document.createElement("span");
  type.className = "resource-type";
  type.textContent = item.type || "Skill";

  const sourceLabel = document.createElement("span");
  sourceLabel.className = "source-label";
  sourceLabel.textContent = item.owner || "Community";

  top.append(type, sourceLabel);

  const title = document.createElement("h3");
  title.textContent = getItemName(item);

  const description = document.createElement("p");
  description.textContent =
    item.description || "No description available.";

  const quality = getQuality(item);

  const qualityBadge = document.createElement("span");
  qualityBadge.className =
    "resource-quality " + quality.className;

  qualityBadge.textContent = quality.label;
  qualityBadge.title = quality.explanation;

  const qualityNote = document.createElement("small");
  qualityNote.className = "resource-quality-note";
  qualityNote.textContent = quality.explanation;

  const metadata = createMetadata(item);

  const tags = document.createElement("div");
  tags.className = "resource-tags";

  (
    Array.isArray(item.tags)
      ? item.tags
      : []
  ).forEach(tag => {
    const label = document.createElement("span");

    label.textContent = String(tag);
    tags.appendChild(label);
  });

  const detailLink = document.createElement("a");
  detailLink.className = "resource-link";
  detailLink.href = getDetailUrl(item);
  detailLink.textContent = "View details ↗";

  card.append(
    top,
    title,
    description,
    qualityBadge,
    qualityNote
  );

  if (metadata) {
    card.appendChild(metadata);
  }

  if (tags.childElementCount > 0) {
    card.appendChild(tags);
  }

  card.appendChild(detailLink);

  const originalUrl = getSafeUrl(item.url);

  if (originalUrl) {
    const originalLink = document.createElement("a");

    originalLink.className = "resource-link";
    originalLink.href = originalUrl;
    originalLink.target = "_blank";
    originalLink.rel = "noopener noreferrer";
    originalLink.textContent = "Visit original repository ↗";

    card.appendChild(originalLink);
  }

  return card;
}

/* =========================================
   SEARCH AND FILTER
   ========================================= */

function getFilteredResources() {
  const query = search.value.trim().toLowerCase();
  const selectedCategory = category.value;
  const selectedSource = source.value;

  return resources.filter(item => {
    const text = [
      getItemName(item),
      item.description,
      item.owner,
      item.category,
      item.type,
      item.license,
      item.difficulty,
      item.compatibility,
      item.supportedAgents,
      item.supportedPlatforms,
      ...(Array.isArray(item.tags) ? item.tags : [])
    ]
      .filter(Boolean)
      .map(value =>
        typeof value === "object"
          ? ""
          : String(value)
      )
      .join(" ")
      .toLowerCase();

    const matchesSearch = text.includes(query);

    const matchesCategory =
      selectedCategory === "all" ||
      getCategory(item) === selectedCategory;

    const matchesSource =
      selectedSource === "all" ||
      getSource(item) === selectedSource;

    return (
      matchesSearch &&
      matchesCategory &&
      matchesSource
    );
  });
}

/* =========================================
   SORTING
   ========================================= */

function sortResources(items) {
  const sorted = [...items];

  if (sort.value === "name-asc") {
    sorted.sort((a, b) =>
      getItemName(a).localeCompare(getItemName(b))
    );
  }

  if (sort.value === "name-desc") {
    sorted.sort((a, b) =>
      getItemName(b).localeCompare(getItemName(a))
    );
  }

  if (sort.value === "category") {
    sorted.sort((a, b) => {
      const categoryCompare =
        getCategory(a).localeCompare(getCategory(b));

      if (categoryCompare !== 0) {
        return categoryCompare;
      }

      return getItemName(a).localeCompare(getItemName(b));
    });
  }

  return sorted;
}

/* =========================================
   RENDER LIBRARY
   ========================================= */

function renderResources() {
  const filtered = getFilteredResources();
  const sorted = sortResources(filtered);

  const visibleCount = currentPage * PAGE_SIZE;
  const visibleResources = sorted.slice(0, visibleCount);

  grid.replaceChildren();

  visibleResources.forEach(item => {
    grid.appendChild(createCard(item));
  });

  count.textContent =
    `SHOWING ${visibleResources.length} OF ${sorted.length} RESOURCES`;

  empty.hidden = sorted.length !== 0;

  loadMoreButton.hidden =
    visibleResources.length >= sorted.length;
}

/* =========================================
   RESET PAGINATION
   ========================================= */

function resetAndRender() {
  currentPage = 1;
  renderResources();
}

/* =========================================
   EVENTS
   ========================================= */

search.addEventListener("input", resetAndRender);

category.addEventListener("change", resetAndRender);

source.addEventListener("change", resetAndRender);

sort.addEventListener("change", resetAndRender);

loadMoreButton.addEventListener("click", () => {
  currentPage++;
  renderResources();
});

/* =========================================
   LOAD DATA
   ========================================= */

async function loadResources() {
  try {
    const response = await fetch("data/skills.json");

    if (!response.ok) {
      throw new Error("Could not load resource data.");
    }

    const data = await response.json();

    if (!Array.isArray(data)) {
      throw new Error("Invalid skills data.");
    }

    resources = data;

    populateFilters();
    renderResources();

  } catch (error) {
    console.error("WelvoxHub Skills Library:", error);

    grid.textContent =
      "The library could not load. Please refresh the page.";

    count.textContent = "LIBRARY UNAVAILABLE";
    loadMoreButton.hidden = true;
  }
}

/* =========================================
   FOOTER YEAR
   ========================================= */

const year = document.getElementById("year");

if (year) {
  year.textContent = new Date().getFullYear();
}

/* =========================================
   START
   ========================================= */

loadResources();
