
const searchInput = document.getElementById("searchInput");
const filters = document.querySelectorAll(".filter");
const cards = document.querySelectorAll(".discovery-card");
const resultCount = document.getElementById("resultCount");
const emptyState = document.getElementById("emptyState");

let activeFilter = "all";

function updateDiscoveries() {
  const query = searchInput.value.trim().toLowerCase();
  let visible = 0;

  cards.forEach(card => {
    const category = card.dataset.category;
    const searchable = (
      card.dataset.search + " " + card.textContent
    ).toLowerCase();

    const matchesFilter =
      activeFilter === "all" || category === activeFilter;

    const matchesSearch = searchable.includes(query);
    const show = matchesFilter && matchesSearch;

    card.hidden = !show;

    if (show) visible++;
  });

  resultCount.textContent = `${visible} DISCOVER${visible === 1 ? "Y" : "IES"}`;
  emptyState.hidden = visible !== 0;
}

searchInput.addEventListener("input", updateDiscoveries);

filters.forEach(button => {
  button.addEventListener("click", () => {
    filters.forEach(item => item.classList.remove("active"));

    button.classList.add("active");
    activeFilter = button.dataset.filter;

    updateDiscoveries();
  });
});

document.getElementById("year").textContent =
  new Date().getFullYear();

updateDiscoveries();
