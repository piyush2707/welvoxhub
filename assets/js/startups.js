
const resourceGrid = document.getElementById("resourceGrid");
const searchInput = document.getElementById("searchInput");
const categoryFilter = document.getElementById("categoryFilter");
const resourceCount = document.getElementById("resourceCount");
const emptyState = document.getElementById("emptyState");

let resources = [];

const categoryNames = {
  ideas: "Ideas & validation",
  planning: "Business planning",
  research: "Market research",
  building: "Build a product",
  growth: "Marketing & growth",
  funding: "Funding & finance"
};

function renderResources() {
  const search = searchInput.value.toLowerCase().trim();
  const selectedCategory = categoryFilter.value;

  const filtered = resources.filter(resource => {
    const categoryName = categoryNames[resource.category] || "";

    const searchableText = [
      resource.name,
      resource.description,
      categoryName
    ].join(" ").toLowerCase();

    const matchesSearch = searchableText.includes(search);

    const matchesCategory =
      selectedCategory === "all" ||
      resource.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  resourceGrid.replaceChildren();

  resourceCount.textContent =
    `${filtered.length} ${filtered.length === 1 ? "resource" : "resources"}`;

  emptyState.hidden = filtered.length > 0;

  filtered.forEach((resource, index) => {
    const card = document.createElement("article");
    card.className = "resource-card";

    const top = document.createElement("div");
    top.className = "card-top";

    const category = document.createElement("span");
    category.className = "card-category";
    category.textContent =
      categoryNames[resource.category] || "Resource";

    const number = document.createElement("span");
    number.className = "card-number";
    number.textContent = String(index + 1).padStart(2, "0");

    top.append(category, number);

    const title = document.createElement("h3");
    title.textContent = resource.name;

    const description = document.createElement("p");
    description.textContent = resource.description;

    const link = document.createElement("a");
    link.className = "resource-link";
    link.href = resource.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "Explore resource ↗";

    card.append(top, title, description, link);
    resourceGrid.appendChild(card);
  });
}

async function loadResources() {
  try {
    const response = await fetch("data/startups.json");

    if (!response.ok) {
      throw new Error("Could not load startup resources.");
    }

    const data = await response.json();

    if (!Array.isArray(data)) {
      throw new Error("Startup resource data is not a list.");
    }

    resources = data;
    renderResources();

  } catch (error) {
    resourceCount.textContent = "Unavailable";
    resourceGrid.replaceChildren();

    const message = document.createElement("p");
    message.className = "message";
    message.textContent =
      "Startup resources could not load. Please refresh the page.";

    resourceGrid.appendChild(message);
  }
}

searchInput.addEventListener("input", renderResources);
categoryFilter.addEventListener("change", renderResources);

document.getElementById("year").textContent =
  new Date().getFullYear();

loadResources();
