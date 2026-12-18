"use strict";
const category = params.get("category");
document.querySelectorAll(".filters a").forEach((link) => {
  if (new URL(link.href).searchParams.get("category") === category) link.setAttribute("aria-current", "page");
});
productsReady.then((products) => {
  if (Object.hasOwn(categories, category)) $one("h1").textContent = categories[category];
  renderCatalog(category ? products.filter((product) => product.category === category) : products);
}).catch((error) => showError($one("#products"), error));
