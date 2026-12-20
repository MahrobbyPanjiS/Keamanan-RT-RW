import { registerResident } from "../core/auth.js";
import { applyUiTheme } from "../core/theme.js";
import { toast } from "../core/notifications.js";

applyUiTheme(localStorage.getItem("rt_rw_ui_theme") || "light");
const form = document.querySelector("#register-form");

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const payload = Object.fromEntries(new FormData(form).entries());
  const result = await registerResident(payload);
  if (!result.success) {
    toast(result.error?.message || "Pendaftaran gagal.", "warning");
    return;
  }
  toast("Pendaftaran tersimpan. Status: MENUNGGU_VERIFIKASI.", "info");
  form.reset();
});
