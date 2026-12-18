"use strict";
const cartTarget = $one("#cart");
const seedKey = "nova.cartSeeded";

productsReady.then((products) => {
  let cart = getCart() || [];
  if (!readStore(seedKey, false)) {
    // 从未加购的商品中随机选三件。后续清空购物车也不会自动补货。
    const remaining = products.filter(({ id }) => !cart.some((row) => row.id === id));
    const initial = [];
    while (initial.length < 3 && remaining.length) {
      const [product] = remaining.splice(Math.floor(Math.random() * remaining.length), 1);
      initial.push({ id: product.id, qty: 1 });
    }
    cart = [...cart, ...initial];
    saveCart(cart);
    writeStore(seedKey, true);
  }

  function renderCart() {
    const rows = cartRows(products, cart);
    if (!rows.length) {
      cartTarget.innerHTML = '<div class="empty">购物车为空。 <a href="list.html">去选购</a></div>';
      return;
    }
    cartTarget.innerHTML = `<div class="checkout-grid"><div class="cart-list">${rows.map((row) => `
    <article class="cart-row" data-id="${row.id}">
    <a href="detail.html?id=${row.id}"><img src="${row.image}" alt="${escapeHTML(row.name)}" width="480" height="360"></a>
    <div><h2><a href="detail.html?id=${row.id}">${escapeHTML(row.name)}</a></h2><p>${money(row.price)} / 件</p><button type="button" data-remove="${row.id}">删除</button></div>
    <label>数量<input data-quantity="${row.id}" aria-label="${escapeHTML(row.name)} 数量" type="number" min="1" max="${row.stock}" value="${row.qty}"></label>
    <strong class="subtotal">${money(row.price * row.qty)}</strong></article>`).join("")}</div>
    <aside class="summary"><h2>购物车摘要</h2><p>商品数量 <strong id="summary-count">${rows.reduce((sum, row) => sum + row.qty, 0)} 件</strong></p>
    <p>合计 <strong id="summary-total">${money(cartTotal(rows))}</strong></p><a class="button" href="order.html">提交订单</a></aside></div>`;
  }
  renderCart();

  cartTarget.addEventListener("change", (event) => {
    const input = event.target.closest("[data-quantity]");
    if (!input) return;
    const item = cart.find(({ id }) => id === Number(input.dataset.quantity));
    const product = products.find(({ id }) => id === item.id);
    const quantity = input.valueAsNumber;
    if (!validQuantity(quantity, 0, product.stock)) {
      input.value = item.qty;
      notify("数量应为 1–" + product.stock + " 的整数。", "warning");
      return;
    }
    item.qty = quantity;
    saveCart(cart);
    input.closest(".cart-row").querySelector(".subtotal").textContent = money(product.price * quantity);
    $one("#summary-count").textContent = cart.reduce((sum, row) => sum + row.qty, 0) + " 件";
    $one("#summary-total").textContent = money(cartTotal(cartRows(products, cart)));
  });

  cartTarget.addEventListener("click", (event) => {
    const button = event.target.closest("[data-remove]");
    if (!button || button.disabled) return;
    button.disabled = true;
    const duration = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 180;
    $(button.closest(".cart-row")).fadeOut(duration, () => {
      cart = cart.filter(({ id }) => id !== Number(button.dataset.remove));
      saveCart(cart);
      renderCart();
      notify("商品已删除");
    });
  });
}).catch((error) => showError(cartTarget, error));
