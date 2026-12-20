import { getDemoData, saveDemoData } from "../core/mock-adapter.js";
import { toast } from "../core/notifications.js";
import { formatPhone } from "../core/ui-helpers.js";

export function initProfileForm(container, actor) {
  container.replaceChildren();
  const data = getDemoData();
  const profile = data.accounts.find((account) => account.id === actor.id) || actor;
  const form = document.createElement("form");
  form.className = "feature-form";
  const fields = [
    ["nama_lengkap", "Nama Lengkap", profile.name || "", true],
    ["no_hp", "No. HP / WhatsApp", profile.no_hp || "", true],
    ["alamat", "Alamat", profile.alamat || "", true],
    ["unit_rt", "Unit RT", profile.rt || "", false],
    ["status_hunian", "Status Hunian", profile.status_hunian || "PEMILIK", false],
    ["plat_kendaraan", "Plat Kendaraan", profile.plat_kendaraan || "", false],
    ["kontak_darurat", "Kontak Darurat", profile.kontak_darurat || "", false],
  ];
  fields.forEach(([key, labelText, value, required]) => {
    const wrapper = document.createElement("div"); wrapper.className = "field";
    const label = document.createElement("label"); label.textContent = labelText;
    const input = document.createElement("input"); input.name = key; input.value = value; input.required = required;
    if (key === "no_hp") input.className = "phone";
    wrapper.append(label, input); form.append(wrapper);
  });
  const status = document.createElement("p");
  status.textContent = `Status verifikasi: ${profile.status_verifikasi || "TERVERIFIKASI"}`;
  const submit = document.createElement("button"); submit.className = "btn btn-primary"; submit.type = "submit"; submit.textContent = "Simpan Profil";
  form.append(status, submit);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(form).entries());
    values.no_hp = formatPhone(values.no_hp);
    profile.name = values.nama_lengkap;
    Object.assign(profile, values);
    saveDemoData(data);
    toast("Profil demo disimpan.", "info");
  });
  container.append(form);
}
