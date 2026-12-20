import { STORAGE_KEYS } from "./config.js";

export function getUiTheme() {
  return localStorage.getItem(STORAGE_KEYS.theme) || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
}

export function applyUiTheme(theme) {
  const next = theme === "dark" ? "dark" : "light";
  document.documentElement.dataset.theme = next;
  document.documentElement.style.colorScheme = next;
  localStorage.setItem(STORAGE_KEYS.theme, next);
  updateThemeButtons(next);
  return next;
}

export function toggleUiTheme() {
  const next = applyUiTheme(getUiTheme() === "dark" ? "light" : "dark");
  window.dispatchEvent(new CustomEvent("ui-theme-changed", { detail: { theme: next } }));
  return next;
}

export function updateThemeButtons(theme) {
  document.querySelectorAll("[data-ui-theme]").forEach((button) => {
    const active = button.dataset.uiTheme === theme;
    button.setAttribute("aria-pressed", active ? "true" : "false");
  });
  document.querySelectorAll("#theme").forEach((button) => {
    const isDark = theme === "dark";
    button.textContent = isDark ? "☀" : "☾";
    button.title = isDark ? "Beralih ke tema terang" : "Beralih ke tema gelap";
    button.setAttribute("aria-label", isDark ? "Beralih ke tema terang" : "Beralih ke tema gelap");
  });
}
