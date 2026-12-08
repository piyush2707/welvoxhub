
(() => {
  "use strict";

  const COLLECTIONS = {
    "Skill": "data/skills.json",
    "AI Tool": "data/ai-tools.json",
    "Opportunity": "data/opportunities.json",
    "Startup": "data/startups.json",
    "Creator": "data/creators.json",
    "Project": "data/projects.json",
    "Learning": "data/learning-paths.json"
  };

  const params = new URLSearchParams(window.location.search);
  const requestedType = params.get("type") || "";
  const requestedId = params.get("id") || "";
  const requestedName = params.get("name") || "";

  const $ = id => document.getElementById(id);

  const elements = {
    title: $("resourceTitle"),
    description: $("resourceDescription"),
    overview: $("resourceOverview"),
    type: $("resourceType"),
    meta: $("resourceMeta"),
    tagsSection: $("tagsSection"),
    tags: $("resourceTags"),
    toolsSection: $("toolsSection"),
    tools: $("resourceTools"),
    skills: $("resourceSkills"),
    stepsSection: $("stepsSection"),
    steps: $("resourceSteps"),
    outcomeSection: $("outcomeSection"),
    outcome: $("resourceOutcome"),
    sourceTitle: $("sourceTitle"),
    sourceDescription: $("sourceDescription"),
    sourceLink: $("sourceLink"),
    category: $("sourceCategory"),
    owner: $("sourceOwner"),
    level: $("sourceLevel"),
    duration: $("sourceDuration"),
    notFound: $("notFound"),
    content: document.querySelector(".resource-content"),
    hero: document.querySelector(".resource-hero")
  };

  function value(item, keys) {
    for (const key of keys) {
      const result = item[key];

      if (typeof result === "string" && result.trim()) {
        return result.trim();
      }
    }

    return "";
  }

  function safeExternalUrl(raw) {
    if (typeof raw !== "string") return "";

    try {
      const url = new URL(raw);

      if (url.protocol === "https:" || url.protocol === "http:") {
        return url.href;
      }
    } catch {
      return "";
    }

    return "";
  }

  function makeTag(text) {
    const span = document.createElement("span");
    span.className = "tag";
    span.textContent = text;
    return span;
  }

  function showTags(container, values) {
    container.replaceChildren();

    if (!Array.isArray(values) || values.length === 0) {
      return false;
    }

    values.forEach(item => {
      if (typeof item === "string" && item.trim()) {
        container.appendChild(makeTag(item.trim()));
      }
    });

    return container.children.length > 0;
  }

  function addMeta(text) {
    if (!text) return;

    const span = document.createElement("span");
    span.textContent = text;
    elements.meta.appendChild(span);
  }

  function showSteps(item) {
    const steps = Array.isArray(item.steps) ? item.steps : [];

    if (!steps.length) return;

    elements.steps.replaceChildren();

    steps.forEach((step, index) => {
      const wrapper = document.createElement("article");
      wrapper.className = "step-item";

      const number = document.createElement("span");
      number.className = "step-number";
      number.textContent = String(index + 1).padStart(2, "0");

      const content = document.createElement("div");
      const heading = document.createElement("h3");
      const description = document.createElement("p");

      if (typeof step === "string") {
        heading.textContent = step;
        description.hidden = true;
      } else {
        heading.textContent = value(step, ["title", "name"]) || "Learning step";
        description.textContent = value(step, ["description"]);
        if (!description.textContent) description.hidden = true;

        const link = safeExternalUrl(step.url);

        if (link) {
          const anchor = document.createElement("a");
          anchor.href = link;
          anchor.target = "_blank";
          anchor.rel = "noopener noreferrer";
          anchor.textContent = "Open lesson ↗";
          anchor.style.display = "inline-block";
          anchor.style.marginTop = "10px";
          anchor.style.fontSize = "11px";
          anchor.style.fontWeight = "700";
          content.appendChild(anchor);
        }
      }

      content.prepend(heading);
      content.appendChild(description);

      wrapper.append(number, content);
      elements.steps.appendChild(wrapper);
    });

    elements.stepsSection.hidden = elements.steps.children.length === 0;
  }

  function showNotFound() {
    if (elements.hero) elements.hero.hidden = true;
    if (elements.content) elements.content.hidden = true;
    if (elements.notFound) elements.notFound.hidden = false;

    document.title = "Resource Not Found — WelvoxHub";
  }

  function displayResource(item, type) {
    const title = value(item, ["name", "title"]);
    const description = value(item, ["description"]);
    const category = value(item, ["category"]);
    const owner = value(item, ["owner", "sourceType"]);
    const difficulty = value(item, ["difficulty", "level"]);
    const duration = value(item, ["duration"]);
    const originalUrl = safeExternalUrl(item.url);

    document.title = title + " — WelvoxHub";

    elements.title.textContent = title;
    elements.description.textContent =
      description || "Explore this resource and discover what it offers.";

    elements.overview.textContent =
      description || "No additional overview is available yet.";

    elements.type.textContent = "WELVOXHUB / " + type.toUpperCase();

    elements.meta.replaceChildren();
    addMeta(type);
    addMeta(category);
    addMeta(difficulty);
    addMeta(duration);

    elements.category.textContent = category || "Not specified";
    elements.owner.textContent = owner || "Not specified";
    elements.level.textContent = difficulty || "Not specified";
    elements.duration.textContent = duration || "Not specified";

    elements.sourceTitle.textContent = owner || "Original source";
    elements.sourceDescription.textContent =
      "Visit the original provider to explore the complete resource.";

    if (originalUrl) {
      elements.sourceLink.href = originalUrl;
      elements.sourceLink.hidden = false;
      elements.sourceLink.target = "_blank";
      elements.sourceLink.rel = "noopener noreferrer";
    } else {
      elements.sourceLink.hidden = true;
    }

    const tags = Array.isArray(item.tags) ? item.tags : [];
    elements.tagsSection.hidden = !showTags(elements.tags, tags);

    const tools = Array.isArray(item.tools) ? item.tools : [];
    const skills = Array.isArray(item.skills) ? item.skills : [];

    const hasTools = showTags(elements.tools, tools);
    const hasSkills = showTags(elements.skills, skills);

    elements.toolsSection.hidden = !hasTools && !hasSkills;

    const toolsHeading = elements.tools.previousElementSibling;
    const skillsHeading = elements.skills.previousElementSibling;

    if (toolsHeading) toolsHeading.hidden = !hasTools;
    if (skillsHeading) skillsHeading.hidden = !hasSkills;

    showSteps(item);

    const outcome = value(item, ["outcome"]);

    elements.outcome.textContent = outcome;
    elements.outcomeSection.hidden = !outcome;

    const saveCard = document.createElement("article");
    saveCard.className = "resource-card";
    saveCard.style.marginTop = "18px";

    const saveHeading = document.createElement("h2");
    saveHeading.textContent = title;

    const saveLink = document.createElement("a");
    saveLink.href = originalUrl || window.location.href;
    saveLink.textContent = "Open resource";

    saveCard.append(saveHeading, saveLink);

    const existingSaveCard = document.getElementById("resourceSaveCard");

    if (existingSaveCard) existingSaveCard.remove();

    saveCard.id = "resourceSaveCard";
    elements.content.appendChild(saveCard);
  }

  async function loadResource() {
    if (!COLLECTIONS[requestedType]) {
      showNotFound();
      return;
    }

    try {
      const response = await fetch(COLLECTIONS[requestedType]);

      if (!response.ok) {
        throw new Error("Could not load resource collection.");
      }

      const collection = await response.json();

      if (!Array.isArray(collection)) {
        throw new Error("Invalid resource collection.");
      }

      const resource = collection.find(item => {
        const id = value(item, ["id"]);
        const name = value(item, ["name", "title"]);

        if (requestedId && id === requestedId) return true;

        if (requestedName && name.toLowerCase() === requestedName.toLowerCase()) {
          return true;
        }

        return false;
      });

      if (!resource) {
        showNotFound();
        return;
      }

      displayResource(resource, requestedType);

    } catch (error) {
      console.error("WelvoxHub resource error:", error);
      showNotFound();
    }
  }

  const year = $("year");

  if (year) {
    year.textContent = new Date().getFullYear();
  }

  loadResource();

})();
