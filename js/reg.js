"use strict";
function showField(field, message) {
  $one(`[data-error="${field}"]`).textContent = message;
  $one(`[name="${field}"]`).setAttribute("aria-invalid", String(Boolean(message)));
}
$one("#auth-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const values = Object.fromEntries(new FormData(event.currentTarget));
  const username = values.username.trim().toLowerCase();
  const name = values.name.trim();
  const errors = {
    username: /^[a-z0-9_]{3,20}$/.test(username) ? "" : "请输入 3–20 位英文字母、数字或下划线。",
    name: name ? "" : "请输入显示名称。",
    password: values.password.length >= 6 ? "" : "演示密码至少 6 位。",
    confirm: values.confirm && values.confirm === values.password ? "" : "两次输入的密码须一致。"
  };
  for (const [field, message] of Object.entries(errors)) showField(field, message);
  if (Object.values(errors).some(Boolean)) return;
  try {
    const demoUsers = await readData("user");
    const registered = readStore(keys.accounts, []);
    if ([...demoUsers, ...registered].some((user) => user.username.toLowerCase() === username)) {
      showField("username", "这个用户名已存在。");
      return;
    }
    // 课程演示密码只在本机模拟校验，不发送到网络。
    writeStore(keys.accounts, [...registered, { username, name, password: values.password }]);
    location.href = "login.html?registered=1";
  } catch (error) {
    console.error(error);
    $one("#form-status").textContent = "暂时无法保存演示账户，请重试。";
  }
});
