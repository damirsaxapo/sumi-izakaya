(() => {
  const section = document.querySelector(".ballet");
  const frame = section.querySelector(".ballet-frame");
  const rail = [...section.querySelectorAll(".ballet-rail a")];
  const copies = [...section.querySelectorAll("[data-copy]")];
  const labels = section.querySelectorAll(".ballet-label");
  const sprites = [...section.querySelectorAll("[data-object]")];
  const foot = section.querySelector(".ballet-chapter");
  const next = section.querySelector(".ballet-next");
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
      img.style.opacity = alpha;
      img.style.transform = "translate3d("+x*width+"px,"+y*height+"px,0) translate(-50%,-50%) rotate("+rotation+"deg) scale("+scale+")";
    }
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
  section.dataset.interactive = "";
  measure();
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
