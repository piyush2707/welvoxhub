
const grid = document.getElementById("resourceGrid");
const search = document.getElementById("searchInput");
const category = document.getElementById("categoryFilter");
const source = document.getElementById("sourceFilter");
const count = document.getElementById("resourceCount");
const empty = document.getElementById("emptyState");

let resources = [];

function getDetailUrl(item) {
  const params = new URLSearchParams();
  params.set("type", "Skill");

  if (item.id) {
    params.set("id", String(item.id));
  } else {
    params.set("name", item.name);
  }

  return "resource.html?" + params.toString();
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
  title.textContent = item.name;

  const description = document.createElement("p");
  description.textContent = item.description || "";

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

  const originalLink = document.createElement("a");
  originalLink.className = "resource-link";
  originalLink.href = item.url;
  originalLink.target = "_blank";
  originalLink.rel = "noopener noreferrer";
  originalLink.textContent = "Visit original repository ↗";

  card.append(
    top,
    title,
    description,
    tags,
    detailLink,
    originalLink
  );

  return card;
}

function renderResources() {
  const query = search.value.trim().toLowerCase();
  const selectedCategory = category.value;
  const selectedSource = source.value;

  const filtered = resources.filter(item => {
    const text = [
      item.name,
      item.description,
      item.owner,
      item.category,
      ...(Array.isArray(item.tags) ? item.tags : [])
    ].join(" ").toLowerCase();

    const matchesSearch = text.includes(query);

    const matchesCategory =
      selectedCategory === "all" ||
      item.category === selectedCategory;

    const matchesSource =
      selectedSource === "all" ||
      item.sourceType === selectedSource;

    return matchesSearch && matchesCategory && matchesSource;
  });

  grid.replaceChildren();

  filtered.forEach(item => {
    grid.appendChild(createCard(item));
  });

  count.textContent = `${filtered.length} RESOURCES`;
  empty.hidden = filtered.length !== 0;
}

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
    renderResources();

  } catch (error) {
    console.error("WelvoxHub Skills Library:", error);

    grid.textContent =
      "The library could not load. Please refresh the page.";

    count.textContent = "LIBRARY UNAVAILABLE";
  }
}

search.addEventListener("input", renderResources);
category.addEventListener("change", renderResources);
source.addEventListener("change", renderResources);

document.getElementById("year").textContent =
  new Date().getFullYear();

loadResources();
