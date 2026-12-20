import { getDemoData, saveDemoData, broadcastRealtime } from "../core/mock-adapter.js";
import { toast } from "../core/notifications.js";

export function initAnnouncements(container, actor) {
  container.replaceChildren();
  const canManage = ["rt", "rw"].includes(actor.role) || actor.role === "keamanan";
  if (canManage) {
    const form = document.createElement("form"); form.className = "feature-form";
    const title = document.createElement("input"); title.name = "title"; title.required = true;
    const body = document.createElement("textarea"); body.name = "body"; body.rows = 3; body.required = true;
    const urgency = document.createElement("select"); urgency.name = "urgency"; (actor.role === "keamanan" ? ["WASPADA", "DARURAT"] : ["INFO", "WASPADA", "DARURAT"]).forEach((v) => urgency.add(new Option(v, v)));
    const target = document.createElement("select"); target.name = "target"; ["SEMUA", "WARGA", "KHUSUS_PETUGAS", "RT 01", "RT 02"].forEach((v) => target.add(new Option(v, v)));
    const expires = document.createElement("input"); expires.name = "expires_at"; expires.type = "datetime-local";
    form.append(field("Judul", title), field("Isi Pesan", body), field("Urgensi", urgency), field("Target", target), field("Kedaluwarsa", expires));
    const submit = document.createElement("button"); submit.className = "btn btn-primary"; submit.textContent = "Simpan Pengumuman"; form.append(submit);
    form.addEventListener("submit", (event) => {
      event.preventDefault(); const values = Object.fromEntries(new FormData(form).entries()); values.id = `ann-${Date.now()}`;
      const current = getDemoData(); current.announcements ||= []; current.announcements.unshift(values);
      current.audit_logs.push({ id: `audit-${Date.now()}`, actor: actor.name, action: "ANNOUNCEMENT", target: values.title, detail: values.urgency, timestamp: new Date().toISOString() });
      saveDemoData(current); broadcastRealtime("ANNOUNCEMENT_POSTED", { id: values.id, urgency: values.urgency });
      toast(values.urgency === "DARURAT" ? "Pengumuman darurat dikirim." : "Pengumuman disimpan.", values.urgency === "DARURAT" ? "sos" : "info"); form.reset(); render();
    });
    container.append(form);
  }
  const list = document.createElement("div"); list.className = "operational-list"; container.append(list);
  function render() {
    const current = getDemoData(); list.replaceChildren();
    (current.announcements || []).filter((item) => item.target !== "KHUSUS_PETUGAS" || ["keamanan", "rt", "rw"].includes(actor.role)).forEach((item) => {
      const card = document.createElement("article"); card.className = "operational-card";
      const title = document.createElement("strong"); title.textContent = `${item.urgency || "INFO"} · ${item.title || item.scope || "-"}`;
      const body = document.createElement("p"); body.textContent = item.body || "";
      card.append(title, body); list.append(card);
    });
  }
  render();
}
function field(labelText, input) {
  const wrap = document.createElement("div"); wrap.className = "field";
  const label = document.createElement("label"); label.textContent = labelText; wrap.append(label, input); return wrap;
}
