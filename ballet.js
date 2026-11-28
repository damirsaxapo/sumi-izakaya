(() => {
  const section = document.querySelector(".ballet");
  const frame = section.querySelector(".ballet-frame");
  const rail = [...section.querySelectorAll(".ballet-rail a")];
  const copies = [...section.querySelectorAll("[data-copy]")];
  const labels = section.querySelectorAll(".ballet-label");
  const sprites = [...section.querySelectorAll("[data-object]")];
  const foot = section.querySelector(".ballet-chapter");
  const next = section.querySelector(".ballet-next");
  const filmDialog = document.getElementById("ballet-film");
  const chapters = ["С вока", "Ингредиенты", "Подача"];
  const targets = ["#top", "#ingredients", "#serving", "#restaurant"];
  const reduced = matchMedia("(prefers-reduced-motion:reduce)");
  const portrait = matchMedia("(max-aspect-ratio:4/5), (max-width:700px) and (max-aspect-ratio:11/10)");
  const rust = [157,57,28], cream = [255,245,220];
  const clamp = v => Math.max(0, Math.min(1, v));
  const mix = (a,b,v) => a+(b-a)*v;
  function ease(v) { return v*v*(3-2*v); }
  function ramp(from,to,progress) { return ease(clamp((progress-from)/(to-from))); }

  // Each photo keeps its identity. Positions use fractions of the visible stage,
  // followed by scale, rotation in degrees, and opacity at each pose.
  const desktop = {
    bite:    [[.755,.46,1,0,1],   [.653,.48,.73,-8,.59],  [.58,.50,.54,-16,0], [.53,.57,.4,-25,0], [.5,.57,.3,-28,0]],
    noodles: [[.68,.52,.4,14,0],  [.633,.50,.69,9,.55],   [.555,.51,1,0,1],     [.525,.56,.75,-8,.84], [.50,.58,.27,-19,0]],
    prawn:   [[.64,.33,.32,-45,0],[.67,.45,.62,-24,.75],  [.703,.624,1,9,1],    [.625,.59,.8,-10,.95], [.52,.55,.4,-25,0]],
    lime:    [[.72,.32,.45,-28,0],[.70,.23,.72,-18,.85],  [.692,.234,1,10,1],   [.645,.30,.87,-10,.92], [.54,.49,.35,-32,0]],
    scallion:[[.64,.48,.3,38,0],  [.55,.36,.66,18,.75],   [.431,.385,1,-7,1],   [.442,.47,.87,19,.88], [.49,.54,.4,41,0]],
    plate:   [[.5,1.09,.7,-3,0],  [.5,1.09,.7,-3,0],       [.5,.95,.73,-3,0],    [.5,.67,.84,-2,.38], [.5,.525,1,0,1]]
  };
  const mobile = {
    bite:    [[.566,.452,1,0,1],  [.55,.455,.76,-6,.55], [.51,.49,.50,-12,0], [.50,.57,.4,-16,0], [.5,.57,.3,-20,0]],
    noodles: [[.47,.475,.36,14,0],[.49,.47,.71,8,.60],   [.49,.448,1,0,1],    [.49,.52,.75,-7,.84], [.50,.55,.24,-16,0]],
    prawn:   [[.46,.385,.36,-45,0],[.58,.465,.64,-16,.7],[.754,.545,1,12,1],  [.65,.54,.78,-6,.95], [.52,.52,.34,-25,0]],
    lime:    [[.55,.385,.44,-24,0],[.62,.32,.74,-18,.8], [.704,.321,1,12,1],  [.63,.35,.83,-9,.90], [.56,.48,.42,-20,0]],
    scallion:[[.43,.45,.32,38,0], [.35,.41,.68,16,.75],  [.212,.403,1,-9,1],  [.34,.48,.78,12,.8], [.47,.52,.35,31,0]],
    plate:   [[.5,.89,.7,-3,0],   [.5,.89,.7,-3,0],      [.5,.83,.74,-3,0],   [.5,.62,.85,-1,.4], [.5,.51,1,0,1]]
  };
  let top = 0, width = 0, height = 0, travel = 1;
  let current = -1, last = -1, pending = 0, poses = desktop;

  const paintedPoses = {};
  let renderPausedMesh;
  let refreshKitchenMotion;

  function selectChapter(chapter) {
    if (chapter === current) return;
    current = chapter;
    frame.dataset.chapter = String(chapter);
    copies.forEach((copy,i) => {
      copy.inert = i !== chapter;
      copy.setAttribute("aria-hidden", String(i !== chapter));
    });
    rail.forEach((link,i) => {
      if (i === chapter) link.setAttribute("aria-current","step");
      else link.removeAttribute("aria-current");
    });
    foot.firstChild.nodeValue = "0" + (chapter+1) + " / 03";
    foot.querySelector("span").textContent = chapters[chapter];
    next.setAttribute("href", targets[chapter+1]);
    next.firstChild.textContent = ["Листать дальше","К подаче","К ресторану"][chapter];
  }

  function render() {
    pending = 0;
    const scroll = clamp((window.scrollY-top)/travel);
    const chapter = scroll < .27 ? 0 : scroll < .735 ? 1 : 2;
    // Reduced motion switches between fully composed stills, including when using the links.
    const p = reduced.matches ? chapter/2 : scroll;
    if (p === last) return;
    last = p;
    selectChapter(chapter);
    const tint = ramp(.13,.43,p);
    const bgcolor = "rgb("+rust.map((v,i)=>Math.round(mix(v,cream[i],tint))).join(",")+")";
    const foreground = tint < .31 ? "var(--cream)" : "var(--espresso)";
    document.body.style.setProperty("--scene-paper",bgcolor);
    document.body.style.setProperty("--scene-ink",foreground);
    frame.style.backgroundColor = bgcolor;
    frame.style.color = foreground;
    const intro = 1-ramp(.10,.27,p);
    const center = ramp(.27,.40,p)*(1-ramp(.62,.735,p));
    const end = ramp(.735,.89,p);
    copies.forEach((copy,i) => { copy.style.opacity = [intro,center,end][i]; });
    labels.forEach(label => { label.style.opacity = center; });

    // Hold the opening and ending long enough to read, including during a fast touch scroll.
    const stops = [.075,.255,.48,.745,.925];
    let segment = 0;
    while (segment < stops.length-2 && p > stops[segment+1]) segment++;
    const f = ramp(stops[segment],stops[segment+1],p);
    for (const img of sprites) {
      const frames = poses[img.dataset.object];
      const [x,y,scale,rotation,alpha] = frames[segment].map((v,i)=>mix(v,frames[segment+1][i],f));
      paintedPoses[img.dataset.object] = {x, y, scale, rotation, alpha};
      img.style.opacity = alpha;
      img.style.transform = "translate3d("+x*width+"px,"+y*height+"px,0) translate(-50%,-50%) rotate("+rotation+"deg) scale("+scale+")";
    }
    renderPausedMesh?.();
  }

  function measure() {
    const pin = parseFloat(getComputedStyle(frame).top) || 0;
    top = window.scrollY + section.getBoundingClientRect().top - pin;
    width = frame.clientWidth;
    height = frame.clientHeight;
    travel = Math.max(1,section.offsetHeight-height);
    poses = portrait.matches ? mobile : desktop;
    last = -1;
    render();
  }
  // Resample the photograph as a connected strip mesh. Neighbouring rows share
  // edge positions; each row can bend, stretch and shear independently.
  function startKitchenMotion() {
    const art = frame.querySelector(".ballet-art");
    const canvas = document.createElement("canvas");
    canvas.className = "ballet-live-art";
    const context = canvas.getContext("2d", { alpha: true });
    if (!context) return;
    const sources = sprites.filter(img => img.dataset.object === "bite" || img.dataset.object === "noodles");
    sources[1].after(canvas);

    const pause = document.createElement("button");
    pause.type = "button";
    pause.className = "ballet-pause";
    pause.title = pause.ariaLabel = "Пауза анимации блюда";
    pause.setAttribute("aria-pressed", "false");
    pause.hidden = true;
    frame.append(pause);

    let ready = false, paused = false, visible = false;
    let animation = 0, previousTime = 0, phase = 0;
    let previousScroll = 0, filteredSpeed = 0, bend = 0, bendSpeed = 0;
    let resolution = 1, plateWidth = 0, plateHeight = 0;
    const plate = sprites.find(img => img.dataset.object === "plate");
    const textures = new Map();

    // Restrict backing buffers to the displayed size, also on high-density phones.
    function resize() {
      if (!ready) return;
      resolution = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1450000 / (width * height)));
      canvas.width = Math.max(1, Math.round(width * resolution));
      canvas.height = Math.max(1, Math.round(height * resolution));
      const plateFit = Math.min(plate.clientWidth / plate.naturalWidth, plate.clientHeight / plate.naturalHeight);
      plateWidth = Number.isFinite(plateFit) ? plate.naturalWidth * plateFit : 0;
      plateHeight = Number.isFinite(plateFit) ? plate.naturalHeight * plateFit : 0;
      for (const img of sources) {
        const fit = Math.min(img.clientWidth / img.naturalWidth, img.clientHeight / img.naturalHeight);
        const displayWidth = img.naturalWidth * fit;
        const displayHeight = img.naturalHeight * fit;
        const texture = textures.get(img.dataset.object) || { image: document.createElement("canvas") };
        texture.w = displayWidth;
        texture.h = displayHeight;
        texture.image.width = Math.max(1, Math.round(displayWidth * resolution));
        texture.image.height = Math.max(1, Math.round(displayHeight * resolution));
        texture.image.getContext("2d").drawImage(img, 0, 0, texture.image.width, texture.image.height);
        textures.set(img.dataset.object, texture);
      }
      refresh();
    }

    function edgeAt(v, lane, spiral) {
      if (spiral) {
        // The top curl is suspended; a wave down the length opens one turn
        // while closing the next. Vertical pitch changes in the same phase.
        const weight = ramp(.035, .87, v);
        const coil = Math.sin(phase * 1.55 - v * 7.2);
        return [
          weight * (.049 * Math.sin(phase * 1.28 - v * 4.6) + .13 * bend),
          weight * (.016 * coil + .012 * Math.sin(v * 13.6 - phase * 1.4) + .034 * bend),
          weight * (.115 * coil + .10 * bend)
        ];
      }
      // The prawn, lime and chopsticks lie entirely above the hinge.
      // Below 75% height the photographed tails split across two transparent gaps.
      const length = Math.max(0, (v - .42) / .58);
      const weight = length * length;
      const tip = ramp(.75, 1, v);
      return [
        weight * (.051 * Math.sin(phase * 1.52 - v * 3.7)
          + .016 * Math.sin(phase * 2.3 - v * 5) + .16 * bend)
          + tip * .031 * Math.sin(phase * 1.83 + lane * 2.1 - v * 3.9),
        weight * (.012 * Math.cos(phase * 1.52 - v * 4.1) + .028 * bend)
          + tip * .008 * Math.sin(phase * 2 - lane),
        weight * (.055 * Math.sin(phase * 1.65 - v * 5.4) + .06 * bend)
      ];
    }

    function drawMesh(key, pose) {
      const texture = textures.get(key);
      if (pose.alpha < .008 || !texture) return;
      const { image, w, h } = texture;
      const spiral = key === "noodles";
      const rows = spiral ? 44 : 48;
      context.save();
      context.translate(pose.x * width, pose.y * height);
      context.rotate(pose.rotation * Math.PI / 180);
      context.scale(pose.scale, pose.scale);
      context.translate(-w / 2, -h / 2);
      context.globalAlpha = pose.alpha;

      // Map each source strip onto its two displaced edge centres. The slight
      // overlap covers subpixel seams between adjacent antialiased boundaries.
      function band(x0, x1, y0, y1, lane) {
        const a = edgeAt(y0, lane, spiral), b = edgeAt(y1, lane, spiral);
        const pivot = spiral ? .5 : .29;
        const xTop = w * (x0 + a[0] + (x0 - pivot) * a[2]);
        const xBottom = w * (x0 + b[0] + (x0 - pivot) * b[2]);
        const rowHeight = (y1 - y0) * h;
        const stretch = 1 + (b[1] - a[1]) / (y1 - y0);
        const overlap = Math.min(.7 / (resolution * pose.scale), rowHeight * .17);
        context.save();
        context.transform(1 + (a[2] + b[2]) * .5, 0, (xBottom - xTop) / rowHeight,
          stretch, xTop, (y0 + a[1]) * h);
        context.drawImage(image, x0 * image.width, y0 * image.height,
          (x1 - x0) * image.width, (y1 - y0) * image.height,
          0, 0, (x1 - x0) * w, rowHeight + overlap);
        context.restore();
      }

      let row = 0;
      if (!spiral) {
        row = 20;
        const hinge = row / rows;
        context.drawImage(image, 0, 0, image.width, hinge * image.height, 0, 0, w, h * hinge);
      }
      for (; row < rows; row++) {
        const v = row / rows, end = (row + 1) / rows;
        if (!spiral && v >= .75) {
          band(0, .153, v, end, -1);
          band(.153, .388, v, end, 0);
          band(.388, 1, v, end, 1);
        } else {
          band(0, 1, v, end, 0);
        }
      }
      context.restore();
    }

    function drawSteam(pose) {
      if (pose.alpha < .55 || !plateWidth) return;
      const w = plateWidth * pose.scale;
      const h = plateHeight * pose.scale;
      const baseY = pose.y * height - h * .29;
      for (let i = 0; i < 3; i++) {
        const age = (phase * .20 + i / 3) % 1;
        const x = pose.x * width + (i - 1) * w * .135;
        const lift = h * (.18 + .54 * age);
        const topY = baseY - lift;
        const reach = Math.sin(phase * .72 + i * 2.1) * w * .025;
        const alpha = (pose.alpha - .55) * .5 * Math.sin(age * Math.PI);
        const mist = context.createLinearGradient(0, topY, 0, baseY);
        mist.addColorStop(0, "transparent");
        mist.addColorStop(.47, "rgba(151,123,99," + alpha + ")");
        mist.addColorStop(1, "transparent");
        context.fillStyle = mist;
        context.beginPath();
        context.moveTo(x, baseY);
        context.bezierCurveTo(x - reach, baseY - lift * .28, x + reach * 2, topY + lift * .3, x + reach, topY);
        context.bezierCurveTo(x + reach * 2 + w * .014, topY + lift * .28, x - reach + w * .009, baseY - lift * .25, x, baseY);
        context.fill();
      }
    }

    function paint() {
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.setTransform(resolution, 0, 0, resolution, 0, 0);
      drawMesh("bite", paintedPoses.bite);
      drawMesh("noodles", paintedPoses.noodles);
      drawSteam(paintedPoses.plate);
    }

    function tick(now) {
      animation = 0;
      // 30 rendered frames per second suffice for the inertia of food and steam.
      if (!previousTime || now - previousTime >= 30) {
        const dt = previousTime ? Math.min((now - previousTime) / 1000, .05) : 1 / 30;
        previousTime = now;
        const speed = Math.max(-3, Math.min(3, (last - previousScroll) / dt));
        previousScroll = last;
        const acceleration = (speed - filteredSpeed) * (1 - Math.exp(-16 * dt));
        filteredSpeed += acceleration;
        // A damped spring carries signed acceleration down the hanging tails,
        // including when a guest reverses scroll direction before they settle.
        bendSpeed += acceleration * 2.2 + (-100 * bend - 10 * bendSpeed) * dt;
        bend += bendSpeed * dt;
        phase += dt;
        paint();
      }
      animation = requestAnimationFrame(tick);
    }

    function refresh() {
      if (animation) cancelAnimationFrame(animation);
      animation = 0;
      previousTime = 0;
      previousScroll = last;
      filteredSpeed = 0;
      const available = ready && !reduced.matches;
      pause.hidden = !available;
      const showingCanvas = available && visible && !document.hidden && !filmDialog?.open;
      art.classList.toggle("has-live-mesh", showingCanvas);
      if (showingCanvas) {
        paint();
        if (!paused) animation = requestAnimationFrame(tick);
      }
    }

    pause.addEventListener("click", () => {
      paused = !paused;
      pause.setAttribute("aria-pressed", String(paused));
      pause.title = pause.ariaLabel = paused ? "Возобновить анимацию блюда" : "Пауза анимации блюда";
      refresh();
    });
    reduced.addEventListener("change", refresh);
    document.addEventListener("visibilitychange", refresh);
    const observer = new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      refresh();
    });
    observer.observe(frame);
    const resizer = new ResizeObserver(resize);
    resizer.observe(frame);
    renderPausedMesh = () => {
      if (paused && ready && visible && !document.hidden && !reduced.matches) paint();
    };
    refreshKitchenMotion = refresh;
    if (!plate.complete) plate.addEventListener("load", resize, {once:true});
    Promise.all(sources.map(img => img.decode())).then(() => {
      ready = true;
      resize();
    }).catch(() => { /* The original photographic scene stays available. */ });
  }

  section.dataset.interactive = "";
  measure();
  startKitchenMotion();
  if (filmDialog) {
    const video = filmDialog.querySelector("video");
    for (const button of section.querySelectorAll(".ballet-film-trigger")) {
      button.addEventListener("click", () => {
        filmDialog.showModal();
        refreshKitchenMotion?.();
        if (video.readyState >= 1) video.currentTime = 0;
        // If automatic playback is disabled, the native play button is still available.
        video.play().catch(() => {});
      });
    }
    filmDialog.querySelector(".ballet-film-close").addEventListener("click", () => filmDialog.close());
    filmDialog.addEventListener("close", () => {
      video.pause();
      refreshKitchenMotion?.();
    });
    window.addEventListener("pagehide", () => video.pause());
  }
  window.addEventListener("scroll", () => {
    if (!pending) pending = requestAnimationFrame(render);
  }, {passive:true});
  const sizeObserver = new ResizeObserver(measure);
  sizeObserver.observe(frame);
  sizeObserver.observe(section);
  window.addEventListener("pageshow",measure);
  reduced.addEventListener("change",measure);
  portrait.addEventListener("change",measure);
})();
