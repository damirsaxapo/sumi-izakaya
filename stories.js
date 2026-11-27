"use strict";

(() => {
  const report = document.querySelector("[data-k-report]");
  if (report) {
    const chapters = [...report.querySelectorAll("[data-chapter]")];
    const frames = [...report.querySelectorAll("[data-frame]")];
    const chapterLinks = [...document.querySelectorAll(".k-chapter-nav a")];
    const monitor = report.querySelector(".k-monitor");
    const caption = monitor.querySelector(".k-frame-label");
    let activeChapter = null;
    let frameRequested = false;

    function syncStory() {
      frameRequested = false;
      const rect = report.getBoundingClientRect();
      const readingLine = innerHeight * .5;
      let current = chapters[0];
      for (const chapter of chapters) {
        if (chapter.getBoundingClientRect().top > readingLine) break;
        current = chapter;
      }

      if (activeChapter !== current.id) {
        activeChapter = current.id;
        caption.textContent = current.dataset.caption;
        frames.forEach(image => image.classList.toggle("active", image.dataset.frame === activeChapter));
        chapterLinks.forEach(link => {
          if (link.hash === "#" + activeChapter) link.setAttribute("aria-current", "location");
          else link.removeAttribute("aria-current");
        });
      }

      const progress = Math.max(0, Math.min(1, (readingLine - rect.top) / rect.height));
      monitor.style.setProperty("--read-progress", progress.toFixed(3));
    }

    function requestUpdate() {
      if (frameRequested) return;
      frameRequested = true;
      requestAnimationFrame(syncStory);
    }

    report.classList.add("is-ready");
    syncStory();
    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);
    document.fonts?.ready.then(requestUpdate);
  }

  const explorer = document.querySelector("[data-room-explorer]");
  if (explorer) {
    const zones = [...explorer.querySelectorAll("[data-room]")];
    const photos = [...explorer.querySelectorAll("[data-room-image]")];
    const title = explorer.querySelector("[data-view-title]");
    const kicker = explorer.querySelector("[data-view-kicker]");
    const detailsLink = explorer.querySelector("[data-view-link]");

    function showRoom(id) {
      const chosen = zones.find(zone => zone.dataset.room === id);
      if (!chosen) return;
      const entry = document.getElementById(id);
      zones.forEach(zone => {
        if (zone === chosen) zone.setAttribute("aria-current", "true");
        else zone.removeAttribute("aria-current");
      });
      photos.forEach(photo => {
        const selected = photo.dataset.roomImage === id;
        photo.classList.toggle("active", selected);
        photo.setAttribute("aria-hidden", String(!selected));
      });
      title.textContent = entry.dataset.zoneTitle;
      kicker.textContent = entry.dataset.zoneKicker;
      detailsLink.href = "#" + id;
    }

    zones.forEach((zone, index) => {
      zone.addEventListener("click", event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        showRoom(zone.dataset.room);
        // Keep the plan in view while selecting. The caption links to the full entry.
        history.replaceState(history.state, "", zone.hash);
      });
      zone.addEventListener("keydown", event => {
        const nextIndex = {
          ArrowRight: (index + 1) % zones.length,
          ArrowDown: (index + 1) % zones.length,
          ArrowLeft: (index + zones.length - 1) % zones.length,
          ArrowUp: (index + zones.length - 1) % zones.length,
          Home: 0,
          End: zones.length - 1
        }[event.key];
        if (nextIndex === undefined) return;
        event.preventDefault();
        zones[nextIndex].focus();
        zones[nextIndex].click();
      });
    });
    showRoom(zones.some(zone => zone.hash === location.hash) ? location.hash.slice(1) : "counter");
    window.addEventListener("hashchange", () => {
      showRoom(location.hash.slice(1) || "counter");
    });
  }
})();
