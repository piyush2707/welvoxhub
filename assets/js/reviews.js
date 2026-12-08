
const STORAGE_KEY = "welvoxhub_reviews_v1";

const form = document.getElementById("reviewForm");
const nameInput = document.getElementById("reviewerName");
const textInput = document.getElementById("reviewText");
const ratingButtons = document.querySelectorAll("[data-rating]");
const ratingHint = document.getElementById("ratingHint");
const formMessage = document.getElementById("formMessage");

let selectedRating = 0;
let reviews = loadReviews();

document.getElementById("year").textContent =
  new Date().getFullYear();

function loadReviews() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved.filter(review =>
      review &&
      typeof review.id === "string" &&
      Number.isInteger(review.rating) &&
      review.rating >= 1 &&
      review.rating <= 5 &&
      typeof review.text === "string"
    ) : [];
  } catch {
    return [];
  }
}

function saveReviews() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(reviews));
    return true;
  } catch {
    formMessage.textContent =
      "Unable to save. Your browser storage may be full or disabled.";
    return false;
  }
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
}

function updateRatingButtons() {
  ratingButtons.forEach(button => {
    const value = Number(button.dataset.rating);
    button.classList.toggle("active", value <= selectedRating);
    button.setAttribute("aria-pressed", String(value === selectedRating));
  });

  ratingHint.textContent = selectedRating
    ? `${selectedRating} out of 5 stars`
    : "Select your rating";
}

ratingButtons.forEach(button => {
  button.addEventListener("click", () => {
    selectedRating = Number(button.dataset.rating);
    updateRatingButtons();
  });
});

function renderReviews() {
  const list = document.getElementById("reviewsList");
  const empty = document.getElementById("emptyMessage");

  const total = reviews.length;
  const average = total
    ? reviews.reduce((sum, review) => sum + review.rating, 0) / total
    : 0;

  document.getElementById("averageRating").textContent =
    total ? average.toFixed(1) : "—";

  document.getElementById("averageStars").textContent =
    total
      ? "★".repeat(Math.round(average)) +
        "☆".repeat(5 - Math.round(average))
      : "☆☆☆☆☆";

  document.getElementById("ratingCount").textContent =
    total === 1 ? "1 review" : `${total} reviews`;

  document.getElementById("reviewTotal").textContent =
    `${total} ${total === 1 ? "REVIEW" : "REVIEWS"}`;

  empty.hidden = total > 0;

  list.innerHTML = [...reviews].reverse().map(review => `
    <article class="review-card">
      <div class="review-card-top">
        <div>
          <div class="reviewer">${escapeHTML(review.name || "Anonymous")}</div>
          <div class="review-date">${escapeHTML(review.date || "")}</div>
        </div>
        <div class="review-stars" aria-label="${review.rating} out of 5 stars">
          ${"★".repeat(review.rating)}${"☆".repeat(5 - review.rating)}
        </div>
      </div>
      <p class="review-text">${escapeHTML(review.text)}</p>
      <button class="delete-review" type="button"
        data-delete="${escapeHTML(review.id)}">Delete this review</button>
    </article>
  `).join("");
}

form.addEventListener("submit", event => {
  event.preventDefault();
  formMessage.textContent = "";

  const name = nameInput.value.trim();
  const text = textInput.value.trim();

  if (!selectedRating) {
    formMessage.textContent = "Please select a star rating.";
    return;
  }

  if (!text) {
    formMessage.textContent = "Please write your experience.";
    return;
  }

  const review = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    name: name.slice(0, 40),
    rating: selectedRating,
    text: text.slice(0, 1000),
    date: new Date().toLocaleDateString()
  };

  reviews.push(review);

  if (!saveReviews()) {
    reviews.pop();
    return;
  }

  form.reset();
  selectedRating = 0;
  updateRatingButtons();

  formMessage.textContent = "Your review has been saved on this device!";
  renderReviews();
});

document.getElementById("reviewsList").addEventListener("click", event => {
  const button = event.target.closest("[data-delete]");
  if (!button) return;

  const id = button.dataset.delete;
  const previous = reviews;

  reviews = reviews.filter(review => review.id !== id);

  if (!saveReviews()) {
    reviews = previous;
    return;
  }

  renderReviews();
  formMessage.textContent = "Review deleted from this device.";
});

updateRatingButtons();
renderReviews();
