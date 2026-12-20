import { guardRole, logout } from "../core/auth.js";
import { applyUiTheme, toggleUiTheme, updateThemeButtons } from "../core/theme.js";
import { resetDemoData, getDemoData } from "../core/mock-adapter.js";
import { MapEngine } from "../map/map-engine.js";
import { getMapPreferences } from "../map/map-styles.js";
import { addPortalMarkers, addOfficerMarkers, addReportMarkers, clearMarkers } from "../map/map-markers.js";
import { addDummyGeofence } from "../map/map-geofence.js";
import { initMapSettings } from "../modules/map-settings.js";
import { toast } from "../core/notifications.js";
import { initReportList } from "../modules/report-list.js";
import { initResidentRegistration } from "../modules/register-resident.js";
import { initProfileForm } from "../modules/profile-form.js";
import { initAnnouncements } from "../modules/announcements.js";
import { initPatrolSchedule } from "../modules/patrol-schedule.js";
import { initGuestbook } from "../modules/guestbook.js";

const session = guardRole("rt");
if (session) {
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(() => {});
  applyUiTheme(localStorage.getItem("rt_rw_ui_theme") || "light");
  document.querySelector("#app").innerHTML = `
    <div class="app-shell"><header class="topbar"><div class="brand"><span class="brand-mark">RT</span>Pemantauan RT 01</div><div class="topbar-actions"><button id="theme" class="btn btn-icon">◐</button><button id="logout" class="btn">Keluar</button></div></header>
      <main class="dashboard">      <nav class="role-nav" aria-label="Navigasi RT"><button class="nav-tab active" data-section="peta">Peta</button><button class="nav-tab" data-section="aduan">Aduan</button><button class="nav-tab" data-section="warga">Warga</button><button class="nav-tab" data-section="info">Info</button><button class="nav-tab" data-section="profil">Profil</button></nav>
        <section class="dashboard-content">
          <section class="panel-section active" data-panel="peta"><div class="page-heading"><div><h1>Pusat Pemantauan RT</h1><p>Lintas pelaporan dan operasional RT 01</p></div><span class="role-chip">RT</span></div><div class="map-and-panels"><div class="map-wrap"><div id="map" class="map-canvas"></div><div class="inline-editor-toolbar" aria-label="Toolbar editor peta"><button data-editor-mode="Pilih">Pilih</button><button data-editor-mode="Batas">Batas</button><button data-editor-mode="Portal">Portal</button><button data-editor-mode="Rumah">Rumah</button></div><div class="editor-mode-status" hidden></div><aside class="inline-editor-drawer" hidden><button class="drawer-minimize" type="button">Minimize</button><div id="inline-map-settings"></div></aside><div class="map-controls"><div class="map-control-group mode-group" id="mode"><button data-mode="2D">2D</button><button data-mode="3D">3D</button></div><div class="map-control-group" id="theme-map"><button data-map-theme="light">Terang</button><button data-map-theme="dark">Gelap</button><button data-map-theme="satellite">Satelit</button></div></div></div><aside class="side-stack"><section class="panel"><b>Ringkasan</b><div id="metrics" class="card-grid"></div></section><section class="panel"><button id="reset-demo" class="btn" style="width:100%">Reset Demo</button></section></aside></div></section>
          <section class="panel-section" data-panel="aduan"><div class="panel"><h2>Aduan RT</h2><div id="rt-aduan" class="mini-list"></div><div id="report-list-host"></div></div></section>
          <section class="panel-section" data-panel="warga"><div class="panel"><h2>Warga RT 01</h2><div id="rt-warga" class="mini-list"></div><div id="resident-host"></div></div></section>
          <section class="panel-section" data-panel="info"><div class="panel"><h2>Informasi Lingkungan</h2><div class="sub-tabs"><button data-rt-info="ann" class="active">Pengumuman</button><button data-rt-info="patrol">Jadwal Ronda</button><button data-rt-info="guest">Buku Tamu</button><button data-rt-info="audit">Audit</button></div><div data-rt-panel="ann" id="announcement-host"></div><div data-rt-panel="patrol" id="patrol-host" hidden></div><div data-rt-panel="guest" id="guest-host" hidden></div><div data-rt-panel="audit" id="audit-host" hidden></div></div></section>
          <section class="panel-section" data-panel="profil"><div class="panel"><h2>Profil RT</h2><div id="profile-host"></div></div></section>
        </section>
      </main>
      <nav class="bottom-nav" aria-label="Navigasi mobile RT"><button class="active" data-section="peta">Peta</button><button data-section="aduan">Aduan</button><button data-section="warga">Warga</button><button data-section="info">Info</button><button data-section="profil">Profil</button></nav>
    </div>`;

  updateThemeButtons(localStorage.getItem("rt_rw_ui_theme") || "light");
  document.querySelector("#theme").addEventListener("click", () => updateThemeButtons(toggleUiTheme()));
  document.querySelector("#logout").addEventListener("click", logout);
  const data = getDemoData();
  const metrics = document.querySelector("#metrics");
  [["Laporan", data.reports.length], ["Petugas", data.officers.length], ["Portal", data.portals.length], ["Warga", data.residents.length]].forEach(([label, value]) => { const item = document.createElement("div"); item.className = "metric"; const strong = document.createElement("strong"); strong.textContent = value; const span = document.createElement("span"); span.textContent = label; item.append(strong, span); metrics.append(item); });
  data.reports.forEach((report) => { const item = document.createElement("div"); item.className = "mini-item"; item.textContent = `${report.id} · ${report.category}`; document.querySelector("#rt-aduan").append(item); });
  data.residents.forEach((resident) => { const item = document.createElement("div"); item.className = "mini-item"; item.textContent = `${resident.nama_lengkap} · ${resident.alamat}`; document.querySelector("#rt-warga").append(item); });
  const engine = new MapEngine("map"); const markers = []; let mapEditor = null;
  engine.onReady((map) => { clearMarkers(markers); addDummyGeofence(map); addPortalMarkers(map, data.portals, markers); addOfficerMarkers(map, data.officers, markers); addReportMarkers(map, data.reports, markers, "rt"); if (mapEditor) mapEditor.setMap(map); });
  engine.init();
  mapEditor = initMapSettings(document.querySelector("#inline-map-settings"), null, "rt");
  engine.map?.once("load", () => mapEditor.setMap(engine.map));
  document.querySelector("#mode").addEventListener("click", (event) => { if (event.target.dataset.mode) { engine.setMode(event.target.dataset.mode); document.querySelectorAll("#mode [data-mode]").forEach((button) => { button.classList.toggle("active", button === event.target); button.setAttribute("aria-pressed", button === event.target ? "true" : "false"); }); } });
  document.querySelector("#theme-map").addEventListener("click", (event) => { if (event.target.dataset.mapTheme) { document.querySelector(".map-wrap").classList.toggle("map-dark", event.target.dataset.mapTheme === "dark"); document.querySelectorAll("#theme-map [data-map-theme]").forEach((button) => { button.classList.toggle("active", button === event.target); button.setAttribute("aria-pressed", button === event.target ? "true" : "false"); }); engine.setTheme(event.target.dataset.mapTheme); } });
  const prefs = getMapPreferences();
  document.querySelectorAll("#mode [data-mode]").forEach((button) => { button.classList.toggle("active", button.dataset.mode === prefs.mode); button.setAttribute("aria-pressed", button.dataset.mode === prefs.mode ? "true" : "false"); });
  document.querySelectorAll("#theme-map [data-map-theme]").forEach((button) => { button.classList.toggle("active", button.dataset.mapTheme === prefs.theme); button.setAttribute("aria-pressed", button.dataset.mapTheme === prefs.theme ? "true" : "false"); });
  document.querySelector("#reset-demo").addEventListener("click", () => { resetDemoData(); toast("Data demo telah direset.", "info"); location.reload(); });
  document.querySelectorAll("[data-section]").forEach((tab) => tab.addEventListener("click", () => {
    document.querySelectorAll("[data-section]").forEach((item) => item.classList.toggle("active", item.dataset.section === tab.dataset.section));
    document.querySelectorAll("[data-panel]").forEach((panel) => panel.classList.toggle("active", panel.dataset.panel === tab.dataset.section));
  }));
  document.querySelectorAll("[data-editor-mode]").forEach((button) => button.addEventListener("click", () => {
    document.querySelectorAll("[data-editor-mode]").forEach((item) => item.classList.toggle("active", item === button));
    const drawer = document.querySelector(".inline-editor-drawer");
    const status = document.querySelector(".editor-mode-status");
    drawer.hidden = button.dataset.editorMode === "Pilih";
    drawer.classList.remove("minimized");
    status.hidden = false;
    status.replaceChildren(document.createTextNode(`Mode Edit ${button.dataset.editorMode}: gunakan kontrol di atas peta `));
    const done = document.createElement("button"); done.type = "button"; done.textContent = "Selesai";
    done.addEventListener("click", () => { status.hidden = true; drawer.hidden = true; });
    status.append(done);
  }));
  document.querySelector(".drawer-minimize")?.addEventListener("click", (event) => event.currentTarget.closest(".inline-editor-drawer").classList.toggle("minimized"));
  initReportList(document.querySelector("#report-list-host"), session);
  initResidentRegistration(document.querySelector("#resident-host"), session);
  initProfileForm(document.querySelector("#profile-host"), session);
  initAnnouncements(document.querySelector("#announcement-host"), session);
  initPatrolSchedule(document.querySelector("#patrol-host"), session);
  initGuestbook(document.querySelector("#guest-host"), session);
  document.querySelectorAll("[data-rt-info]").forEach((tab) => tab.addEventListener("click", () => {
    document.querySelectorAll("[data-rt-info]").forEach((item) => item.classList.toggle("active", item === tab));
    document.querySelectorAll("[data-rt-panel]").forEach((panel) => panel.hidden = panel.dataset.rtPanel !== tab.dataset.rtInfo);
  }));
  const auditHost = document.querySelector("#audit-host");
  getDemoData().audit_logs.forEach((item) => {
    const row = document.createElement("div"); row.className = "operational-card";
    row.textContent = `${item.timestamp} · ${item.actor} · ${item.action} · ${item.detail || "-"}`;
    auditHost.append(row);
  });
}
