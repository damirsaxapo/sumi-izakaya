"use strict";

(() => {
  const catalog = document.querySelector(".menu-catalog");
  const dialog = document.querySelector("#dish");
  const photo = dialog.querySelector("#dish-img");
  const plate = dialog.querySelector(".dish-plate");
  const sections = [...catalog.querySelectorAll("[data-section]")];
  const filters = [...catalog.querySelectorAll("[data-filter]")];
  const dishes = new Map([...catalog.querySelectorAll("[data-dish]")].map(item => [item.dataset.dish, item]));
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let activeDish = null;
  let opener = null;
  let readingOrder = [];
  let waitingForBack = false;
  let photoRevision = 0;

  function showCategory(requested) {
    const category = filters.some(link => link.dataset.filter === requested) ? requested : "all";
    catalog.dataset.category = category;
    for (const link of filters) {
      if (link.dataset.filter === category) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    }
    for (const section of sections) {
      section.hidden = category !== "all" && category !== "chef" && section.dataset.section !== category;
      for (const item of section.querySelectorAll("[data-dish]")) {
        item.hidden = category === "chef" && !item.hasAttribute("data-chef");
      }
    }
    readingOrder = [...dishes.values()].filter(item => !item.hidden && !item.closest("[data-section]").hidden);
  }

  async function turnPhoto(item, direction) {
    const revision = ++photoRevision;
    photo.getAnimations().forEach(animation => animation.cancel());
    plate.dataset.dish = item.dataset.dish;
    photo.src = item.querySelector("img").src;
    photo.alt = item.querySelector(".item-name").textContent;
    plate.dataset.loading = "true";
    try {
      await photo.decode();
    } catch {
      // An interrupted image request is normal when the guest turns several pages.
    }
    if (revision !== photoRevision || !dialog.open) return;
    delete plate.dataset.loading;
    if (reducedMotion.matches || !photo.naturalWidth) return;

    // A slanted edge travels across the photo like a sheet pulled from a print sleeve.
    const left = "polygon(0 0, 12% 0, 0 100%, 0 100%)";
    const right = "polygon(88% 0, 100% 0, 100% 100%, 100% 100%)";
    const edge = direction < 0 ? right : left;
    const offset = direction < 0 ? "-2%" : "2%";
    photo.animate([
      { clipPath: edge, transform: "translateX(" + offset + ") scale(1.045)" },
      { clipPath: "polygon(0 0, 100% 0, 100% 100%, 0 100%)", transform: "translateX(0) scale(1)" }
    ], { duration: 300, easing: "cubic-bezier(.18,.7,.2,1)" });
  }

  function showDish(item, direction) {
    const text = selector => item.querySelector(selector).textContent;
    dialog.querySelector("#dish-cat").textContent = item.closest("[data-section]").querySelector("h2").textContent;
    dialog.querySelector("#dish-name").textContent = text(".item-name");
    dialog.querySelector("#dish-desc").textContent = text(".item-description");
    dialog.querySelector("#dish-allergens").textContent = text(".item-allergens");
    dialog.querySelector("#dish-size").textContent = text(".item-meta");
    dialog.querySelector("#dish-price").textContent = text(".item-price");
    dialog.querySelector("#dish-position").textContent = (readingOrder.indexOf(item) + 1) + " / " + readingOrder.length;
    activeDish = item;
    if (!dialog.open) dialog.showModal();
    turnPhoto(item, direction);
  }

  function applyLocation(direction = 1) {
    waitingForBack = false;
    const query = new URLSearchParams(location.search);
    showCategory(query.get("category"));
    const item = dishes.get(query.get("dish") || location.hash.slice(1));
    if (item) {
      if (!readingOrder.includes(item)) showCategory(item.closest("[data-section]").dataset.section);
      showDish(item, direction);
    } else if (dialog.open) {
      ++photoRevision;
      photo.getAnimations().forEach(animation => animation.cancel());
      dialog.close();
      const returnTo = opener || activeDish.querySelector("summary");
      // The browser restores its own focus after popstate. Restore the exact opener once that completes.
      requestAnimationFrame(() => {
        if (!dialog.open && returnTo.getClientRects().length) returnTo.focus({ preventScroll: true });
      });
      opener = null;
      activeDish = null;
    }
  }

  function dismissDish() {
    if (waitingForBack) return;
    if (history.state?.sumiDishEntry) {
      waitingForBack = true;
      history.back();
      return;
    }
    const url = new URL(location.href);
    url.searchParams.delete("dish");
    if (dishes.has(url.hash.slice(1))) {
      url.hash = "";
      if (url.searchParams.has("category")) url.searchParams.set("category", catalog.dataset.category);
    }
    history.replaceState(history.state, "", url);
    applyLocation();
  }

  function turnDish(direction) {
    if (!dialog.open || waitingForBack || !readingOrder.length) return;
    const index = readingOrder.indexOf(activeDish);
    const next = readingOrder[(index + direction + readingOrder.length) % readingOrder.length];
    const url = new URL(location.href);
    url.searchParams.set("dish", next.dataset.dish);
    history.replaceState(history.state, "", url);
    showDish(next, direction);
  }

  document.addEventListener("click", event => {
    if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const step = event.target.closest("#dish [data-step]");
    if (step) {
      turnDish(Number(step.dataset.step));
      return;
    }
    const link = event.target.closest(".menu-filters a[data-filter]");
    if (link) {
      event.preventDefault();
      if (link.hasAttribute("aria-current")) return;
      history.pushState(null, "", link.href);
      applyLocation();
      return;
    }
    const trigger = event.target.closest(".menu-item summary, [data-open-dish]");
    if (!trigger) return;
    event.preventDefault();
    const id = trigger.dataset.openDish || trigger.parentElement.dataset.dish;
    const url = new URL(location.href);
    if (!readingOrder.includes(dishes.get(id))) url.searchParams.delete("category");
    url.searchParams.set("dish", id);
    opener = trigger;
    history.pushState({ sumiDishEntry: true }, "", url);
    applyLocation();
  });

  dialog.querySelector(".menu-dialog-close").addEventListener("click", dismissDish);
  dialog.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    turnDish(event.key === "ArrowLeft" ? -1 : 1);
  });
  dialog.addEventListener("cancel", event => {
    event.preventDefault();
    dismissDish();
  });
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dismissDish();
  });
  reducedMotion.addEventListener("change", () => {
    if (reducedMotion.matches) photo.getAnimations().forEach(animation => animation.cancel());
  });
  window.addEventListener("popstate", () => applyLocation());
  applyLocation();
})();
