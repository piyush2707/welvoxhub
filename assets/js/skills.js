
const grid = document.getElementById("resourceGrid");
const search = document.getElementById("searchInput");
const category = document.getElementById("categoryFilter");
const source = document.getElementById("sourceFilter");
const count = document.getElementById("resourceCount");
const empty = document.getElementById("emptyState");

let resources = [];
let currentPage = 1;

const PAGE_SIZE = 24;

// Quality indicator styles
const qualityStyles = document.createElement("style");

qualityStyles.textContent = `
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
  color: #9a6421;
  background: #f7eddc;
}

.resource-quality.unreviewed {
  color: #77766f;
  background: #e8e6de;
}
`;

document.head.appendChild(qualityStyles);

// Load More button
const loadMoreButton = document.createElement("button");

loadMoreButton.type = "button";
loadMoreButton.textContent = "Load more resources ↓";

Object.assign(loadMoreButton.style, {
  display: "none",
  margin: "35px auto 0",
  padding: "15px 24px",
  background: "#171717",
  color: "#f2f0e9",
  border: "none",
  font: "inherit",
  fontSize: "12px",
  fontWeight: "700",
  cursor: "pointer"
});

grid.insertAdjacentElement("afterend", loadMoreButton);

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

function getQuality(item) {
  const status = String(item.verificationStatus || "").toLowerCase();

  if (status.includes("compatibility not independently verified")) {
    return {
      label: "NEEDS REVIEW",
      className: "review",
      explanation: item.verificationStatus
    };
  }

  if (!status) {
    return {
      label: "NOT REVIEWED",
      className: "unreviewed",
      explanation: "No verification status recorded."
    };
  }

  if (status.includes("independently verified")) {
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
  description.textContent = item.description || "";

  const quality = getQuality(item);

  const qualityBadge = document.createElement("span");
  qualityBadge.className =
    "resource-quality " + quality.className;

  qualityBadge.textContent = quality.label;
  qualityBadge.title = quality.explanation;

  const tags = document.createElement("div");
  tags.className = "resource-tags";

  (Array.isArray(item.tags) ? item.tags : []).forEach(tag => {
    const label = document.createElement("span");

    label.textContent = tag;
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
    tags,
    detailLink
  );

  if (item.url) {
    const originalLink = document.createElement("a");

    originalLink.className = "resource-link";
    originalLink.href = item.url;
    originalLink.target = "_blank";
    originalLink.rel = "noopener noreferrer";
    originalLink.textContent = "Visit original repository ↗";

    card.appendChild(originalLink);
  }

  return card;
}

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
      ...(Array.isArray(item.tags) ? item.tags : [])
    ]
      .filter(Boolean)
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

function renderResources() {
  const filtered = getFilteredResources();

  const visibleCount = currentPage * PAGE_SIZE;
  const visibleResources = filtered.slice(0, visibleCount);

  grid.replaceChildren();

  visibleResources.forEach(item => {
    grid.appendChild(createCard(item));
  });

  count.textContent =
    `SHOWING ${visibleResources.length} OF ${filtered.length} RESOURCES`;

  empty.hidden = filtered.length !== 0;

  loadMoreButton.style.display =
    visibleResources.length < filtered.length
      ? "block"
      : "none";
}

function resetAndRender() {
  currentPage = 1;
  renderResources();
}

loadMoreButton.addEventListener("click", () => {
  currentPage++;
  renderResources();
});

search.addEventListener("input", resetAndRender);
category.addEventListener("change", resetAndRender);
source.addEventListener("change", resetAndRender);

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
    loadMoreButton.style.display = "none";
  }
}

document.getElementById("year").textContent =
  new Date().getFullYear();

loadResources();
