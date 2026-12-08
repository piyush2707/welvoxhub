
const STORAGE_KEY = "welvoxhub_my_vault_v1";

const form = document.getElementById("resourceForm");
const titleInput = document.getElementById("itemTitle");
const urlInput = document.getElementById("itemUrl");
const typeInput = document.getElementById("itemType");
const collectionInput = document.getElementById("itemCollection");
const notesInput = document.getElementById("itemNotes");
const searchInput = document.getElementById("searchInput");
const typeFilter = document.getElementById("typeFilter");
const statusFilter = document.getElementById("statusFilter");
const grid = document.getElementById("itemGrid");
const emptyState = document.getElementById("emptyState");
const message = document.getElementById("formMessage");

let items = loadItems();
let activeCollection = "all";

function loadItems() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved.filter(item =>
      item && typeof item.id === "string" &&
      typeof item.title === "string" &&
      typeof item.url === "string"
    ) : [];
  } catch {
    return [];
  }
}

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    return true;
  } catch {
    message.textContent = "Storage is full or unavailable. Export a backup or remove some items.";
    return false;
  }
}

function safeUrl(value) {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function updateStats() {
  document.getElementById("totalCount").textContent = items.length;
  document.getElementById("progressCount").textContent =
    items.filter(item => item.status === "In Progress").length;
  document.getElementById("doneCount").textContent =
    items.filter(item => item.status === "Completed").length;
}

function renderCollections() {
  const container = document.getElementById("collectionFilters");
  container.replaceChildren();

  const collections = [...new Set(items.map(item => item.collection || "General"))]
    .sort((a, b) => a.localeCompare(b));

  const allButton = makeElement("button", "collection-chip", "All");
  allButton.type = "button";
  allButton.classList.toggle("active", activeCollection === "all");
  allButton.addEventListener("click", () => {
    activeCollection = "all";
    render();
  });
  container.appendChild(allButton);

  collections.forEach(name => {
    const button = makeElement("button", "collection-chip", name);
    button.type = "button";
    button.classList.toggle("active", activeCollection === name);
    button.addEventListener("click", () => {
      activeCollection = name;
      render();
    });
    container.appendChild(button);
  });
}

function createCard(item) {
  const card = makeElement("article", "vault-card");
  const meta = makeElement("div", "card-meta");

  meta.append(
    makeElement("span", "type-tag", item.type || "Other"),
    makeElement("span", "status-tag", item.status || "Not Started")
  );

  const heading = makeElement("h3", "", item.title);
  const collection = makeElement("p", "", "Collection: " + (item.collection || "General"));
  const link = makeElement("a", "", "Open original resource ↗");
  link.href = safeUrl(item.url) || "#";
  link.target = "_blank";
  link.rel = "noopener noreferrer";

  card.append(meta, heading, collection, link);

  if (item.notes) {
    card.appendChild(makeElement("p", "notes", item.notes));
  }

  const actions = makeElement("div", "card-actions");
  const status = document.createElement("select");
  status.setAttribute("aria-label", "Update progress for " + item.title);

  ["Not Started", "In Progress", "Completed"].forEach(value => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = value;
    option.selected = (item.status || "Not Started") === value;
    status.appendChild(option);
  });

  status.addEventListener("change", () => {
    item.status = status.value;
    persist();
    render();
  });

  const edit = makeElement("button", "small-button", "Edit");
  edit.type = "button";
  edit.addEventListener("click", () => editItem(item));

  const remove = makeElement("button", "small-button delete-button", "Delete");
  remove.type = "button";
  remove.addEventListener("click", () => {
    if (!confirm("Delete this saved resource?")) return;
    items = items.filter(entry => entry.id !== item.id);
    if (persist()) render();
  });

  actions.append(status, edit, remove);
  card.appendChild(actions);

  return card;
}

function render() {
  updateStats();
  renderCollections();

  const query = searchInput.value.trim().toLowerCase();
  const selectedType = typeFilter.value;
  const selectedStatus = statusFilter.value;

  const filtered = items.filter(item => {
    const searchable = [
      item.title, item.url, item.type,
      item.collection, item.notes
    ].join(" ").toLowerCase();

    return searchable.includes(query) &&
      (selectedType === "all" || item.type === selectedType) &&
      (selectedStatus === "all" || (item.status || "Not Started") === selectedStatus) &&
      (activeCollection === "all" || (item.collection || "General") === activeCollection);
  });

  grid.replaceChildren();
  filtered.forEach(item => grid.appendChild(createCard(item)));

  emptyState.hidden = filtered.length > 0;
  if (items.length === 0) {
    emptyState.querySelector("h3").textContent = "Your Vault starts here.";
    emptyState.querySelector("p").textContent =
      "Save your first useful resource using the form above.";
  } else if (filtered.length === 0) {
    emptyState.querySelector("h3").textContent = "No matching discoveries.";
    emptyState.querySelector("p").textContent =
      "Try another search, collection or filter.";
  }
}

function editItem(item) {
  const newTitle = prompt("Resource title:", item.title);
  if (newTitle === null) return;

  const cleanTitle = newTitle.trim();
  if (!cleanTitle) {
    alert("The title cannot be empty.");
    return;
  }

  const newUrl = prompt("Resource URL:", item.url);
  if (newUrl === null) return;

  const cleanUrl = safeUrl(newUrl.trim());
  if (!cleanUrl) {
    alert("Please enter a valid HTTP or HTTPS URL.");
    return;
  }

  const newCollection = prompt("Collection:", item.collection || "General");
  if (newCollection === null) return;

  const newNotes = prompt("Notes:", item.notes || "");
  if (newNotes === null) return;

  item.title = cleanTitle.slice(0, 100);
  item.url = cleanUrl;
  item.collection = newCollection.trim().slice(0, 40) || "General";
  item.notes = newNotes.trim().slice(0, 500);

  if (persist()) render();
}

form.addEventListener("submit", event => {
  event.preventDefault();

  const title = titleInput.value.trim();
  const url = safeUrl(urlInput.value.trim());

  if (!title || !url) {
    message.textContent = "Enter a title and a valid HTTP or HTTPS URL.";
    return;
  }

  const item = {
    id: (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)),
    title: title.slice(0, 100),
    url,
    type: typeInput.value,
    collection: collectionInput.value.trim().slice(0, 40) || "General",
    notes: notesInput.value.trim().slice(0, 500),
    status: "Not Started",
    createdAt: new Date().toISOString()
  };

  items.unshift(item);

  if (persist()) {
    form.reset();
    collectionInput.value = "General";
    message.textContent = "Saved to your Vault!";
    activeCollection = "all";
    searchInput.value = "";
    typeFilter.value = "all";
    statusFilter.value = "all";
    render();
  } else {
    items.shift();
  }
});

[searchInput, typeFilter, statusFilter].forEach(control => {
  control.addEventListener("input", render);
  control.addEventListener("change", render);
});

document.getElementById("exportButton").addEventListener("click", () => {
  const backup = {
    app: "WelvoxHub My Vault",
    version: 1,
    exportedAt: new Date().toISOString(),
    items
  };

  const blob = new Blob([JSON.stringify(backup, null, 2)], {
    type: "application/json"
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "welvoxhub-vault-backup.json";
  link.click();
  URL.revokeObjectURL(url);
});

document.getElementById("importFile").addEventListener("change", async event => {
  const file = event.target.files[0];
  if (!file) return;

  try {
    const data = JSON.parse(await file.text());
    const imported = Array.isArray(data) ? data : data.items;

    if (!Array.isArray(imported) || imported.length > 2000) {
      throw new Error("This backup format is not supported.");
    }

    const cleaned = imported.map(item => {
      const url = safeUrl(String(item.url || ""));
      const title = String(item.title || "").trim();

      if (!url || !title) return null;

      return {
        id: String(item.id || Date.now() + Math.random()),
        title: title.slice(0, 100),
        url,
        type: String(item.type || "Other").slice(0, 30),
        collection: String(item.collection || "General").slice(0, 40),
        notes: String(item.notes || "").slice(0, 500),
        status: ["Not Started", "In Progress", "Completed"].includes(item.status)
          ? item.status : "Not Started",
        createdAt: item.createdAt || new Date().toISOString()
      };
    }).filter(Boolean);

    if (!cleaned.length) {
      throw new Error("No valid resources were found in this backup.");
    }

    if (!confirm(`Import ${cleaned.length} items? Existing items will be kept. Duplicate IDs will be skipped.`)) {
      event.target.value = "";
      return;
    }

    const existingIds = new Set(items.map(item => item.id));
    const newItems = cleaned.filter(item => !existingIds.has(item.id));
    items = [...newItems, ...items];

    if (persist()) {
      render();
      alert(`${newItems.length} new resources imported.`);
    }
  } catch (error) {
    alert(error.message || "Could not read this backup file.");
  }

  event.target.value = "";
});

document.getElementById("year").textContent = new Date().getFullYear();
render();
