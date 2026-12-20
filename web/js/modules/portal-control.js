import { apiRequest } from "../core/api.js";
import { getDemoData } from "../core/mock-adapter.js";
import { toast } from "../core/notifications.js";

export function initPortalControl(container, actor, onChanged = () => {}) {
  container.replaceChildren();
  const data = getDemoData();
  data.portals.forEach((portal) => {
    const card = document.createElement("section");
    card.className = "portal-card";
    const title = document.createElement("strong");
    title.textContent = `${portal.code || "-"} · ${portal.name}`;
    const status = document.createElement("span");
    status.className = `status-badge ${portal.status === "TERBUKA" ? "status-open" : "status-closed"}`;
    status.textContent = portal.status;
    card.append(title, status);
    if (["keamanan", "rt", "rw"].includes(actor.role)) {
      const note = document.createElement("input");
      note.placeholder = "Catatan opsional";
      const open = document.createElement("button"); open.className = "btn"; open.textContent = "Buka";
      const close = document.createElement("button"); close.className = "btn btn-danger"; close.textContent = "Tutup";
      open.addEventListener("click", () => changePortal(portal, "TERBUKA", note.value, actor, status, onChanged));
      close.addEventListener("click", () => changePortal(portal, "TERTUTUP", note.value, actor, status, onChanged));
      card.append(note, open, close);
    }
    container.append(card);
  });
}

async function changePortal(portal, statusValue, note, actor, statusElement, onChanged) {
  const result = await apiRequest("/portals/action", { method: "POST", actor, body: { id: portal.id, status: statusValue, note } });
  if (!result.success) { toast(result.error?.message || "Status portal gagal diubah.", "warning"); return; }
  portal.status = statusValue;
  statusElement.textContent = statusValue;
  statusElement.className = `status-badge ${statusValue === "TERBUKA" ? "status-open" : "status-closed"}`;
  toast(`${portal.name}: ${statusValue}.`, "info");
  onChanged(portal);
}
