(() => {
  const form = document.getElementById("book-form");
  const fields = form.elements;
  const confirmation = document.getElementById("confirmation");
  const submit = form.querySelector('[type="submit"]');
  const status = document.getElementById("availability");
  const heading = document.getElementById("booking-title");
  const summary = document.getElementById("booking-summary");
  const seatImage = document.getElementById("seat-image");

  const seats = new Map([
    ["counter", {
      name: "У стойки", image: "room", alt: "Ряд высоких стульев у деревянной суши-стойки",
      description: "Высокие стулья у открытой кухни. Отсюда видно, как повар формует рис и обжигает лосося."
    }],
    ["window", {
      name: "У окна", image: "window", alt: "Небольшой деревянный стол у большого окна в дневном свете",
      description: "Мягкий дневной свет, вид на улицу и небольшой стол, за которым хочется задержаться на вторую чашку кофе."
    }],
    ["hall", {
      name: "В зале", image: "hall", alt: "Большой накрытый стол в зале под бумажными фонарями",
      description: "Широкий общий стол под бумажными фонарями. Удобно рассесться компанией и поставить блюда в центр."
    }]
  ]);

  const moscowDay = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Moscow", year: "numeric", month: "2-digit", day: "2-digit"
  });
  const moscowTime = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Moscow", hour: "2-digit", minute: "2-digit", hourCycle: "h23"
  });
  const dateLabel = new Intl.DateTimeFormat("ru-RU", {
    timeZone: "Europe/Moscow", day: "numeric", month: "long", year: "numeric"
  });

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const photo = seatImage.closest("figure");
  let imageChange = 0;

  function showSeat(animate = false) {
    const seat = Array.from(seats.values()).find(item => item.name === fields.seat.value);
    const version = ++imageChange;
    photo.querySelector(".visit-photo-previous")?.remove();
    let previous;
    if (animate && !reducedMotion.matches && seatImage.complete && seatImage.naturalWidth) {
      previous = seatImage.cloneNode();
      previous.removeAttribute("id");
      previous.alt = "";
      previous.className = "visit-photo-previous";
      seatImage.after(previous);
    }
    seatImage.src = "assets/" + seat.image + ".webp";
    seatImage.alt = seat.alt;
    document.getElementById("seat-description").textContent = seat.description;
    if (!previous) return;
    seatImage.decode().then(() => {
      if (version !== imageChange) return;
      const timing = {duration: 430, easing: "cubic-bezier(.22,.72,.18,1)"};
      seatImage.animate([{transform: "scale(1.04)"}, {transform: "scale(1)"}], timing);
      const fade = previous.animate([{opacity: 1}, {opacity: 0}], timing);
      fade.finished.finally(() => previous.remove());
    }).catch(() => previous.remove());
  }

  function updateTimes() {
    const now = new Date();
    const today = moscowDay.format(now);
    const currentTime = moscowTime.format(now);
    const date = fields.date.value;
    const previous = fields.time.value;
    fields.date.min = today;
    fields.time.replaceChildren();

    for (let minutes = 600; minutes <= 1350; minutes += 30) {
      const time = String(Math.floor(minutes / 60)).padStart(2, "0") + (minutes % 60 === 0 ? ":00" : ":30");
      if (date > today || (date === today && time > currentTime)) {
        fields.time.add(new Option(time, time));
      }
    }
    if (Array.from(fields.time.options).some(option => option.value === previous)) {
      fields.time.value = previous;
    }

    const available = fields.time.options.length > 0;
    fields.time.disabled = !available;
    submit.disabled = !available;
    status.textContent = "";
    if (!available) {
      fields.time.add(new Option("Выберите дату", ""));
      status.textContent = date === today
        ? "Сегодня все интервалы уже прошли. Выберите другой день."
        : "Выберите сегодняшнюю или будущую дату.";
    }
  }

  const initialSeat = seats.get(new URLSearchParams(location.search).get("seat"));
  if (initialSeat) fields.seat.value = initialSeat.name;
  const tomorrow = new Date(Date.now() + 86400000);
  fields.date.value = moscowDay.format(tomorrow);
  showSeat();
  updateTimes();

  fields.seat.addEventListener("change", () => showSeat(true));
  fields.date.addEventListener("input", updateTimes);

  form.addEventListener("submit", event => {
    event.preventDefault();
    const requested = fields.time.value;
    updateTimes();
    if (!requested || submit.disabled || !form.reportValidity()) return;
    if (requested !== fields.time.value) {
      status.textContent = "Это время уже прошло. Выберите новый интервал.";
      fields.time.focus();
      return;
    }

    const selectedDate = new Date(fields.date.value + "T12:00:00+03:00");
    const entries = [
      ["Место", fields.seat.value],
      ["Дата", dateLabel.format(selectedDate)],
      ["Время", requested + " МСК"],
      ["Гости", fields.guests.value]
    ];
    summary.replaceChildren();
    for (const [label, value] of entries) {
      const row = document.createElement("div");
      const term = document.createElement("dt");
      const detail = document.createElement("dd");
      term.textContent = label;
      detail.textContent = value;
      row.append(term, detail);
      summary.append(row);
    }
    fields.seat.disabled = true;
    document.getElementById("booking").setAttribute("aria-labelledby", "visit-result-title");
    form.hidden = true;
    heading.hidden = true;
    confirmation.hidden = false;
    document.getElementById("visit-result-title").focus();
  });

  document.getElementById("restart").addEventListener("click", () => {
    fields.seat.disabled = false;
    document.getElementById("booking").setAttribute("aria-labelledby", "booking-title");
    confirmation.hidden = true;
    form.hidden = false;
    heading.hidden = false;
    updateTimes();
    fields.date.focus();
  });
})();
