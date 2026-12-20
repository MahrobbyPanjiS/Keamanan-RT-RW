import { guardRole, logout } from "../core/auth.js";
import { applyUiTheme, toggleUiTheme, updateThemeButtons } from "../core/theme.js";
import { resetDemoData, getDemoData, saveDemoData } from "../core/mock-adapter.js";
import { MapEngine } from "../map/map-engine.js";
import { getMapPreferences } from "../map/map-styles.js";
import { addPortalMarkers, addOfficerMarkers, addReportMarkers, clearMarkers } from "../map/map-markers.js";
import { addDummyGeofence } from "../map/map-geofence.js";
import { initMapSettings } from "../modules/map-settings.js";
import { toast } from "../core/notifications.js";
import { apiRequest } from "../core/api.js";
import { initReportList } from "../modules/report-list.js";
import { initResidentRegistration } from "../modules/register-resident.js";
import { initProfileForm } from "../modules/profile-form.js";
import { initGuestbook } from "../modules/guestbook.js";
import { initPatrolSchedule } from "../modules/patrol-schedule.js";
import { initAnnouncements } from "../modules/announcements.js";
import { formatBytes, csvSafe } from "../core/ui-helpers.js";

const session = guardRole("rw");
if (session) {
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(() => {});
  applyUiTheme(localStorage.getItem("rt_rw_ui_theme") || "light");
  document.querySelector("#app").innerHTML = `
    <div class="app-shell">
      <header class="topbar"><div class="brand"><span class="brand-mark">RW</span>Administrasi Wilayah RW 01</div><div class="topbar-actions"><button id="theme" class="btn btn-icon" data-ui-theme="light">◐</button><button id="logout" class="btn">Keluar</button></div></header>
      <main class="dashboard">
        <nav class="role-nav" aria-label="Navigasi RW">
          <button class="nav-tab active" data-section="peta">Peta</button><button class="nav-tab" data-section="aduan">Aduan</button><button class="nav-tab" data-section="warga">Warga</button><button class="nav-tab" data-section="pengaturan">Pengaturan</button>
        </nav>
        <section class="dashboard-content">
          <section class="panel-section active" data-panel="peta">
            <div class="page-heading"><div><h1>Command Center RW</h1><p>Monitoring lintas RT dan konfigurasi wilayah</p></div><span class="role-chip">RW</span></div>
            <div class="map-and-panels">
              <div class="map-wrap"><div id="map" class="map-canvas"></div><div class="inline-editor-toolbar" aria-label="Toolbar editor peta"><button data-editor-mode="Pilih">Pilih</button><button data-editor-mode="Batas">Batas</button><button data-editor-mode="Portal">Portal</button><button data-editor-mode="Rumah">Rumah</button><button data-editor-mode="Backup">Backup</button></div><div class="editor-mode-status" hidden></div><aside class="inline-editor-drawer" hidden><button class="drawer-minimize" type="button">Minimize</button><div id="inline-map-settings"></div></aside><div class="map-controls"><div class="map-control-group mode-group" id="mode"><button data-mode="2D">2D</button><button data-mode="3D">3D</button></div><div class="map-control-group" id="theme-map"><button data-map-theme="light">Terang</button><button data-map-theme="dark">Gelap</button><button data-map-theme="satellite">Satelit</button></div></div></div>
              <aside class="side-stack"><section class="panel"><b>Ringkasan Wilayah</b><div id="metrics" class="card-grid"></div></section><section class="panel"><button id="reset-demo" class="btn" style="width:100%">Reset Demo</button></section></aside>
            </div>
          </section>
          <section class="panel-section" data-panel="aduan"><div class="panel"><h2>Aduan</h2><div id="rw-aduan" class="mini-list"></div><div id="report-list-host"></div></div></section>
          <section class="panel-section" data-panel="warga"><div class="panel"><h2>Warga</h2><div id="rw-warga" class="mini-list"></div><div id="resident-host"></div></div></section>
          <section class="panel-section" data-panel="pengaturan"><div class="panel"><h2>Pengaturan Wilayah</h2><div class="sub-tabs"><button data-rw-sub="policy" class="active">Kebijakan</button><button data-rw-sub="storage">Storage</button><button data-rw-sub="audit">Audit Log</button><button data-rw-sub="backup">Backup</button><button data-rw-sub="ops">Operasional</button></div><section data-rw-panel="policy"><label><input id="show-officers-residents" type="checkbox"> Tampilkan lokasi petugas kepada warga</label><button id="reset-demo-settings" class="btn">Reset seluruh data demo</button><h3>Profil RW</h3><div id="profile-host"></div></section><section data-rw-panel="storage" hidden id="storage-host"></section><section data-rw-panel="audit" hidden id="audit-host"></section><section data-rw-panel="backup" hidden id="backup-host"></section><section data-rw-panel="ops" hidden><div id="announcement-host"></div><div id="patrol-host"></div><div id="guest-host"></div></section></div></section>
        </section>
      </main>
      <nav class="bottom-nav" aria-label="Navigasi mobile RW"><button class="active" data-section="peta">Peta</button><button data-section="aduan">Aduan</button><button data-section="warga">Warga</button><button data-section="pengaturan">Pengaturan</button></nav>
    </div>`;

  updateThemeButtons(localStorage.getItem("rt_rw_ui_theme") || "light");
  document.querySelector("#theme").dataset.uiTheme = localStorage.getItem("rt_rw_ui_theme") || "light";
  document.querySelector("#theme").addEventListener("click", () => updateThemeButtons(toggleUiTheme()));
  document.querySelector("#logout").addEventListener("click", logout);

  const data = getDemoData();
  const metrics = document.querySelector("#metrics");
  [["Laporan", data.reports.length], ["Petugas", data.officers.length], ["Portal", data.portals.length], ["Audit", data.audit_logs.length]].forEach(([label, value]) => {
    const item = document.createElement("div"); item.className = "metric";
    const strong = document.createElement("strong"); strong.textContent = value;
    const span = document.createElement("span"); span.textContent = label;
    item.append(strong, span); metrics.append(item);
  });
  const aduan = document.querySelector("#rw-aduan");
  data.reports.forEach((report) => { const item = document.createElement("div"); item.className = "mini-item"; item.textContent = `${report.id} · ${report.category} · ${report.status}`; aduan.append(item); });
  const warga = document.querySelector("#rw-warga");
  data.residents.forEach((resident) => { const item = document.createElement("div"); item.className = "mini-item"; item.textContent = `${resident.nama_lengkap} · ${resident.alamat}`; warga.append(item); });

  const engine = new MapEngine("map");
  const markers = [];
  let mapEditor = null;
  engine.onReady((map) => {
    clearMarkers(markers);
    addDummyGeofence(map);
    addPortalMarkers(map, data.portals, markers);
    addOfficerMarkers(map, data.officers, markers);
    addReportMarkers(map, data.reports, markers, "rw");
    if (mapEditor) mapEditor.setMap(map);
  });
  engine.init();
  mapEditor = initMapSettings(document.querySelector("#inline-map-settings"), null, "rw");
  engine.map?.once("load", () => mapEditor.setMap(engine.map));

  document.querySelector("#mode").addEventListener("click", (event) => {
    if (event.target.dataset.mode) {
      engine.setMode(event.target.dataset.mode);
      document.querySelectorAll("#mode [data-mode]").forEach((button) => { button.classList.toggle("active", button === event.target); button.setAttribute("aria-pressed", button === event.target ? "true" : "false"); });
    }

    function renderRwStorage(container, actor) {
      const data = getDemoData();
      container.innerHTML = "";
      const heading = document.createElement("h3"); heading.textContent = "Storage Bukti Foto (Mock)";
      const reports = data.reports.filter((report) => report.attachments?.length);
      const total = reports.flatMap((report) => report.attachments).reduce((sum, item) => sum + Number(item.size || 0), 0);
      const summary = document.createElement("p"); summary.className = "numeric"; summary.textContent = `${total ? reports.flatMap((report) => report.attachments).length : 0} lampiran · ${formatBytes(total)}`;
      container.append(heading, summary);
      reports.forEach((report) => (report.attachments || []).forEach((attachment) => {
        const card = document.createElement("article"); card.className = "operational-card";
        const text = document.createElement("div"); text.textContent = `${report.id} · ${formatBytes(attachment.size)} · ${attachment.name || "Foto bukti"}`;
        const remove = document.createElement("button"); remove.className = "btn"; remove.textContent = "Hapus File";
        remove.addEventListener("click", () => {
          report.attachments = report.attachments.filter((item) => item.id !== attachment.id);
          report.attachment_cleared = "Lampiran telah dibersihkan oleh RW";
          data.audit_logs.push({ id: `audit-${Date.now()}`, actor: actor.name, action: "MEDIA_DELETE", target: report.id, detail: "Lampiran dihapus", timestamp: new Date().toISOString() });
          saveDemoData(data); renderRwStorage(container, actor);
        });
        card.append(text, remove); container.append(card);
      }));
    }

    function renderRwAudit(container) {
      container.innerHTML = "";
      const heading = document.createElement("h3"); heading.textContent = "Audit Log";
      const search = document.createElement("input"); search.placeholder = "Cari aktor atau pesan";
      const list = document.createElement("div");
      const render = () => {
        list.replaceChildren();
        getDemoData().audit_logs.filter((item) => `${item.actor} ${item.action} ${item.detail}`.toLowerCase().includes(search.value.toLowerCase())).forEach((item) => {
          const row = document.createElement("div"); row.className = "operational-card";
          row.textContent = `${item.timestamp} · ${item.actor} · ${item.action} · ${item.target || "-"} · ${item.detail || "-"}`;
          list.append(row);
        });
      };
      search.addEventListener("input", render); container.append(heading, search, list); render();
    }

    function renderRwBackup(container) {
      container.innerHTML = "";
      const heading = document.createElement("h3"); heading.textContent = "Export / Backup";
      const reportCsv = document.createElement("button"); reportCsv.className = "btn"; reportCsv.textContent = "Export Laporan (CSV)";
      reportCsv.addEventListener("click", () => downloadCsv("laporan.csv", [["ID", "Kategori", "Status"], ...getDemoData().reports.map((r) => [r.id, r.category, r.status])]));
      const guestCsv = document.createElement("button"); guestCsv.className = "btn"; guestCsv.textContent = "Export Buku Tamu (CSV)";
      guestCsv.addEventListener("click", () => downloadCsv("buku-tamu.csv", [["Nama", "Plat", "Tujuan"], ...(getDemoData().guest_logs || []).map((g) => [g.name, g.plate, g.destination])]));
      const backup = document.createElement("button"); backup.className = "btn"; backup.textContent = "Export Backup JSON Penuh";
      backup.addEventListener("click", () => downloadBlob("keamanan-rtrw-backup.json", JSON.stringify(getDemoData(), null, 2), "application/json"));
      container.append(heading, reportCsv, guestCsv, backup);
    }

    function downloadCsv(filename, rows) {
      const csv = rows.map((row) => row.map((value) => csvSafe(value)).join(",")).join("\n");
      downloadBlob(filename, csv, "text/csv");
    }
    function downloadBlob(filename, content, type) {
      const url = URL.createObjectURL(new Blob([content], { type }));
      const anchor = document.createElement("a"); anchor.href = url; anchor.download = filename; anchor.click(); URL.revokeObjectURL(url);
    }
  });
  document.querySelector("#theme-map").addEventListener("click", (event) => {
    if (!event.target.dataset.mapTheme) return;
    document.querySelector(".map-wrap").classList.toggle("map-dark", event.target.dataset.mapTheme === "dark");
    document.querySelectorAll("#theme-map [data-map-theme]").forEach((button) => { button.classList.toggle("active", button === event.target); button.setAttribute("aria-pressed", button === event.target ? "true" : "false"); });
    engine.setTheme(event.target.dataset.mapTheme);
  });

  const prefs = getMapPreferences();
  document.querySelectorAll("#mode [data-mode]").forEach((button) => { button.classList.toggle("active", button.dataset.mode === prefs.mode); button.setAttribute("aria-pressed", button.dataset.mode === prefs.mode ? "true" : "false"); });
  document.querySelectorAll("#theme-map [data-map-theme]").forEach((button) => { button.classList.toggle("active", button.dataset.mapTheme === prefs.theme); button.setAttribute("aria-pressed", button.dataset.mapTheme === prefs.theme ? "true" : "false"); });

  const reset = () => { resetDemoData(); toast("Data demo telah direset.", "info"); location.reload(); };
  document.querySelector("#reset-demo").addEventListener("click", reset);
  document.querySelector("#reset-demo-settings").addEventListener("click", reset);

  document.querySelectorAll("[data-section]").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll("[data-section]").forEach((item) => item.classList.toggle("active", item.dataset.section === tab.dataset.section));
      document.querySelectorAll("[data-panel]").forEach((panel) => panel.classList.toggle("active", panel.dataset.panel === tab.dataset.section));
    });
  });
  document.querySelectorAll("[data-editor-mode]").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelectorAll("[data-editor-mode]").forEach((item) => item.classList.toggle("active", item === button));
      const drawer = document.querySelector(".inline-editor-drawer");
      const status = document.querySelector(".editor-mode-status");
      drawer.hidden = button.dataset.editorMode === "Pilih";
      drawer.classList.remove("minimized");
      status.hidden = false;
      status.replaceChildren(document.createTextNode(`Mode Edit ${button.dataset.editorMode}: gunakan kontrol di atas peta `));
      const done = document.createElement("button");
      done.type = "button";
      done.textContent = "Selesai";
      done.addEventListener("click", () => { status.hidden = true; drawer.hidden = true; });
      status.append(done);
    });
  });
  document.querySelector(".drawer-minimize")?.addEventListener("click", (event) => event.currentTarget.closest(".inline-editor-drawer").classList.toggle("minimized"));
  renderRwStorage(document.querySelector("#storage-host"), session);
  renderRwAudit(document.querySelector("#audit-host"), session);
  renderRwBackup(document.querySelector("#backup-host"));
  initReportList(document.querySelector("#report-list-host"), session);
  initResidentRegistration(document.querySelector("#resident-host"), session);
  initProfileForm(document.querySelector("#profile-host"), session);
  initAnnouncements(document.querySelector("#announcement-host"), session);
  initPatrolSchedule(document.querySelector("#patrol-host"), session);
  initGuestbook(document.querySelector("#guest-host"), session);
  document.querySelectorAll("[data-rw-sub]").forEach((tab) => tab.addEventListener("click", () => {
    document.querySelectorAll("[data-rw-sub]").forEach((item) => item.classList.toggle("active", item === tab));
    document.querySelectorAll("[data-rw-panel]").forEach((panel) => panel.hidden = panel.dataset.rwPanel !== tab.dataset.rwSub);
  }));
  const showToggle = document.querySelector("#show-officers-residents");
  showToggle.checked = data.system_settings?.showOfficersToResidents || false;
  showToggle.addEventListener("change", async () => {
    await apiRequest("/settings", { method: "PATCH", actor: session, body: { showOfficersToResidents: showToggle.checked } });
  });
}
