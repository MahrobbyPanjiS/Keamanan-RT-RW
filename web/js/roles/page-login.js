import { login, redirectForSession, getSession } from "../core/auth.js";
import { applyUiTheme } from "../core/theme.js";
import { toast } from "../core/notifications.js";

applyUiTheme(localStorage.getItem("rt_rw_ui_theme") || "light");
const existing = getSession();
if (existing) redirectForSession(existing);

const form = document.querySelector("#login-form");
const username = document.querySelector("#username");
const password = document.querySelector("#password");

document.querySelectorAll("[data-username]").forEach((button) => {
  button.addEventListener("click", () => {
    username.value = button.dataset.username;
    password.value = button.dataset.password;
    username.focus();
  });
});

form.addEventListener("submit", async (event) => {
  event.preventEvent?.();
  event.preventDefault();
  const result = await login(username.value.trim(), password.value);
  if (!result.success) {
    toast(result.error?.message || "Login gagal.", "warning");
    return;
  }
  toast(`Masuk sebagai ${result.data.name}.`, "info");
  redirectForSession(result.data);
});
