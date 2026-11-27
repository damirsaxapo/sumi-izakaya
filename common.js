(() => {
  const nav = document.querySelector("#navigation");
  const toggle = document.querySelector(".nav-toggle");
  function setNav(open) {
    nav.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Закрыть навигацию" : "Открыть навигацию");
  }
  toggle.addEventListener("click", () => setNav(!nav.classList.contains("open")));
  document.addEventListener("click", event => {
    if (!event.target.closest(".header") || event.target.closest("#navigation a")) setNav(false);
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && nav.classList.contains("open")) {
      setNav(false);
      toggle.focus();
    }
  });
  window.addEventListener("pageshow", () => setNav(false));

  const consentKey = "sumi_consent";
  const periodKey = "sumi_period";
  const cookiePath = new URL(".", document.baseURI).pathname;
  function readCookie(name) {
    const entry = document.cookie.split("; ").find(item => item.startsWith(name + "="));
    return entry ? entry.slice(name.length + 1) : "";
  }
  function writeCookie(name, value, maxAge = 180 * 24 * 60 * 60) {
    const secure = location.protocol === "https:" ? "; Secure" : "";
    document.cookie = name + "=" + value + "; Max-Age=" + maxAge + "; Path=" + cookiePath + "; SameSite=Lax" + secure;
  }

  const banner = document.querySelector("#cookie-banner");
  const settings = document.querySelector("#cookie-settings");
  let openedBySettings = false;
  function consentChoice() {
    const saved = readCookie(consentKey);
    return ["essential", "preferences"].includes(saved) ? saved : "";
  }
  function refreshBanner() {
    banner.hidden = Boolean(consentChoice());
    openedBySettings = false;
  }
  refreshBanner();
  window.addEventListener("pageshow", refreshBanner);

  settings.addEventListener("click", () => {
    openedBySettings = true;
    const choice = consentChoice();
    const status = document.querySelector("#cookie-current");
    status.hidden = !choice;
    status.textContent = choice === "preferences" ? "Вы разрешили запоминать время визита." : "Включены только необходимые cookie.";
    banner.hidden = false;
    banner.querySelector('[data-consent="' + (choice || "essential") + '"]').focus();
  });

  banner.addEventListener("click", event => {
    const button = event.target.closest("[data-consent]");
    if (!button) return;
    writeCookie(consentKey, button.dataset.consent);
    if (button.dataset.consent === "essential") writeCookie(periodKey, "", 0);
    else {
      const active = document.querySelector('[data-period][aria-pressed="true"]');
      if (active) writeCookie(periodKey, active.dataset.period);
    }
    banner.hidden = true;
    if (openedBySettings) settings.focus({ preventScroll: true });
    openedBySettings = false;
  });

  const picker = document.querySelector(".period-picker");
  if (picker) {
    const periods = {
      morning: {
        hours: "10:00 — 12:00", title: "Утро у окна", photo: "window", alt: "Столик у окна в утреннем свете",
        desc: "В зале тихо, за стеклом просыпается город. Бариста взбивает матчу бамбуковым венчиком, а к первым чашкам кофе на кухне готовят десерт.",
        link: "Открыть меню кафе", category: "cafe"
      },
      lunch: {
        hours: "12:00 — 17:00", title: "Обед за суши-стойкой", photo: "tuna", alt: "Нигири с тунцом и жареным кунжутом",
        desc: "За стойкой режут тунца и лепят нигири, пока рис ещё тёплый. На двоих удобно взять несколько порций суши и тарелку роллов с лососем.",
        link: "Открыть суши и роллы", category: "sushi"
      },
      evening: {
        hours: "17:00 — 23:00", title: "Вечер у огня", photo: "story-grill", alt: "Шпажки на раскалённых углях робаты",
        desc: "Вечером садитесь ближе к робате или за большой стол. Закажите якитори с пореем и баклажан с мисо, чтобы пробовать вместе, пока глазурь ещё горячая.",
        link: "Открыть меню робаты", category: "grill"
      }
    };
    function showPeriod(key) {
      const period = periods[key];
      const image = document.querySelector("#day-image");
      image.src = "assets/" + period.photo + ".webp";
      image.alt = period.alt;
      document.querySelector("#day-hours").textContent = period.hours;
      document.querySelector("#day-title").textContent = period.title;
      document.querySelector("#day-description").textContent = period.desc;
      const link = document.querySelector("#day-menu");
      link.textContent = period.link;
      link.href = "menu.html?category=" + period.category + "#menu-list";
      for (const button of picker.querySelectorAll("[data-period]")) {
        button.setAttribute("aria-pressed", String(key === button.dataset.period));
      }
    }
    function restorePeriod() {
      const saved = consentChoice() === "preferences" ? readCookie(periodKey) : "";
      if (Object.hasOwn(periods, saved)) showPeriod(saved);
    }
    restorePeriod();
    window.addEventListener("pageshow", restorePeriod);
    picker.addEventListener("click", event => {
      const button = event.target.closest("[data-period]");
      if (!button) return;
      showPeriod(button.dataset.period);
      if (consentChoice() === "preferences") writeCookie(periodKey, button.dataset.period);
    });
  }
})();
