(() => {
  const poster = document.querySelector(".food-poster");
  const scenes = [...poster.querySelectorAll(".poster-scene")];
  const meter = [...poster.querySelectorAll(".poster-meter i")];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
  const slides = [
    { name:"Нигири абури", note:"Лосось, тёплый рис и короткое касание огня.", dish:"aburi" },
    { name:"Вечерняя робата", note:"Якитори с пореем, глазурь тарэ и живые угли.", dish:"yakitori" },
    { name:"Ледяная матча", note:"Взбитая матча, холодное молоко и крупный лёд.", dish:"matcha" }
  ];
  const easeOut = "cubic-bezier(.23,1,.32,1)";
  let current = 0;
  let requested = 0;
  let revision = 0;
  let gesture = null;
  let pointerFrame = 0;

  function loadScene(index) {
    const img = scenes[index].querySelector("img");
    if (img.dataset.src) {
      img.src = img.dataset.src;
      delete img.dataset.src;
    }
    return img;
  }

  // Fetch the secondary cutouts as the dish carousel approaches the viewport.
  function prepareSlides() { scenes.forEach((scene, i) => loadScene(i)); }
  const nearby = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    nearby.disconnect();
    prepareSlides();
  }, { rootMargin:"500px" });
  nearby.observe(poster);

  function animateIn(element, frames, duration) {
    element.getAnimations().forEach(animation => animation.cancel());
    element.animate(frames, { duration, easing:easeOut });
  }

  async function step(direction, instant = false) {
    requested = (requested + direction + scenes.length) % scenes.length;
    delete poster.dataset.intro;
    const next = requested;
    const token = ++revision;
    const image = loadScene(next);
    if (!image.complete) {
      try { await image.decode(); } catch { /* The caption and dish link are still usable. */ }
    }
    if (token !== revision || current === next) return;
    const outgoing = scenes[current];
    const incoming = scenes[next];
    const move = !instant && !reduce.matches;
    poster.toggleAttribute("data-instant", instant || reduce.matches);
    const oldImg = outgoing.querySelector("img");
    oldImg.style.removeProperty("transform");
    outgoing.classList.remove("active");
    incoming.classList.add("active");
    poster.dataset.theme = incoming.dataset.scene;
    poster.querySelector("#cover-label").textContent = slides[next].name;
    poster.querySelector("#cover-notes").textContent = slides[next].note;
    poster.querySelector("#cover-dish").href = "menu.html?dish=" + slides[next].dish;
    poster.querySelector("#cover-count").textContent = (next + 1) + " / " + scenes.length;
    meter.forEach((item,index) => item.classList.toggle("current", next === index));
    if (move) {
      animateIn(incoming.querySelector(".poster-word"), [
        {transform:"translateX(" + direction * 7 + "%)",opacity:.2},
        {transform:"translateX(0)",opacity:1}
      ], 480);
      animateIn(incoming.querySelector(".poster-object"), [
        {transform:"translateX(" + direction * 16 + "%) rotate(" + direction * 5 + "deg) scale(.93)",opacity:.15},
        {transform:"translateX(0) rotate(0deg) scale(1)",opacity:1}
      ], 620);
      animateIn(poster.querySelector(".poster-notes"), [
        {transform:"translateY(8px)",opacity:.65},{transform:"translateY(0)",opacity:1}
      ], 220);
    }
    current = next;
  }

  for (const [selector, direction] of [[".next", 1], [".prev", -1]]) {
    const control = poster.querySelector(selector);
    let touchStart = null;
    let lastTouch = -Infinity;
    control.addEventListener("pointerdown", event => {
      if (event.pointerType === "touch" && event.isPrimary) touchStart = [event.clientX, event.clientY];
    });
    control.addEventListener("pointercancel", () => { touchStart = null; });
    control.addEventListener("pointerup", event => {
      if (event.pointerType !== "touch" || !touchStart) return;
      const distance = Math.hypot(event.clientX - touchStart[0], event.clientY - touchStart[1]);
      touchStart = null;
      if (distance > 10) return;
      // Touch browsers can suppress the compatibility click directly after a swipe.
      lastTouch = performance.now();
      step(direction);
    });
    control.addEventListener("click", event => {
      if (event.detail && performance.now() - lastTouch < 450) return;
      step(direction, event.detail === 0);
    });
  }
  poster.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey || !["ArrowLeft","ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    step(event.key === "ArrowRight" ? 1 : -1, true);
  });

  // Native vertical scroll keeps control until a deliberate horizontal gesture.
  poster.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0 || event.target.closest("a,button")) return;
    gesture = { id:event.pointerId, x:event.clientX, y:event.clientY, offset:0, horizontal:false };
    poster.setPointerCapture(event.pointerId);
  });

  function resetImage() {
    if (pointerFrame) cancelAnimationFrame(pointerFrame);
    pointerFrame = 0;
    scenes[current].querySelector("img").style.removeProperty("transform");
  }
  poster.addEventListener("pointermove", event => {
    const img = scenes[current].querySelector("img");
    if (gesture && gesture.id === event.pointerId) {
      const dx = event.clientX - gesture.x;
      const dy = event.clientY - gesture.y;
      if (!gesture.horizontal && Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) {
        gesture = null;
        resetImage();
        return;
      }
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) gesture.horizontal = true;
      gesture.offset = dx;
      if (gesture.horizontal && !reduce.matches) img.style.transform = "translateX(" + Math.max(-36,Math.min(36,dx * .22)) + "px)";
    } else if (event.pointerType === "mouse" && finePointer.matches && !reduce.matches && !pointerFrame) {
      const bounds = poster.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width - .5;
      const y = (event.clientY - bounds.top) / bounds.height - .5;
      pointerFrame = requestAnimationFrame(() => {
        img.style.transform = "translate(" + (x * 13) + "px," + (y * 9) + "px)";
        pointerFrame = 0;
      });
    }
  });
  poster.addEventListener("pointerup", event => {
    if (!gesture || event.pointerId !== gesture.id) return;
    const { horizontal, offset } = gesture;
    gesture = null;
    resetImage();
    if (horizontal && Math.abs(offset) >= 42) step(offset < 0 ? 1 : -1);
  });
  poster.addEventListener("pointercancel", () => { gesture = null; resetImage(); });
  poster.addEventListener("pointerleave", () => { if (!gesture) resetImage(); });
  reduce.addEventListener("change", () => {
    resetImage();
    if (reduce.matches) poster.getAnimations({subtree:true}).forEach(animation=>animation.cancel());
  });

  const picker = document.querySelector(".period-picker");
  picker.addEventListener("click", event => {
    if (!event.target.closest("[data-period]") || reduce.matches || event.detail === 0) return;
    animateIn(document.querySelector(".day-film"), [
      {clipPath:"inset(0 0 0 12%)",opacity:.6},{clipPath:"inset(0 0 0 0%)",opacity:1}
    ], 380);
  });
})();
