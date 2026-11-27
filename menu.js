"use strict";

(() => {
  const catalog = document.querySelector(".menu-catalog");
  const dialog = document.querySelector("#dish");
  const sections = [...catalog.querySelectorAll("[data-section]")];
  const filters = [...catalog.querySelectorAll("[data-filter]")];
  const dishes = new Map([...catalog.querySelectorAll("[data-dish]")].map(item => [item.dataset.dish, item]));
  let activeDish = null;

  function showCategory(requested) {
    const category = filters.some(link => link.dataset.filter === requested) ? requested : "all";
    catalog.dataset.category = category;
    for (const link of filters) {
      if (link.dataset.filter === category) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    }
    for (const section of sections) {
      const categoryMatches = category === "all" || category === "chef" || section.dataset.section === category;
      section.hidden = !categoryMatches;
      for (const item of section.querySelectorAll("[data-dish]")) {
        item.hidden = category === "chef" && !item.hasAttribute("data-chef");
      }
    }
  }

  function showDish(item) {
    const text = selector => item.querySelector(selector).textContent;
    const name = text(".item-name");
    document.querySelector("#dish-img").src = item.querySelector("img").src;
    document.querySelector("#dish-img").alt = name;
    document.querySelector("#dish-cat").textContent = item.closest("[data-section]").querySelector("h2").textContent;
    document.querySelector("#dish-name").textContent = name;
    document.querySelector("#dish-desc").textContent = text(".item-description");
    document.querySelector("#dish-allergens").textContent = text(".item-allergens");
    document.querySelector("#dish-size").textContent = text(".item-meta");
    document.querySelector("#dish-price").textContent = text(".item-price");
    activeDish = item;
    if (!dialog.open) dialog.showModal();
  }

  function applyLocation() {
    const query = new URLSearchParams(location.search);
    showCategory(query.get("category"));
    const dish = dishes.get(query.get("dish"));
    if (dish) {
      showDish(dish);
    } else if (dialog.open) {
      dialog.close();
      const summary = activeDish?.querySelector("summary");
      if (summary?.getClientRects().length) summary.focus({ preventScroll: true });
      activeDish = null;
    }
  }

  function dismissDish() {
    if (history.state?.sumiDishEntry) {
      history.back();
      return;
    }
    const url = new URL(location.href);
    url.searchParams.delete("dish");
    history.replaceState(history.state, "", url);
    applyLocation();
  }

  catalog.addEventListener("click", event => {
    if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const link = event.target.closest("a[data-filter]");
    if (link) {
      event.preventDefault();
      if (link.hasAttribute("aria-current")) return;
      history.pushState(null, "", link.href);
      applyLocation();
      return;
    }
    const summary = event.target.closest("summary");
    if (!summary) return;
    event.preventDefault();
    const url = new URL(location.href);
    url.searchParams.set("dish", summary.parentElement.dataset.dish);
    history.pushState({ sumiDishEntry: true }, "", url);
    applyLocation();
  });

  dialog.querySelector(".menu-dialog-close").addEventListener("click", dismissDish);
  dialog.addEventListener("cancel", event => {
    event.preventDefault();
    dismissDish();
  });
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dismissDish();
  });
  window.addEventListener("popstate", applyLocation);
  applyLocation();
})();
