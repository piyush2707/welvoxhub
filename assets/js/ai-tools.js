
const toolGrid = document.getElementById("toolGrid");
const searchInput = document.getElementById("searchInput");
const categoryFilter = document.getElementById("categoryFilter");
const toolCount = document.getElementById("toolCount");
const emptyState = document.getElementById("emptyState");

let tools = [];

const categoryNames = {
  assistant: "AI Assistant",
  research: "Research",
  coding: "Coding",
  creation: "Image & Creation",
  platform: "AI Platform"
};

function renderTools() {
  const search = searchInput.value.toLowerCase().trim();
  const category = categoryFilter.value;

  const filtered = tools.filter(tool => {
    const matchesSearch =
      tool.name.toLowerCase().includes(search) ||
      tool.description.toLowerCase().includes(search) ||
      categoryNames[tool.category].toLowerCase().includes(search);

    const matchesCategory =
      category === "all" || tool.category === category;

    return matchesSearch && matchesCategory;
  });

  toolGrid.innerHTML = "";
  toolCount.textContent =
    `${filtered.length} ${filtered.length === 1 ? "tool" : "tools"}`;

  emptyState.hidden = filtered.length !== 0;

  filtered.forEach((tool, index) => {
    const card = document.createElement("article");
    card.className = "tool-card";

    const top = document.createElement("div");
    top.className = "tool-top";

    const categoryLabel = document.createElement("span");
    categoryLabel.className = "tool-category";
    categoryLabel.textContent =
      categoryNames[tool.category] || "AI Tool";

    const number = document.createElement("span");
    number.className = "tool-number";
    number.textContent = String(index + 1).padStart(2, "0");

    top.append(categoryLabel, number);

    const title = document.createElement("h3");
    title.textContent = tool.name;

    const description = document.createElement("p");
    description.textContent = tool.description;

    const link = document.createElement("a");
    link.className = "tool-link";
    link.href = tool.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "Visit website ↗";

    card.append(top, title, description, link);
    toolGrid.appendChild(card);
  });
}

async function loadTools() {
  try {
    const response = await fetch("data/ai-tools.json");

    if (!response.ok) {
      throw new Error("Could not load AI tools data.");
    }

    tools = await response.json();

    renderTools();
  } catch (error) {
    toolCount.textContent = "Unavailable";
    toolGrid.innerHTML = "";

    const message = document.createElement("p");
    message.className = "message";
    message.textContent =
      "The AI tools directory could not load. Please refresh the page.";

    toolGrid.appendChild(message);
  }
}

searchInput.addEventListener("input", renderTools);
categoryFilter.addEventListener("change", renderTools);

document.getElementById("year").textContent =
  new Date().getFullYear();

loadTools();
