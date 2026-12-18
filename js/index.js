"use strict";
productsReady.then(renderCatalog).catch((error) => showError($one("#products"), error));

const slides = [
  { id: 1, label: "NOVA AUDIO", title: "给专注，<br>留一点安静。", name: "Pulse 01 降噪耳机" },
  { id: 2, label: "NOVA TYPE", title: "从第一键，<br>找到手感。", name: "Type 75 机械键盘" },
  { id: 4, label: "NOVA BEAT", title: "把喜欢的声音，<br>带上路。", name: "Beat Mini 便携音箱" }
];
const controls = [...document.querySelectorAll("[data-slide]")];
let slideIndex = 0;
let paused = matchMedia("(prefers-reduced-motion: reduce)").matches;

function showSlide(index) {
  slideIndex = index;
  const slide = slides[index];
  $one("#hero-label").textContent = slide.label;
  $one("#hero-title").innerHTML = slide.title;
  $one("#hero-text").textContent = slide.name;
  $one("#hero-link").href = "detail.html?id=" + slide.id;
  $one("#hero-image").src = "assets/p0" + slide.id + ".webp";
  $one("#hero-image").alt = slide.name;
  controls.forEach((button, position) => button.setAttribute("aria-pressed", String(position === index)));
}

function updatePause() {
  $one("#hero-pause").textContent = paused ? "▶" : "Ⅱ";
  $one("#hero-pause").setAttribute("aria-label", paused ? "播放轮播" : "暂停轮播");
}
controls.forEach((button, index) => button.addEventListener("click", () => {
  paused = true;
  updatePause();
  showSlide(index);
}));
$one("#hero-pause").addEventListener("click", () => {
  paused = !paused;
  updatePause();
});
updatePause();
setInterval(() => {
  if (!paused && !document.hidden && !$(".hero").is(":hover") && !$(".hero").find(":focus").length) {
    showSlide((slideIndex + 1) % slides.length);
  }
}, 5500);
