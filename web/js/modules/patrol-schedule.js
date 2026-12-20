import { getDemoData, saveDemoData, broadcastRealtime } from "../core/mock-adapter.js";
import { toast } from "../core/notifications.js";

export function initPatrolSchedule(container, actor) {
  container.replaceChildren();
  if (["rt", "rw"].includes(actor.role)) {
    const form = document.createElement("form"); form.className = "feature-form";
    const name = document.createElement("input"); name.name = "name"; name.placeholder = "Nama shift";
    const period = document.createElement("select"); period.name = "period"; ["PAGI", "SIANG", "MALAM"].forEach((v) => period.add(new Option(v, v)));
    const start = document.createElement("input"); start.name = "start"; start.type = "time";
    const end = document.createElement("input"); end.name = "end"; end.type = "time";
    const officers = document.createElement("input"); officers.name = "officers";
    const checkpoints = document.createElement("input"); checkpoints.name = "checkpoints";
    form.append(field("Nama Shift", name), field("Periode", period), field("Mulai", start), field("Selesai", end), field("Petugas", officers), field("Checkpoint", checkpoints));
    const submit = document.createElement("button"); submit.className = "btn btn-primary"; submit.textContent = "Tambah Jadwal"; form.append(submit);
    form.addEventListener("submit", (event) => {
      event.preventDefault(); const values = Object.fromEntries(new FormData(form).entries()); values.id = `shift-${Date.now()}`;
      values.checkpoints = String(values.checkpoints).split(",").map((v) => v.trim()).filter(Boolean);
      const current = getDemoData(); current.patrol_shifts ||= []; current.patrol_shifts.push(values);
      current.audit_logs.push({ id: `audit-${Date.now()}`, actor: actor.name, action: "PATROL_SHIFT", target: values.name, detail: "Jadwal ditambah", timestamp: new Date().toISOString() });
      saveDemoData(current); broadcastRealtime("PATROL_UPDATED", { id: values.id }); toast("Jadwal ditambahkan.", "info"); render();
    });
    container.append(form);
  }
  const list = document.createElement("div"); list.className = "operational-list"; container.append(list);
  function render() {
    const current = getDemoData(); list.replaceChildren();
    (current.patrol_shifts || []).forEach((shift) => {
      const card = document.createElement("article"); card.className = "operational-card";
      const title = document.createElement("strong"); title.textContent = `${shift.period} · ${shift.name}`;
      const detail = document.createElement("div"); detail.textContent = `${shift.start}-${shift.end} · ${shift.officers || "-"} · ${(shift.checkpoints || []).join(", ")}`;
      card.append(title, detail);
      if (["rt", "rw"].includes(actor.role)) {
        const remove = document.createElement("button"); remove.className = "btn"; remove.textContent = "Hapus";
        remove.addEventListener("click", () => { current.patrol_shifts = current.patrol_shifts.filter((item) => item.id !== shift.id); saveDemoData(current); broadcastRealtime("PATROL_UPDATED", { id: shift.id }); render(); });
        card.append(remove);
      }
      list.append(card);
    });
  }
  if (actor.role === "keamanan") {
    const check = document.createElement("div"); check.className = "feature-form";
    const checkpoint = document.createElement("select"); (getDemoData().patrol_shifts[0]?.checkpoints || ["Pos Utama"]).forEach((v) => checkpoint.add(new Option(v, v)));
    const status = document.createElement("select"); ["AMAN", "PERLU_PERHATIAN"].forEach((v) => status.add(new Option(v, v)));
    const note = document.createElement("input");
    const button = document.createElement("button"); button.className = "btn btn-primary"; button.textContent = "Check-in Patroli";
    button.addEventListener("click", () => {
      const current = getDemoData(); const entry = { id: `check-${Date.now()}`, shift_id: current.patrol_shifts[0]?.id, officer: actor.name, checkpoint: checkpoint.value, timestamp: new Date().toISOString(), status: status.value, note: note.value };
      current.patrol_checkins ||= []; current.patrol_checkins.unshift(entry);
      current.audit_logs.push({ id: `audit-${Date.now()}`, actor: actor.name, action: "PATROL_CHECKIN", target: checkpoint.value, detail: status.value, timestamp: entry.timestamp });
      saveDemoData(current); broadcastRealtime("PATROL_UPDATED", { id: entry.id }); toast("Check-in dicatat.", "info");
    });
    check.append(field("Titik Checkpoint", checkpoint), field("Status", status), field("Catatan", note), button); container.append(check);
  }
  render();
}
function field(labelText, input) {
  const wrap = document.createElement("div"); wrap.className = "field";
  const label = document.createElement("label"); label.textContent = labelText; wrap.append(label, input); return wrap;
}
