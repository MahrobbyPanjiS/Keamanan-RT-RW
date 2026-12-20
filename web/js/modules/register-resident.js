import { getDemoData, saveDemoData, broadcastRealtime } from "../core/mock-adapter.js";
import { toast } from "../core/notifications.js";

function normalizePhone(value) {
  const digits = value.replace(/\D/g, "");
  if (digits.startsWith("62")) return `0${digits.slice(2)}`;
  if (digits.startsWith("8")) return `0${digits}`;
  return digits;
}

export function initResidentRegistration(container, actor) {
  container.replaceChildren();
  if (!["keamanan", "rt", "rw"].includes(actor.role)) { container.textContent = "Akses tidak tersedia."; return; }
  const form = document.createElement("form");
  form.className = "feature-form";
  const fields = [
    ["nama_lengkap", "Nama Lengkap", ""],
    ["no_hp", "No. HP", ""],
    ["alamat", "Alamat", ""],
    ["unit_rt", "Unit RT", "RT 01"],
    ["plat_kendaraan", "Plat Kendaraan", ""],
  ];
  fields.forEach(([name, labelText, value]) => {
    const wrapper = document.createElement("div"); wrapper.className = "field";
    const label = document.createElement("label"); label.textContent = labelText;
    const input = document.createElement("input"); input.name = name; input.value = value; input.required = ["nama_lengkap", "no_hp", "alamat"].includes(name);
    wrapper.append(label, input); form.append(wrapper);
  });
  const submit = document.createElement("button"); submit.className = "btn btn-primary"; submit.textContent = "Tambah Warga";
  form.append(submit);
  form.addEventListener("submit", (event) => {
    event.preventEvent?.();
    event.preventDefault();
    const values = Object.fromEntries(new FormData(form).entries());
    values.no_hp = normalizePhone(values.no_hp);
    if (!/^08\d{8,12}$/.test(values.no_hp)) { toast("Format nomor HP tidak valid.", "warning"); return; }
    const data = getDemoData();
    data.residents.push({ id: `res-${Date.now()}`, ...values, status_hunian: "PEMILIK", status_verifikasi: ["rt", "rw"].includes(actor.role) ? "TERVERIFIKASI" : "MENUNGGU_VERIFIKASI" });
    saveDemoData(data);
    broadcastRealtime("RESIDENT_UPDATED", { id: data.residents[data.residents.length - 1].id });
    toast("Warga berhasil didaftarkan.", "info");
    form.reset();
    renderList();
  });

  const search = document.createElement("input"); search.placeholder = "Cari nama, alamat, plat, atau HP";
  const filter = document.createElement("select");
  ["SEMUA", "TERVERIFIKASI", "MENUNGGU_VERIFIKASI", "NONAKTIF"].forEach((value) => filter.add(new Option(value, value)));
  const list = document.createElement("div"); list.className = "resident-list";
  container.append(form, search, filter, list);

  function renderList() {
    const data = getDemoData();
    list.replaceChildren();
    const query = search.value.toLowerCase();
    data.residents.filter((resident) => (filter.value === "SEMUA" || resident.status_verifikasi === filter.value) && [resident.nama_lengkap, resident.alamat, resident.plat_kendaraan, resident.no_hp].some((value) => String(value || "").toLowerCase().includes(query))).forEach((resident) => {
      const card = document.createElement("article"); card.className = "resident-card";
      const title = document.createElement("strong"); title.textContent = `${resident.nama_lengkap} · ${resident.status_verifikasi}`;
      const detail = document.createElement("div"); detail.textContent = `${resident.alamat} · ${resident.no_hp} · ${resident.plat_kendaraan || "-"}`;
      card.append(title, detail);
      if (["rt", "rw"].includes(actor.role)) {
        const approve = document.createElement("button"); approve.className = "btn"; approve.textContent = "Setujui";
        const reject = document.createElement("button"); reject.className = "btn"; reject.textContent = "Tolak";
        const edit = document.createElement("button"); edit.className = "btn"; edit.textContent = "Edit";
        const disable = document.createElement("button"); disable.className = "btn"; disable.textContent = "Nonaktifkan";
        approve.addEventListener("click", () => changeResident(resident.id, "TERVERIFIKASI"));
        reject.addEventListener("click", () => changeResident(resident.id, "MENUNGGU_VERIFIKASI"));
        edit.addEventListener("click", () => {
          const address = window.prompt("Alamat", resident.alamat || "");
          if (address !== null) {
            resident.alamat = address;
            const data = getDemoData();
            saveDemoData(data);
            broadcastRealtime("RESIDENT_UPDATED", { id: resident.id });
            renderList();
          }
        });
        disable.addEventListener("click", () => changeResident(resident.id, "NONAKTIF"));
        card.append(approve, reject, edit, disable);
      }
      list.append(card);
    });
  }
  function changeResident(id, status) {
    const data = getDemoData();
    const resident = data.residents.find((item) => item.id === id);
    if (resident) resident.status_verifikasi = status;
    saveDemoData(data);
    renderList();
  }
  search.addEventListener("input", renderList);
  filter.addEventListener("change", renderList);
  renderList();
}
