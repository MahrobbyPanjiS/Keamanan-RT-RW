import { getDemoData, saveDemoData, broadcastRealtime } from "../core/mock-adapter.js";
import { toast } from "../core/notifications.js";

export function initGuestbook(container, actor) {
  container.replaceChildren();
  if (!["keamanan", "rt", "rw"].includes(actor.role)) { container.textContent = "Akses buku tamu tidak tersedia."; return; }
  const form = document.createElement("form");
  form.className = "feature-form";
  const named = [["name", "Nama Tamu", "", true], ["phone", "No. HP", "", false], ["destination", "Tujuan Rumah/Blok", "Blok G12 No 13", true]];
  named.forEach(([name, labelText, value, required]) => {
    const wrap = document.createElement("div"); wrap.className = "field";
    const label = document.createElement("label"); label.textContent = labelText;
    const input = document.createElement("input"); input.name = name; input.value = value; input.required = required;
    wrap.append(label, input); form.append(wrap);
  });
  const vehicle = document.createElement("select"); vehicle.name = "vehicle_type";
  ["MOTOR", "MOBIL", "JALAN_KAKI", "EKSPEDISI"].forEach((value) => vehicle.add(new Option(value, value)));
  const plate = document.createElement("input"); plate.name = "plate"; plate.className = "numeric"; plate.placeholder = "B 0000 XYZ";
  const purpose = document.createElement("input"); purpose.name = "purpose";
  const note = document.createElement("input"); note.name = "note";
  form.append(makeField("Jenis Kendaraan", vehicle), makeField("Plat Nomor", plate), makeField("Keperluan", purpose), makeField("Catatan", note));
  const match = document.createElement("div"); match.className = "plate-match"; form.append(match);
  plate.addEventListener("input", () => {
    plate.value = plate.value.toUpperCase();
    const resident = getDemoData().residents.find((item) => (item.plat_kendaraan || "").replace(/\s/g, "").toUpperCase() === plate.value.replace(/\s/g, "").toUpperCase());
    match.textContent = resident ? `WARGA TERDAFTAR (${resident.alamat})` : "TAMU / BELUM TERDAFTAR";
    match.className = `plate-match ${resident ? "registered" : "guest"}`;
  });
  const submit = document.createElement("button"); submit.className = "btn btn-primary"; submit.textContent = "Catat Tamu";
  form.append(submit);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(form).entries());
    values.phone = normalizePhone(values.phone);
    values.status = "DI_AREA"; values.entered_at = new Date().toISOString(); values.exited_at = null; values.id = `guest-${Date.now()}`;
    const current = getDemoData(); current.guest_logs ||= []; current.guest_logs.unshift(values);
    current.audit_logs.push({ id: `audit-${Date.now()}`, actor: actor.name, action: "GUESTBOOK", target: values.name, detail: "Tamu masuk", timestamp: values.entered_at });
    saveDemoData(current); broadcastRealtime("GUESTBOOK_UPDATED", { id: values.id });
    toast("Tamu dicatat.", "info"); form.reset(); render();
  });
  container.append(form);
  const controls = document.createElement("div"); controls.className = "sub-toolbar";
  const filter = document.createElement("select"); ["SEMUA", "DI_AREA", "KELUAR"].forEach((value) => filter.add(new Option(value, value)));
  const search = document.createElement("input"); search.placeholder = "Cari nama/plat/tujuan";
  controls.append(filter, search);
  const list = document.createElement("div"); list.className = "operational-list"; container.append(controls, list);
  function render() {
    const current = getDemoData(); list.replaceChildren(); const query = search.value.toLowerCase();
    (current.guest_logs || []).filter((item) => (filter.value === "SEMUA" || item.status === filter.value) && [item.name, item.plate, item.destination].some((value) => String(value || "").toLowerCase().includes(query))).forEach((item) => {
      const card = document.createElement("article"); card.className = "operational-card";
      const title = document.createElement("strong"); title.textContent = `${item.name} · ${item.plate || "-"} · ${item.status}`;
      const detail = document.createElement("div"); detail.textContent = `${item.destination} · ${item.entered_at || "-"}`;
      card.append(title, detail);
      if (item.status === "DI_AREA") {
        const exit = document.createElement("button"); exit.className = "btn"; exit.textContent = "Tandai Keluar";
        exit.addEventListener("click", () => {
          item.status = "KELUAR"; item.exited_at = new Date().toISOString();
          current.audit_logs.push({ id: `audit-${Date.now()}`, actor: actor.name, action: "GUESTBOOK", target: item.name, detail: "Tamu keluar", timestamp: item.exited_at });
          saveDemoData(current); broadcastRealtime("GUESTBOOK_UPDATED", { id: item.id }); render();
        });
        card.append(exit);
      }
      list.append(card);
    });
  }
  filter.addEventListener("change", render); search.addEventListener("input", render); render();
}

function makeField(labelText, input) {
  const wrapper = document.createElement("div"); wrapper.className = "field";
  const label = document.createElement("label"); label.textContent = labelText; wrapper.append(label, input); return wrapper;
}
function normalizePhone(value) {
  const digits = String(value || "").replace(/\D/g, "");
  if (digits.startsWith("62")) return `0${digits.slice(2)}`;
  if (digits.startsWith("8")) return `0${digits}`;
  return digits;
}
