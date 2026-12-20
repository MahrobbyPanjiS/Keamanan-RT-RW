import { apiRequest } from "../core/api.js";
import { toast } from "../core/notifications.js";

export async function initReportList(container, actor, options = {}) {
  container.replaceChildren();
  const controls = document.createElement("div");
  controls.className = "report-controls";
  const status = document.createElement("select");
  ["SEMUA", "MENUNGGU", "DITANGANI", "SELESAI", "TIDAK_VALID"].forEach((value) => status.add(new Option(value, value)));
  const category = document.createElement("input"); category.placeholder = "Filter kategori";
  const sosOnly = document.createElement("label");
  const sosInput = document.createElement("input"); sosInput.type = "checkbox";
  sosOnly.append(sosInput, " Hanya SOS");
  controls.append(status, category, sosOnly);
  container.append(controls);
  const list = document.createElement("div");
  list.className = "report-list";
  container.append(list);
  const result = await apiRequest("/reports", { method: "GET", actor });
  if (!result.success) { toast(result.error?.message || "Daftar laporan gagal dimuat.", "warning"); return; }
  const render = () => {
    list.replaceChildren();
    result.data.filter((report) => (status.value === "SEMUA" || report.status === status.value) && (!category.value || report.category.includes(category.value.toUpperCase())) && (!sosInput.checked || report.urgency === "SOS")).forEach((report) => {
      const card = document.createElement("article");
      card.className = "report-card";
      const heading = document.createElement("div"); heading.className = "report-card-heading";
      const title = document.createElement("strong"); title.textContent = `${report.id} · ${report.category}`;
      const badges = document.createElement("div");
      const statusBadge = document.createElement("span"); statusBadge.className = "status-badge"; statusBadge.textContent = report.status;
      badges.append(statusBadge);
      if (report.sensitive) { const secret = document.createElement("span"); secret.className = "status-badge secret-badge"; secret.textContent = "RAHASIA"; badges.append(secret); }
      heading.append(title, badges);
      const desc = document.createElement("p"); desc.textContent = report.description || "-";
      card.append(heading, desc);
      if (report.updates?.length) {
        const timeline = document.createElement("div");
        timeline.className = "report-timeline";
        report.updates.forEach((update) => {
          const item = document.createElement("div");
          item.textContent = `${update.timestamp || "-"} · ${update.actor || "-"} · ${update.note || ""}`;
          timeline.append(item);
        });
        card.append(timeline);
      }
      if (["keamanan", "rt", "rw"].includes(actor.role)) {
        const actions = document.createElement("div"); actions.className = "report-actions";
        const take = document.createElement("button"); take.className = "btn"; take.textContent = "Terima & Tangani";
        take.addEventListener("click", async () => updateReport(report, "DITANGANI", actor));
        const done = document.createElement("button"); done.className = "btn"; done.textContent = "SELESAI";
        done.addEventListener("click", async () => updateReport(report, "SELESAI", actor));
        const invalid = document.createElement("button"); invalid.className = "btn"; invalid.textContent = "TIDAK_VALID";
        invalid.addEventListener("click", async () => updateReport(report, "TIDAK_VALID", actor));
        const viewMap = document.createElement("button"); viewMap.className = "btn"; viewMap.textContent = "Lihat di Peta";
        viewMap.addEventListener("click", () => window.dispatchEvent(new CustomEvent("report-view-map", { detail: { lat: report.lat, lng: report.lng, id: report.id } })));
        actions.append(take, done, invalid, viewMap);
        card.append(actions);
      }
      list.append(card);
    });
  };
  status.addEventListener("change", render); category.addEventListener("input", render); sosInput.addEventListener("change", render); render();
}

async function updateReport(report, status, actor) {
  const note = window.prompt("Catatan tindak lanjut (opsional):") || "";
  const result = await apiRequest("/reports/action", { method: "POST", actor, body: { id: report.id, status, previous: report.status, note } });
  if (result.success) { report.status = status; toast(`Status ${report.id} diubah menjadi ${status}.`, "info"); }
  else toast(result.error?.message || "Perubahan status gagal.", "warning");
}
