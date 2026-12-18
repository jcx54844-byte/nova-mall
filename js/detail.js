"use strict";
productsReady.then((products) => {
  const current = products.find((product) => product.id === Number(params.get("id")));
  const target = $one("#detail");
  if (!current) {
    target.innerHTML = '<p class="empty">未找到商品。 <a href="list.html">返回商品列表</a></p>';
    return;
  }
  document.title = current.name + " | NOVA 数码商城";
  target.innerHTML = `<div class="detail-grid"><div class="detail-photo"><img src="${current.image}" alt="${escapeHTML(current.name)}" width="480" height="360"></div>
  <div class="detail-info"><p class="eyebrow">${categories[current.category]} / ${current.sku}</p><h1>${escapeHTML(current.name)}</h1>
  <p class="detail-price">${money(current.price)}</p><p class="muted">${escapeHTML(current.description)}</p>
  <p>库存 <strong>${current.stock}</strong> 件</p><form id="buy" novalidate>
  <label for="quantity">购买数量</label><input id="quantity" type="number" value="1" min="1" max="${current.stock}" required>
  <button class="button" type="submit" ${current.stock ? "" : "disabled"}>加入购物车</button></form><p id="buy-status" role="status"></p>
  <a href="cart.html">查看购物车 →</a></div></div>`;
  $one("#buy").addEventListener("submit", (event) => {
    event.preventDefault();
    const quantity = $one("#quantity").valueAsNumber;
    const cart = getCart() || [];
    const row = cart.find(({ id }) => id === current.id);
    const inCart = row?.qty || 0;
    if (!validQuantity(quantity, inCart, current.stock)) {
      $one("#buy-status").textContent = "请输入正整数，最多还可加入 " + (current.stock - inCart) + " 件。";
      $one("#quantity").focus();
      notify("请检查购买数量或库存。", "warning");
      return;
    }
    if (row) row.qty += quantity;
    else cart.push({ id: current.id, qty: quantity });
    // 保留首次打开购物车时预填演示商品的状态。
    saveCart(cart);
    $one("#buy-status").textContent = "已加入购物车。";
    notify("已加入购物车");
  });
}).catch((error) => showError($one("#detail"), error));
