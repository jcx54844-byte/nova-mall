"use strict";

const $one = (selector) => document.querySelector(selector);
const params = new URLSearchParams(location.search);
const categories = { audio: "耳机", keyboard: "键盘", mouse: "鼠标", speaker: "音箱" };
const money = (cents) => "¥" + (cents / 100).toFixed(2);
const keys = { cart: "nova.cart", account: "nova.account", accounts: "nova.accounts" };
const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (character) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);

async function readData(name) {
  const response = await fetch("json/" + name + ".json");
  if (!response.ok) throw new Error("数据读取失败");
  return response.json();
}

function readStore(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeStore(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function showError(target, error) {
  console.error(error);
  target.innerHTML = '<p class="empty">数据暂时无法加载，请通过 HTTP 访问本网站后刷新。</p>';
}

function notify(message, kind = "success") {
  toastr.options = { closeButton: true, timeOut: 3200, escapeHtml: true, positionClass: "toast-top-right" };
  toastr[kind](message);
}

// 金额使用整数分。购物车只记录商品编号与数量，价格与库存以商品表为准。
function getCart() {
  return readStore(keys.cart, null);
}

function saveCart(cart) {
  writeStore(keys.cart, cart);
  updateCount();
}

function updateCount() {
  const count = (getCart() || []).reduce((sum, row) => sum + row.qty, 0);
  $one("#cart-count").textContent = count;
}

function cartRows(products, cart) {
  return cart.flatMap(({ id, qty }) => {
    const product = products.find((item) => item.id === id);
    return product ? [{ ...product, qty }] : [];
  });
}

function cartTotal(rows) {
  return rows.reduce((sum, row) => sum + row.price * row.qty, 0);
}

function validQuantity(quantity, inCart, stock) {
  return Number.isInteger(quantity) && quantity >= 1 && quantity + inCart <= stock;
}

// 先检验全部数量，再保存一次，防止套装只加入一部分。
function addProductsToCart(items) {
  const cart = getCart() || [];
  for (const { product, quantity } of items) {
    const inCart = cart.find((row) => row.id === product.id)?.qty || 0;
    if (!validQuantity(quantity, inCart, product.stock)) {
      return { product, available: Math.max(0, product.stock - inCart) };
    }
    const item = cart.find((row) => row.id === product.id);
    if (item) item.qty += quantity;
    else cart.push({ id: product.id, qty: quantity });
  }
  saveCart(cart);
  return null;
}

function productCard(product) {
  return `<article class="product-card">
  <a class="product-media" href="detail.html?id=${product.id}"><img src="${product.image}" alt="${escapeHTML(product.name)}" width="480" height="360" loading="lazy"></a>
  <div class="product-info"><p class="eyebrow">${categories[product.category]}</p><h3><a href="detail.html?id=${product.id}">${escapeHTML(product.name)}</a></h3><div class="card-bottom"><strong>${money(product.price)}</strong>${$one("#compare-tray") ?
    `<button type="button" class="compare-pick" data-compare="${product.id}" aria-pressed="false">对比</button>` : ""}</div></div></article>`;
}

function renderCatalog(products, emptyMessage = "当前没有商品。") {
  const perPage = 8;
  const pageCount = Math.ceil(products.length / perPage);
  function showPage(page) {
    $one("#products").innerHTML = products.slice((page - 1) * perPage, page * perPage).map(productCard).join("")
      || `<p class="empty">${emptyMessage}</p>`;
    const nav = $one("#pages");
    nav.replaceChildren();
    document.dispatchEvent(new Event("nova:catalog-rendered"));
    if (pageCount < 2) return;
    for (let number = 1; number <= pageCount; number++) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = number;
      button.setAttribute("aria-label", "第 " + number + " 页");
      if (number === page) button.setAttribute("aria-current", "page");
      button.addEventListener("click", () => {
        showPage(number);
        $one("#pages").children[number - 1].focus();
      });
      nav.append(button);
    }
  }
  showPage(1);
}

function showAccount() {
  const account = readStore(keys.account, null);
  if (!account) return;
  const link = $one("#account");
  link.textContent = account.name + " · 退出";
  link.href = "index.html";
  link.addEventListener("click", () => localStorage.removeItem(keys.account));
}

const productsReady = readData("products");
productsReady.catch(() => {});
updateCount();
showAccount();
readData("course").then((course) => {
  $one("#course").textContent = [course.className, course.studentId, course.name].join(" / ");
}).catch(console.error);
