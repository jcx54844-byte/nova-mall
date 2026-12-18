"use strict";
const addresses = [
  { person: "测试用户甲", phone: "13000000000", street: "示例市青藤路 1 号（演示地址）" },
  { person: "测试用户乙", phone: "13100000000", street: "示例市星河路 8 号（演示地址）" }
];
const orderTarget = $one("#order");
productsReady.then((products) => {
  const rows = cartRows(products, getCart() || []);
  if (!rows.length) {
    orderTarget.innerHTML = '<div class="empty">没有待结算商品。 <a href="cart.html">返回购物车</a></div>';
    return;
  }
  orderTarget.innerHTML = `<form id="order-form" class="checkout-grid"><div>
    <section class="order-section"><h2>收货信息</h2><fieldset><legend class="visually-hidden">选择演示收货地址</legend>
    ${addresses.map((address, i) => `<label class="address"><input name="address" type="radio" value="${i}" required ${i === 0 ? "checked" : ""}>
    <span><strong>${address.person}</strong> <span class="muted">${address.phone}</span><br>${address.street}</span></label>`).join("")}
    </fieldset></section><section class="order-section"><h2>订单明细</h2>
    ${rows.map((row) => `<div class="order-row"><span>${escapeHTML(row.name)} × ${row.qty}</span><strong>${money(row.qty * row.price)}</strong></div>`).join("")}
    </section></div><aside class="summary"><h2>订单摘要</h2><p>订单金额 <strong>${money(cartTotal(rows))}</strong></p>
    <button class="button" type="submit">确认模拟订单</button><a href="cart.html">返回购物车</a></aside></form>`;
  $one("#order-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const address = addresses[Number(new FormData(event.currentTarget).get("address"))];
    $one("#receipt-body").innerHTML = `<p>收货人 ${address.person}</p><p>收货电话 ${address.phone}</p><p>收货地址 ${address.street}</p><p>订单金额 <strong>${money(cartTotal(rows))}</strong></p>`;
    $one("#receipt").showModal();
  });
}).catch((error) => showError(orderTarget, error));
