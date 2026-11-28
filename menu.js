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
  const spreads = [...catalog.querySelectorAll("[data-spread]")];
  const theatre = catalog.querySelector(".menu-theatre");
  const total = catalog.querySelector(".catalog-total");
  const film = theatre.querySelector(".menu-film");
  const filmCrop = film.querySelector(".film-crop");
  const filmOpen = film.querySelector(".film-open");
  const filmPlay = film.querySelector(".film-play");
  const filmTitles = {sushi:"Суши-бар",grill:"На гриле",noodles:"Жарка якисобы",cafe:"Латте-арт"};
  const ease = "cubic-bezier(.23,1,.32,1)";
  let visibleSpread = spreads[0];
  let requestedSpread = null;
  let media = null;
  let playingAllowed = !reducedMotion.matches && !navigator.connection?.saveData;
  let onScreen = true;
  let filmAnimation = null;
  let filmRevision = 0;

  function stopFilmTransition() {
    ++filmRevision;
    if (filmAnimation) filmAnimation.cancel();
    filmAnimation = null;
  }

  function labelPlayback() {
    const stopped = !media || media.paused;
    filmPlay.toggleAttribute("data-paused",stopped);
    filmPlay.setAttribute("aria-label",stopped ? "Воспроизвести видео" : "Приостановить видео");
  }

  function syncPlayback() {
    if (!media) return;
    if (playingAllowed && onScreen && !document.hidden && !dialog.open) {
      media.play().catch(labelPlayback);
    } else {
      media.pause();
    }
    labelPlayback();
  }

  function setFilmSize(expanded) {
    film.classList.toggle("is-open",expanded);
    filmOpen.setAttribute("aria-expanded",String(expanded));
    const action = expanded ? "Свернуть видео" : "Увеличить видео приготовления";
    filmOpen.setAttribute("aria-label",action);
    filmOpen.firstElementChild.textContent = expanded ? "Свернуть" : filmTitles[media.dataset.film];
    filmOpen.lastElementChild.textContent = expanded ? "↙" : "↗";
  }

  // Project the previous rectangle onto the new layout. The video keeps playing
  // through the move, including the last frame where it becomes a small monitor.
  function moveFilm(from, to, duration, hold = 0) {
    const stage = theatre.getBoundingClientRect();
    const bounds = rect => ({
      left:(rect.left-stage.left)+"px",top:(rect.top-stage.top)+"px",right:"auto",bottom:"auto",
      width:rect.width+"px",height:rect.height+"px"
    });
    const start = bounds(from);
    filmAnimation = film.animate([
      {...start,offset:0}, {...start,offset:hold,easing:ease}, {...bounds(to),offset:1}
    ],{duration});
  }

  function changeFilm(key, introduce) {
    stopFilmTransition();
    const revision = filmRevision;
    const different = media?.dataset.film !== key;
    if (different) {
      media?.pause();
      const video = document.createElement("video");
      video.muted = true;
      video.defaultMuted = true;
      video.loop = true;
      video.playsInline = true;
      video.preload = playingAllowed ? "auto" : "none";
      video.dataset.film = key;
      video.poster = "assets/motion-"+key+".webp";
      video.src = "assets/motion-"+key+".mp4";
      video.addEventListener("play",labelPlayback);
      video.addEventListener("pause",labelPlayback);
      video.addEventListener("error",() => { if (media === video) film.hidden = true; },{once:true});
      media = video;
      filmCrop.replaceChildren(video);
      setFilmSize(film.classList.contains("is-open"));
    }
    film.hidden = false;
    syncPlayback();
    if (!introduce || reducedMotion.matches || !playingAllowed || film.classList.contains("is-open")) return;
    const started = performance.now();
    function cutFromKitchen() {
      if (revision !== filmRevision || performance.now()-started > 850 || !onScreen || dialog.open || media.paused) return;
      const small = film.getBoundingClientRect();
      film.classList.add("is-open");
      const large = film.getBoundingClientRect();
      film.classList.remove("is-open");
      moveFilm(large,small,1050,.20);
    }
    if (media.readyState >= 3 && !media.paused) cutFromKitchen();
    else media.addEventListener("playing",cutFromKitchen,{once:true});
  }
  filmOpen.addEventListener("click", () => {
    const previous = film.getBoundingClientRect();
    stopFilmTransition();
    setFilmSize(!film.classList.contains("is-open"));
    if (!reducedMotion.matches) moveFilm(previous,film.getBoundingClientRect(),400);
  });
  filmPlay.addEventListener("click", () => {
    stopFilmTransition();
    playingAllowed = media.paused;
    syncPlayback();
  });
  new IntersectionObserver(entries => {
    onScreen = entries[0].isIntersecting;
    syncPlayback();
  }).observe(theatre);
  document.addEventListener("visibilitychange",syncPlayback);
  dialog.addEventListener("close",syncPlayback);

  async function changeSpread(key, animate) {
    const incoming = spreads.find(p => p.dataset.spread === key);
    if (requestedSpread === incoming) return;
    requestedSpread = incoming;
    const img = incoming.querySelector("img");
    if (img.dataset.src) { img.src = img.dataset.src; delete img.dataset.src; }
    if (incoming !== visibleSpread && !img.complete) {
      try { await img.decode(); } catch { /* Dish details stay available on slow connections. */ }
    }
    if (requestedSpread !== incoming) return;
    const outgoing = visibleSpread;
    const forward = spreads.indexOf(incoming) > spreads.indexOf(outgoing);
    const move = animate && !reducedMotion.matches;
    for (const spread of spreads) {
      spread.getAnimations({subtree:true}).forEach(effect => effect.cancel());
      spread.hidden = spread !== incoming && spread !== outgoing;
      spread.style.zIndex = spread === incoming ? "2" : "1";
      spread.inert = spread !== incoming;
    }
    visibleSpread = incoming;
    if (outgoing !== incoming && move) {
      const shut = forward ? "polygon(103% 0,110% 0,110% 100%,113% 100%)" :
        "polygon(-10% 0,-3% 0,-13% 100%,-10% 100%)";
      const reveal = incoming.animate([{clipPath:shut},{clipPath:"polygon(0 0,100% 0,100% 100%,0 100%)"}],
        {duration:620,easing:"cubic-bezier(.65,0,.25,1)"});
      img.animate([{transform:"scale(1.08) translateX("+ (forward ? 3 : -3) +"%)"},{transform:"none"}],{duration:750,easing:ease});
      incoming.querySelector(".spread-type h2").animate([{transform:"translateY(.24em)",opacity:0},{transform:"none",opacity:1}],
        {duration:450,delay:170,easing:ease,fill:"backwards"});
      reveal.finished.then(() => { if (outgoing !== visibleSpread) outgoing.hidden = true; },()=>{});
    } else if (outgoing !== incoming) outgoing.hidden = true;
    changeFilm(incoming.dataset.film,move && outgoing !== incoming);
  }

  function showCategory(requested, animate = false) {
    const category = filters.some(link => link.dataset.filter === requested) ? requested : "all";
    const changed = catalog.dataset.category !== category;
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
    if (changed) {
      const n = readingOrder.length;
      total.textContent = n + (n === 1 ? " позиция" : n < 5 ? " позиции" : " позиций");
      changeSpread(category,animate);
      if (animate && !reducedMotion.matches) {
        readingOrder.slice(0,4).forEach((item,i) => {
          item.getAnimations().forEach(a => a.cancel());
          item.animate([{opacity:.2,transform:"translateY(12px)"},{opacity:1,transform:"none"}],
            {duration:320,delay:i*38,easing:ease,fill:"backwards"});
        });
      }
    }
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
    syncPlayback();
    turnPhoto(item, direction);
  }

  function applyLocation(direction = 1, animate = false) {
    waitingForBack = false;
    const query = new URLSearchParams(location.search);
    showCategory(query.get("category"),animate);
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
      applyLocation(1,event.detail !== 0);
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
    playingAllowed = !reducedMotion.matches;
    if (reducedMotion.matches) {
      stopFilmTransition();
      for (const spread of spreads) {
        spread.getAnimations({subtree:true}).forEach(a=>a.cancel());
        spread.hidden = spread !== visibleSpread;
      }
    }
    syncPlayback();
    if (reducedMotion.matches) photo.getAnimations().forEach(animation => animation.cancel());
  });
  window.addEventListener("popstate", () => applyLocation(1,true));
  applyLocation();
})();
