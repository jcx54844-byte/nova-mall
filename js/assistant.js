"use strict";

const assistantConfig = readData("assistant").catch(() => ({ endpoint: "" }));
const categoryTerms = [["audio", /耳机/], ["keyboard", /键盘/], ["mouse", /鼠标/], ["speaker", /音箱/]];

function mergePreferences(previous, next) {
  return [...previous.filter((item) => !next.some((entry) => entry.category === item.category &&
    (entry.tag === item.tag || ["白色", "蓝色"].includes(entry.tag) && ["白色", "蓝色"].includes(item.tag)))), ...next];
}

function localIntent(text, previous) {
  const intent = { ...previous };
  if (/影音|看电影|听歌|音乐/.test(text)) intent.scene = "media";
  else if (/办公|工作|公司/.test(text)) intent.scene = "office";
  else if (/学习|网课|自习|学生|宿舍/.test(text)) intent.scene = "study";

  const amount = text.match(/(?:预算|不超过|控制在|最多|上限|改到|改成)\s*[¥￥]?\s*(\d+(?:\.\d{1,2})?)/)
    || text.match(/(?:^|[^\d.])(\d+(?:\.\d{1,2})?)\s*(?:元|块|以内|以下|左右)/)
    || text.trim().match(/^(\d+(?:\.\d{1,2})?)$/);
  const chinese = text.match(/([一二两三四五六七八九])(百|千)/);
  const digits = "一二三四五六七八九";
  const yuan = amount ? Number(amount[1]) : chinese ? (digits.indexOf(chinese[1].replace("两", "二")) + 1) * (chinese[2] === "百" ? 100 : 1000) : null;
  if (yuan && yuan <= 100000) intent.budget = Math.round(yuan * 100);

  const found = [];
  for (const clause of text.split(/[，。；,;\n]/)) {
    for (const tag of preferenceTags) {
      const location = clause.indexOf(tag);
      if (location === -1 || /不要|取消|不限|不需要/.test(clause)) continue;
      const matches = categoryTerms.flatMap(([category, pattern]) => {
        const match = clause.match(pattern);
        return match ? [{ category, gap: Math.abs(match.index - location) }] : [];
      }).sort((left, right) => left.gap - right.gap);
      found.push({ category: matches[0]?.category || null, tag });
    }
  }
  const retained = /不要|取消|不限|不需要/.test(text)
    ? (intent.preferences || []).filter((item) => !text.includes(item.tag)) : intent.preferences || [];
  intent.preferences = mergePreferences(retained, found);
  return intent;
}

function mountAssistant(products, { endpoint }) {
  const root = document.createElement("aside");
  root.className = "nova-assistant";
  root.innerHTML = `<button class="assistant-launch" type="button" aria-controls="assistant-panel" aria-expanded="false">
    <img src="assets/concierge.webp" width="116" height="116" alt=""><span>找小诺搭一套</span></button>
    <section class="assistant-panel" id="assistant-panel" aria-labelledby="assistant-title" hidden>
    <header><img src="assets/concierge.webp" width="54" height="54" alt=""><div><h2 id="assistant-title">小诺搭配助手</h2><span id="assistant-mode">本地搭配</span></div><button class="compare-pick" type="button" id="assistant-close" aria-label="关闭助手">×</button></header>
    <div class="assistant-log" id="assistant-log" role="log" aria-label="搭配对话">
      <div class="assistant-bubble">告诉我预算、用途和喜欢的配置，我来配一套。</div>
    </div>
    <div class="assistant-prompts"><button type="button" data-prompt="800 元以内，学习用，想要无线鼠标">¥800 学习桌搭</button><button type="button" data-prompt="预算 1000，主要听歌看电影">¥1000 影音搭配</button></div>
    <form id="assistant-form"><label class="visually-hidden" for="assistant-text">输入搭配需求</label><input id="assistant-text" maxlength="240" required placeholder="例如 800 元以内，学习用"><button type="submit" class="button">发送</button></form>
    <details class="assistant-online"><summary>DeepSeek 模式</summary>
    ${endpoint ? '<form id="assistant-unlock"><label for="assistant-code">演示码</label><input id="assistant-code" type="password" maxlength="80" autocomplete="off" required><button type="submit" class="compare-pick">使用演示码</button></form><p>开启后，搭配需求将发给 DeepSeek。请勿输入个人资料。</p>' : '<p>在线服务待配置。当前仍可使用本地搭配。</p>'}
    </details><div class="assistant-footer"><button id="assistant-reset" type="button" class="compare-pick">清空对话</button><button hidden id="assistant-offline" type="button" class="compare-pick">切回本地</button></div>
    </section>`;
  document.body.append(root);
  const open = root.querySelector(".assistant-launch");
  const panel = root.querySelector(".assistant-panel");
  const input = root.querySelector("#assistant-text");
  const log = root.querySelector("#assistant-log");
  const originalGreeting = log.innerHTML;
  const status = root.querySelector("#assistant-mode");
  let intent = { scene: null, budget: null, preferences: [] };
  const offline = root.querySelector("#assistant-offline");
  let code = "";
  let busy = false;
  function toggle(show) {
    panel.hidden = !show;
    open.setAttribute("aria-expanded", String(show));
    if (show) input.focus();
    else open.focus();
  }
  function addMessage(text, className = "", html = false) {
    const message = document.createElement("div");
    message.className = "assistant-bubble " + className;
    if (html) message.innerHTML = text;
    else message.textContent = text;
    log.append(message);
    log.scrollTop = log.scrollHeight;
  }
  open.addEventListener("click", () => toggle(panel.hidden));
  root.querySelector("#assistant-close").addEventListener("click", () => toggle(false));
  panel.addEventListener("keydown", (event) => { if (event.key === "Escape") toggle(false); });
  log.addEventListener("load", () => { log.scrollTop = log.scrollHeight; }, true);
  root.querySelector("#assistant-reset").addEventListener("click", () => {
    if (busy) return;
    intent = { scene: null, budget: null, preferences: [] };
    log.innerHTML = originalGreeting;
    input.focus();
  });
  root.querySelector("#assistant-unlock")?.addEventListener("submit", (event) => {
    event.preventDefault();
    code = root.querySelector("#assistant-code").value.trim();
    if (!code) return;
    root.querySelector("#assistant-code").value = "";
    status.textContent = "DeepSeek 待连接";
    offline.hidden = false;
    root.querySelector(".assistant-online").open = false;
    input.focus();
  });

  offline.addEventListener("click", () => {
    if (busy) return;
    code = "";
    offline.hidden = true;
    status.textContent = "本地搭配";
    input.focus();
  });

  async function send(text) {
    if (!text || busy) return;
    addMessage(text, "assistant-user");
    input.value = "";
    busy = true;
    const submit = root.querySelector("#assistant-form button");
    submit.disabled = true;
    status.textContent = code ? "正在连接 DeepSeek…" : "本地搭配";
    const fallback = localIntent(text, intent);
    try {
      if (code) {
        const response = await fetch(endpoint, {
          method: "POST", headers: { "Content-Type": "application/json", "Authorization": "Bearer " + code },
          body: JSON.stringify({ text, context: intent }), signal: AbortSignal.timeout(8000)
        });
        if (!response.ok) throw new Error("DeepSeek unavailable");
        const result = await response.json();
        if (!result.intent) throw new Error("Missing intent");
        intent = result.intent;
        status.textContent = "DeepSeek";
      } else {
        intent = fallback;
      }
    } catch {
      code = "";
      offline.hidden = true;
      intent = fallback;
      status.textContent = "本地搭配";
      addMessage("DeepSeek 暂不可用，已切换到本地搭配。");
    } finally {
      busy = false;
      submit.disabled = false;
    }

    if (!intent.budget) addMessage("你的预算是多少？可以直接输入金额，比如 800。");
    else if (!intent.scene) addMessage("主要用于专注学习、桌面办公，还是影音休闲？");
    else addMessage(recommendationMarkup(products, intent), "assistant-results", true);
  }

  root.querySelector("#assistant-form").addEventListener("submit", (event) => {
    event.preventDefault();
    send(input.value.trim());
  });
  root.querySelector(".assistant-prompts").addEventListener("click", (event) => {
    if (event.target.dataset.prompt) send(event.target.dataset.prompt);
  });
}

Promise.all([productsReady, assistantConfig]).then(([products, config]) => mountAssistant(products, config)).catch(console.error);
