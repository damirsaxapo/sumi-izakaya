"use strict";

const $ = (selector) => document.querySelector(selector);
const categories = { sushi: "Суши и роллы", grill: "Робата", cafe: "Кафе" };
const dishes = [
  { id: "salmon", category: "sushi", chef: true, name: "Ролл с лососем", price: 790, size: "8 шт. · 220 г", short: "Лосось, авокадо, рис", description: "Тонкие ломтики лосося оборачиваем вокруг риса с авокадо и нори. Подаём с имбирём, васаби и соевым соусом.", allergens: "Рыба, соя, пшеница." },
  { id: "tuna", category: "sushi", name: "Нигири с тунцом", price: 520, size: "2 шт. · 80 г", short: "Тунец, кунжут, тёплый рис", description: "Тунец быстро обжигаем, чтобы серединка осталась розовой. Кладём на тёплый рис и посыпаем жареным кунжутом.", allergens: "Рыба, кунжут, соя, пшеница." },
  { id: "miso", category: "grill", chef: true, name: "Баклажан мисо", price: 620, size: "190 г", short: "Светлое мисо, мирин, кунжут", description: "Запекаем баклажан над углями до мягкости. В конце наносим глазурь из светлого мисо и мирина, даём ей карамелизоваться и добавляем кунжут.", allergens: "Соя, кунжут." },
  { id: "yakitori", category: "grill", name: "Якитори с пореем", price: 650, size: "2 шпажки · 160 г", short: "Куриное бедро, порей, соус тарэ", description: "Куриное бедро чередуем с пореем и готовим на робате. Несколько раз покрываем соусом тарэ, чтобы появилась тонкая блестящая корочка.", allergens: "Соя, пшеница." },
  { id: "matcha", category: "cafe", chef: true, name: "Ледяная матча", price: 390, size: "300 мл", short: "Матча, холодное молоко, лёд", description: "Взбиваем матчу бамбуковым венчиком и вливаем в холодное молоко поверх льда. Два слоя смешиваются прямо в стакане.", allergens: "Молоко." },
  { id: "coffee", category: "cafe", name: "Флэт уайт", price: 310, size: "180 мл", short: "Двойной эспрессо, микропена", description: "Двойная порция эспрессо и тонкий слой взбитого молока. Подаём в прогретой керамической чашке.", allergens: "Молоко." }
];

function renderMenu(filter) {
  const cards = $("#cards");
  cards.replaceChildren();
  const items = dishes.filter(dish => filter === "chef" ? dish.chef : dish.category === filter);
  for (const dish of items) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "card";
    card.dataset.dish = dish.id;
    card.setAttribute("aria-label", dish.name + ", " + dish.price + " рублей. Открыть состав");
    card.innerHTML = `<span class="card-photo"><img loading="lazy" src="assets/${dish.id}.webp" width="510" height="510" alt=""><span class="card-plus" aria-hidden="true">+</span></span>
      <span class="card-line"><strong>${dish.name}</strong><span class="price">${dish.price} ₽</span></span><span class="card-desc">${dish.short}</span>`;
    cards.append(card);
  }
  document.querySelectorAll("[data-filter]").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.filter === filter)));
}

$(".filters").addEventListener("click", event => {
  const filter = event.target.closest("[data-filter]");
  if (filter) renderMenu(filter.dataset.filter);
});
$("#cards").addEventListener("click", event => {
  const button = event.target.closest("[data-dish]");
  if (!button) return;
  const dish = dishes.find(item => item.id === button.dataset.dish);
  $("#dish-img").src = "assets/" + dish.id + ".webp";
  $("#dish-img").alt = dish.name;
  $("#dish-cat").textContent = categories[dish.category];
  $("#dish-name").textContent = dish.name;
  $("#dish-desc").textContent = dish.description;
  $("#dish-allergens").textContent = "Аллергены: " + dish.allergens;
  $("#dish-size").textContent = dish.size;
  $("#dish-price").textContent = dish.price + " ₽";
  $("#dish").showModal();
});
renderMenu("chef");

const slides = [
  ["hero", "Нигири абури", "Опалённый лосось на тёплом рисе"],
  ["yakitori", "Якитори с робаты", "Куриные якитори с пореем и глазурью тарэ"],
  ["matcha", "Матча у окна", "Холодный матча-латте в прозрачном стакане"]
];
let slide = 0;
function changeSlide(step) {
  slide = (slide + step + slides.length) % slides.length;
  const [file, name, alt] = slides[slide];
  const photo = $("#slide-img");
  photo.src = "assets/" + file + ".webp";
  photo.alt = alt;
  photo.classList.remove("enter");
  requestAnimationFrame(() => requestAnimationFrame(() => photo.classList.add("enter")));
  $("#slide-count").textContent = "0" + (slide + 1) + " / 03";
  $("#slide-title").textContent = name;
}
$(".prev").addEventListener("click", () => changeSlide(-1));
$(".next").addEventListener("click", () => changeSlide(1));

const railText = ["СУШИ", "寿司", "РОБАТА", "炉端", "КОФЕ", "珈琲", "МАТЧА", "抹茶"];
const group = document.createElement("div");
group.className = "rail-group";
for (const word of [...railText, ...railText, ...railText]) {
  const item = document.createElement("span");
  item.className = "rail-item";
  const label = document.createElement("span");
  label.textContent = word;
  if (!/[А-Я]/.test(word)) label.lang = "ja";
  item.append(label);
  group.append(item);
}
$("#rail").append(group, group.cloneNode(true));

const navigation = $("#navigation");
const toggle = $(".nav-toggle");
function setNavigation(open) {
  navigation.classList.toggle("open", open);
  toggle.setAttribute("aria-expanded", String(open));
  toggle.setAttribute("aria-label", open ? "Закрыть навигацию" : "Открыть навигацию");
}
toggle.addEventListener("click", () => setNavigation(!navigation.classList.contains("open")));
navigation.addEventListener("click", () => setNavigation(false));
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && navigation.classList.contains("open")) {
    setNavigation(false);
    toggle.focus();
  }
});
document.addEventListener("click", event => {
  if (!event.target.closest(".header")) setNavigation(false);
});

document.querySelectorAll("dialog").forEach(dialog => {
  dialog.querySelector(".close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
});

const form = $("#book-form");
const fields = form.elements;
const dateFormat = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Moscow", year: "numeric", month: "2-digit", day: "2-digit" });
const timeFormat = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Moscow", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
function updateTimes() {
  const now = new Date();
  const today = dateFormat.format(now);
  const currentTime = timeFormat.format(now);
  fields.date.min = today;
  const selected = fields.time.value;
  fields.time.replaceChildren();
  for (let minutes = 600; minutes <= 1350; minutes += 30) {
    const hour = String(Math.floor(minutes / 60)).padStart(2, "0");
    const time = hour + (minutes % 60 === 0 ? ":00" : ":30");
    if (fields.date.value > today || (fields.date.value === today && time > currentTime)) fields.time.add(new Option(time, time));
  }
  if ([...fields.time.options].some(option => option.value === selected)) fields.time.value = selected;
  const available = fields.time.options.length > 0;
  form.querySelector("[type=submit]").disabled = !available;
  $("#availability").textContent = available ? "" : "На эту дату нет доступного времени. Выберите другой день.";
}
function showForm() {
  $("#booking-label").innerHTML = "Стол <em>для вас.</em>";
  form.hidden = false;
  $("#confirmation").hidden = true;
  updateTimes();
}
document.querySelectorAll("[data-book]").forEach(button => button.addEventListener("click", () => {
  setNavigation(false);
  form.reset();
  fields.date.value = dateFormat.format(new Date(Date.now() + 86400000));
  showForm();
  $("#booking").showModal();
}));
fields.date.addEventListener("input", updateTimes);
form.addEventListener("submit", event => {
  event.preventDefault();
  const requested = fields.time.value;
  updateTimes();
  if (!form.reportValidity() || !requested || requested !== fields.time.value) return;
  const displayDate = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", year: "numeric" }).format(new Date(fields.date.value + "T12:00:00"));
  const summary = $("#booking-summary");
  summary.replaceChildren();
  for (const [label, value] of [["Дата", displayDate], ["Время", requested + " МСК"], ["Гости", fields.guests.value], ["Место", fields.seat.value]]) {
    const term = document.createElement("dt");
    const detail = document.createElement("dd");
    term.textContent = label;
    detail.textContent = value;
    summary.append(term, detail);
  }
  form.hidden = true;
  $("#confirmation").hidden = false;
  $("#booking-label").textContent = "Пример брони";
  $("#restart").focus();
});
$("#restart").addEventListener("click", () => {
  showForm();
  fields.date.focus();
});
