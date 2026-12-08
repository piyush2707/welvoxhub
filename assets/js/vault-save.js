
(() => {
  "use strict";

  const KEY = "welvoxhub_my_vault_v1";

  const pageTypes = {
    "skills.html": "Skill",
    "ai-tools.html": "AI Tool",
    "projects.html": "Project",
    "opportunities.html": "Opportunity",
    "startups.html": "Startup",
    "creators.html": "Creator",
    "learning.html": "Learning"
  };

  const pageName = location.pathname.split("/").pop();
  const params = new URLSearchParams(location.search);

  const type = pageName === "resource.html"
    ? (params.get("type") || "Other")
    : (pageTypes[pageName] || "Other");

  const style = document.createElement("style");

  style.textContent = `
    .wh-save-button {
      display: inline-block;
      margin-top: 12px;
      padding: 10px 14px;
      border: 1px solid #171717;
      background: transparent;
      color: #171717;
      font: 700 11px sans-serif;
      cursor: pointer;
      transition: background .2s ease, transform .2s ease;
    }

    .wh-save-button:hover {
      background: #d7ff64;
      transform: translateY(-2px);
    }

    .wh-save-button.is-saved {
      background: #d7ff64;
    }

    @media (prefers-reduced-motion: reduce) {
      .wh-save-button {
        transition: none;
      }
    }
  `;

  document.head.appendChild(style);

  function getItems() {
    try {
      const data = JSON.parse(localStorage.getItem(KEY) || "[]");
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  }

  function scan(root) {
    const cards = [];

    if (root.matches?.("article")) {
      cards.push(root);
    }

    if (root.querySelectorAll) {
      cards.push(...root.querySelectorAll("article"));
    }

    cards.forEach(card => {
      if (card.dataset.vaultReady) return;

      const heading = card.querySelector("h3,h2");

      const link = [...card.querySelectorAll("a[href]")].find(anchor => {
        try {
          return /^https?:$/.test(new URL(anchor.href).protocol);
        } catch {
          return false;
        }
      });

      if (!heading || !link) return;

      const title = heading.textContent.trim();
      const url = link.href;

      if (!title) return;

      card.dataset.vaultReady = "yes";

      const button = document.createElement("button");

      button.type = "button";
      button.className = "wh-save-button";

      function refresh() {
        const saved = getItems().some(item => item.url === url);

        button.textContent = saved
          ? "♥ Saved to My Vault"
          : "♡ Save to My Vault";

        button.classList.toggle("is-saved", saved);
        button.setAttribute("aria-pressed", String(saved));
      }

      button.addEventListener("click", () => {
        const items = getItems();
        const index = items.findIndex(item => item.url === url);

        if (index >= 0) {
          items.splice(index, 1);
        } else {
          items.unshift({
            id: Date.now().toString(36) +
              Math.random().toString(36).slice(2),
            title: title.slice(0, 100),
            url,
            type,
            collection: "General",
            notes: "Saved from WelvoxHub",
            status: "Not Started",
            createdAt: new Date().toISOString()
          });
        }

        try {
          localStorage.setItem(KEY, JSON.stringify(items));
          refresh();
        } catch {
          alert("Could not update My Vault storage.");
        }
      });

      heading.insertAdjacentElement("afterend", button);

      refresh();
    });
  }

  scan(document);

  new MutationObserver(records => {
    records.forEach(record => {
      record.addedNodes.forEach(node => {
        if (node instanceof Element) {
          scan(node);
        }
      });
    });
  }).observe(document.body, {
    childList: true,
    subtree: true
  });
})();
