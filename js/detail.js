"use strict";

const showcases = {
  1: { photos: [["study", "学习桌搭场景"], ["headphone-detail", "头梁与耳罩细节"]], film: "pulse" },
  2: { photos: [["study", "学习桌搭场景"], ["keyboard-detail", "机械键盘键帽特写"]], film: "type" },
  3: { photos: [["study", "学习桌搭场景"], ["mouse-detail", "无线鼠标外壳细节"]] },
  4: { photos: [["speaker-detail", "织物音箱细节"]] }
};

function mountReviews(product, samples) {
  const account = readStore(keys.account, null);
  const key = "nova.reviews." + product.id;
  const section = $one("#review-section");
  const render = () => {
    const local = readStore(key, []);
    const reviews = [...local, ...(samples[String(product.id)] || [])];
    const own = account && local.find((review) => review.username === account.username);
    const rating = reviews.length ? (reviews.reduce((sum, review) => sum + review.stars, 0) / reviews.length).toFixed(1) : "—";
    section.innerHTML = `<h2>商品评价</h2><p class="review-summary"><strong>${rating}</strong> / 5 · ${reviews.length} 条评价</p>
      <ul class="review-list">${reviews.map((review) => `<li><strong>${escapeHTML(review.name)}</strong>
      <small>${review.username ? "本机评价" : "示例评价"}</small><span class="review-stars" aria-label="${review.stars} 星">${"★".repeat(review.stars)}${"☆".repeat(5 - review.stars)}</span>
      <p>${escapeHTML(review.text)}</p></li>`).join("")}</ul>
      ${account ? `<form id="review-form"><label>评分 <select name="stars">${[5, 4, 3, 2, 1].map((stars) =>
      `<option value="${stars}" ${stars === (own?.stars || 5) ? "selected" : ""}>${stars} 星</option>`).join("")}</select></label>
      <label>评价内容 <textarea name="text" minlength="5" maxlength="200" rows="3" required placeholder="写下体验，5–200 字">${escapeHTML(own?.text || "")}</textarea></label>
      <button type="submit" class="button">${own ? "更新评价" : "发表评价"}</button></form>` : '<p><a href="login.html">登录后写评价</a></p>'}`;
  };
  render();
  section.addEventListener("submit", (event) => {
    if (event.target.id !== "review-form" || !account) return;
    event.preventDefault();
    const data = new FormData(event.target);
    const text = data.get("text").trim();
    const stars = Number(data.get("stars"));
    if (text.length < 5 || ![1, 2, 3, 4, 5].includes(stars)) return notify("请选择评分，评价至少 5 字。", "warning");
    const local = readStore(key, []).filter((review) => review.username !== account.username);
    writeStore(key, [{ username: account.username, name: account.name, stars, text }, ...local]);
    render();
    notify("评价已保存在此浏览器。");
  });
}

productsReady.then((products) => {
  const current = products.find((product) => product.id === Number(params.get("id")));
  const target = $one("#detail");
  if (!current) {
    target.innerHTML = '<p class="empty">未找到商品。 <a href="list.html">返回商品列表</a></p>';
    return;
  }
  document.title = current.name + " | NOVA 数码商城";
  const showcase = showcases[current.id];
  const gallery = [[current.image, current.name], ...(showcase?.photos || []).map(([file, alt]) => ["assets/" + file + ".webp", alt])];
  target.innerHTML = `<div class="detail-grid"><div class="detail-gallery"><div class="detail-photo"><img class="gallery-current" src="${current.image}" alt="${escapeHTML(current.name)}" width="480" height="360"></div>
  ${gallery.length > 1 ? `<div class="gallery-choices" aria-label="商品图片">${gallery.map(([src, alt], index) =>
    `<button type="button" data-gallery="${index}" aria-pressed="${index === 0}" aria-label="${escapeHTML(alt)}"><img src="${src}" alt="" width="62" height="52"></button>`).join("")}</div>` : ""}</div>
  <div class="detail-info"><p class="eyebrow">${categories[current.category]} / ${current.sku}</p><h1>${escapeHTML(current.name)}</h1>
  <p class="detail-price">${money(current.price)}</p><p class="muted">${escapeHTML(current.description)}</p>
  <dl class="detail-specs">${current.spec.map((value, index) => `<div><dt>${specLabels[current.category][index]}</dt><dd>${escapeHTML(value)}</dd></div>`).join("")}</dl>
  <p>库存 <strong>${current.stock}</strong> 件</p><form id="buy" novalidate>
  <label for="quantity">购买数量</label><input id="quantity" type="number" value="1" min="1" max="${current.stock}" required>
  <button class="button" type="submit" ${current.stock ? "" : "disabled"}>加入购物车</button></form><p id="buy-status" role="status"></p>
  <a href="cart.html">查看购物车 →</a> · <a href="#review-section">商品评价 ↓</a></div></div>
  ${showcase?.film ? `<section class="detail-video"><h2>商品演示</h2><video controls playsinline preload="none" poster="${gallery.at(-1)[0]}" aria-label="${escapeHTML(current.name)}演示短片">
    <source src="assets/${showcase.film}.mp4" type="video/mp4">浏览器无法播放此视频。</video></section>` : ""}
  <section class="review-panel" id="review-section" aria-label="商品评价">正在加载商品评价…</section>`;
  $one(".gallery-choices")?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-gallery]");
    if (!button) return;
    [$one(".gallery-current").src, $one(".gallery-current").alt] = gallery[Number(button.dataset.gallery)];
    for (const thumb of document.querySelectorAll("[data-gallery]")) thumb.setAttribute("aria-pressed", String(thumb === button));
  });
  $one("#buy").addEventListener("submit", (event) => {
    event.preventDefault();
    const quantity = $one("#quantity").valueAsNumber;
    const conflict = addProductsToCart([{ product: current, quantity }]);
    if (conflict) {
      $one("#buy-status").textContent = "请输入正整数，最多还可加入 " + conflict.available + " 件。";
      $one("#quantity").focus();
      notify("请检查购买数量或库存。", "warning");
      return;
    }
    $one("#buy-status").textContent = "已加入购物车。";
    notify("已加入购物车");
  });
  readData("reviews").then((samples) => mountReviews(current, samples)).catch(() => mountReviews(current, {}));
}).catch((error) => showError($one("#detail"), error));
