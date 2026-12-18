"use strict";

const scenePlans = {
  study: { name: "专注学习", description: "耳机、键盘与鼠标，适合自习和网课。", image: "study.webp",
    groups: [[1, 9, 5], [2, 6, 10], [3, 7, 11]], positions: [[21, 46], [54, 69], [87, 67]] },
  office: { name: "桌面办公", description: "键盘、鼠标与音箱，搭配清爽书桌。", image: "office.webp",
    groups: [[6, 2, 10], [7, 3, 11], [8, 4, 12]], positions: [[32, 67], [65, 69], [86, 54]] },
  media: { name: "影音休闲", description: "随时切换私密听音和桌面外放。", image: "media.webp",
    groups: [[9, 1, 5], [12, 8, 4]], positions: [[28, 48], [72, 57]] }
};
const preferenceTags = ["无线", "降噪", "便携", "白色", "蓝色"];
const specLabels = {
  audio: ["佩戴方式", "连接方式", "使用场景"],
  keyboard: ["键盘布局", "连接方式", "使用场景"],
  mouse: ["外形", "连接方式", "使用场景"],
  speaker: ["外形", "连接方式", "使用场景"]
};

function bundleTotal(products) {
  return cartTotal(products.map((product) => ({ ...product, qty: 1 })));
}

// 先按场景顺序生成候选。购物车已有数量计入可购买库存。
function recommendDesk(products, { scene, budget, preferences = [] }) {
  const cart = getCart() || [];
  const options = scenePlans[scene].groups.map((ids) => ids.map((id) => products.find((product) => product.id === id))
    .filter((product) => product && validQuantity(1, cart.find((row) => row.id === product.id)?.qty || 0, product.stock)));
  const candidates = options.reduce((sets, group) => sets.flatMap((set) => group.map((product) => [...set, product])), [[]]);
  const matchesPreference = (product, item) => (!item.category || item.category === product.category) && product.features.includes(item.tag);
  const matching = candidates.filter((set) => preferences.every((item) => set.some((product) => matchesPreference(product, item))));
  const selected = matching.find((set) => bundleTotal(set) <= budget);
  return { selected, minimum: matching.length ? Math.min(...matching.map(bundleTotal)) : null, hasStock: candidates.length > 0 };
}

function bundleCard(products, budget) {
  const total = bundleTotal(products);
  return `<div class="bundle-items">${products.map((product) => `<a class="bundle-item" href="detail.html?id=${product.id}">
    <img src="${product.image}" alt="" width="60" height="60"><span>${escapeHTML(product.name)}<small>${money(product.price)}</small></span></a>`).join("")}</div>
    <div class="bundle-actions"><strong>${money(total)}</strong>${budget == null ? "" : `<span>剩余 ${money(budget - total)}</span>`}<button type="button" class="button" data-bundle="${products.map((product) => product.id).join(",")}">整套加入购物车</button></div>`;
}

function recommendationMarkup(products, request) {
  const result = recommendDesk(products, request);
  if (!result.hasStock) return '<p class="tool-notice">这个场景暂时凑不齐有库存的商品。可以换个场景。</p>';
  if (result.minimum === null) return '<p class="tool-notice">当前场景没有符合这些偏好的组合。可以换个场景或调整偏好。</p>';
  if (!result.selected) return `<p class="tool-notice">预算不足，符合条件的最低搭配为 <strong>${money(result.minimum)}</strong>。</p>`;
  const preferences = request.preferences || [];
  const reason = preferences.length ? `满足${preferences.map(({ category, tag }) => escapeHTML((categories[category] || "") + tag)).join("、")}的偏好。` : "";
  return `<p class="bundle-reason"><strong>${scenePlans[request.scene].name}</strong> · ${scenePlans[request.scene].description}${reason}</p>${bundleCard(result.selected, request.budget)}`;
}

function mountDeskScenes(products) {
  const target = $one("#desk-scenes");
  if (!target) return;
  function showScene(key) {
    const scene = scenePlans[key];
    const picks = scene.groups.map((ids) => products.find((product) => product.id === ids[0]));
    target.innerHTML = `<div class="scene-tabs" aria-label="桌搭场景">${Object.entries(scenePlans).map(([id, plan]) =>
      `<button type="button" data-scene="${id}" aria-pressed="${id === key}">${plan.name}</button>`).join("")}</div>
      <div class="scene-content"><figure class="scene-image"><img src="assets/${scene.image}" alt="${scene.name}桌面布置" loading="lazy" width="700" height="420">
      ${picks.map((item, index) => `<button type="button" class="hotspot" style="--x:${scene.positions[index][0]}%;--y:${scene.positions[index][1]}%" data-hotspot="${item.id}"
        aria-label="查看 ${escapeHTML(item.name)}" aria-pressed="false">${index + 1}</button>`).join("")}</figure>
      <div class="scene-summary"><h3>${scene.name}</h3><p class="muted">${scene.description}</p><div id="scene-focus" aria-live="polite"></div>
      ${bundleCard(picks)}</div></div>`;
  }
  target.addEventListener("click", (event) => {
    const scene = event.target.closest("[data-scene]");
    if (scene) {
      showScene(scene.dataset.scene);
      target.querySelector(`[data-scene="${scene.dataset.scene}"]`).focus();
      return;
    }
    const pin = event.target.closest("[data-hotspot]");
    if (!pin) return;
    const product = products.find((item) => item.id === Number(pin.dataset.hotspot));
    for (const button of target.querySelectorAll("[data-hotspot]")) button.setAttribute("aria-pressed", String(button === pin));
    $one("#scene-focus").innerHTML = `<p><a href="detail.html?id=${product.id}">${escapeHTML(product.name)}</a> · ${money(product.price)}</p>`;
  });
  showScene("study");
  $one("#budget-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    $one("#budget-result").innerHTML = recommendationMarkup(products, {
      scene: values.get("scene"), budget: Math.round(Number(values.get("budget")) * 100)
    });
  });
}

function mountCompare(products) {
  const target = $one("#compare-tray");
  if (!target) return;
  let ids;
  try { ids = JSON.parse(sessionStorage.getItem("nova.compare")) || []; } catch { ids = []; }
  let compared = products.filter((product) => ids.includes(product.id)).slice(0, 3);
  const dialog = document.createElement("dialog");
  dialog.className = "compare-dialog";
  dialog.setAttribute("aria-labelledby", "compare-title");
  document.body.append(dialog);
  function sync() {
    for (const button of document.querySelectorAll("[data-compare]")) {
      button.setAttribute("aria-pressed", String(compared.some((product) => product.id === Number(button.dataset.compare))));
    }
    target.innerHTML = compared.length ? `<div class="compare-bar"><strong>商品对比 ${compared.length}/3</strong>
      <span>${compared.map((product) => escapeHTML(product.name)).join(" / ")}</span>
      <button type="button" class="compare-pick" data-compare-clear>清空</button><button type="button" class="button" data-compare-open ${compared.length < 2 ? "disabled" : ""}>查看对比</button></div>` : "";
  }
  function save() {
    sessionStorage.setItem("nova.compare", JSON.stringify(compared.map((product) => product.id)));
    sync();
  }
  document.addEventListener("nova:catalog-rendered", sync);
  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-compare]");
    if (button) {
      const product = products.find((item) => item.id === Number(button.dataset.compare));
      if (compared.includes(product)) compared = compared.filter((item) => item !== product);
      else if (compared.length && compared[0].category !== product.category) return notify("请选择同类商品。", "warning");
      else if (compared.length >= 3) return notify("每次最多对比三款商品。", "warning");
      else compared.push(product);
      save();
    }
    if (event.target.closest("[data-compare-clear]")) {
      compared = [];
      save();
    }
    if (!event.target.closest("[data-compare-open]") || compared.length < 2) return;
    const rows = [["价格", (p) => money(p.price)], ["库存", (p) => p.stock + " 件"],
      ...specLabels[compared[0].category].map((label, index) => [label, (p) => p.spec[index]])];
    dialog.innerHTML = `<div class="compare-heading"><h2 id="compare-title">${categories[compared[0].category]}对比</h2><form method="dialog"><button type="submit" class="compare-pick">关闭</button></form></div>
      <div class="compare-scroll"><table><thead><tr><th scope="col">项目</th>${compared.map((p) =>
        `<th scope="col"><img src="${p.image}" width="88" height="88" alt=""><a href="detail.html?id=${p.id}">${escapeHTML(p.name)}</a></th>`).join("")}</tr></thead>
      <tbody>${rows.map(([label, value]) => `<tr><th scope="row">${label}</th>${compared.map((p) => `<td>${escapeHTML(value(p))}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
    dialog.showModal();
  });
  sync();
}

productsReady.then((products) => {
  mountDeskScenes(products);
  mountCompare(products);
  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-bundle]");
    if (!button) return;
    const items = button.dataset.bundle.split(",").map((id) => ({
      product: products.find((product) => product.id === Number(id)), quantity: 1
    }));
    const conflict = addProductsToCart(items);
    if (conflict) notify(conflict.product.name + " 库存不足，套装未加购。", "warning");
    else notify("整套商品已加入购物车。");
  });
}).catch(console.error);
