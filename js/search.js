"use strict";
const query = (params.get("q") || "").trim();
$one(".search input").value = query;
productsReady.then((products) => {
  const terms = query.toLowerCase().split(/\s+/);
  const results = query ? products.filter((product) => {
    const searchable = [product.name, product.sku, categories[product.category]].join(" ").toLowerCase();
    return terms.every((term) => searchable.includes(term));
  }) : [];
  $one("#result-summary").textContent = query ? '“' + query + '”的搜索结果，共 ' + results.length + ' 件' : "请输入要搜索的商品名称。";
  renderCatalog(results, "试试耳机、键盘或商品货号。");
}).catch((error) => showError($one("#products"), error));
