"use strict";
if (params.has("registered")) $one("#form-status").textContent = "注册成功，请登录。";
$one("#auth-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const values = Object.fromEntries(new FormData(event.currentTarget));
  const username = values.username.trim().toLowerCase();
  const status = $one("#form-status");
  for (const field of ["username", "password"]) $one(`[data-error="${field}"]`).textContent = "";
  if (!username || !values.password) {
    if (!username) $one('[data-error="username"]').textContent = "请输入用户名。";
    if (!values.password) $one('[data-error="password"]').textContent = "请输入演示密码。";
    status.textContent = "用户名和密码均为必填项。";
    return;
  }
  try {
    const users = [...await readData("user"), ...readStore(keys.accounts, [])];
    const user = users.find((item) => item.username.toLowerCase() === username);
    if (!user) status.textContent = "用户名不存在。";
    else if (user.password !== values.password) status.textContent = "密码错误。";
    else {
      writeStore(keys.account, { username: user.username, name: user.name });
      location.href = "index.html";
    }
  } catch (error) {
    console.error(error);
    status.textContent = "暂时无法读取演示账户，请重试。";
  }
});
