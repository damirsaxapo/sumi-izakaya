(() => {
  const slides = [
    { photo: "cover-fire", name: "Нигири абури", alt: "Опалённый лосось на чёрной керамике" },
    { photo: "story-grill", name: "Вечерняя робата", alt: "Шпажки якитори над углями" },
    { photo: "room", name: "За суши-стойкой", alt: "Стойка идзакаи в свете бумажных фонарей" }
  ];
  const image = document.querySelector("#cover-image");
  const label = document.querySelector("#cover-label");
  let index = 0;
  function step(direction) {
    index = (index + slides.length + direction) % slides.length;
    const slide = slides[index];
    image.src = "assets/" + slide.photo + ".webp";
    image.alt = slide.alt;
    label.textContent = slide.name;
  }
  document.querySelector(".cover .prev").addEventListener("click", () => step(-1));
  document.querySelector(".cover .next").addEventListener("click", () => step(1));
})();
