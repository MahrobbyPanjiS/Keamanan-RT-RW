import { guardRole, logout } from "../core/auth.js";
import { applyUiTheme, toggleUiTheme, updateThemeButtons } from "../core/theme.js";
import { resetDemoData, getDemoData } from "../core/mock-adapter.js";
import { MapEngine } from "../map/map-engine.js";
import { getMapPreferences } from "../map/map-styles.js";
import { addPortalMarkers, addOfficerMarkers, addReportMarkers, clearMarkers } from "../map/map-markers.js";
import { addDummyGeofence } from "../map/map-geofence.js";
import { toast } from "../core/notifications.js";
import { initReportForm } from "../modules/report-form.js";
import { initReportList } from "../modules/report-list.js";
import { initProfileForm } from "../modules/profile-form.js";
import { initPortalControl } from "../modules/portal-control.js";
import { initAnnouncements } from "../modules/announcements.js";
import { initPatrolSchedule } from "../modules/patrol-schedule.js";

const session = guardRole("warga");
if (session) {
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(() => {});
  applyUiTheme(localStorage.getItem("rt_rw_ui_theme") || "light");
  updateThemeButtons(localStorage.getItem("rt_rw_ui_theme") || "light");
  document.querySelector("#app").innerHTML = `
    <div class="app-shell"><header class="topbar"><div class="brand"><span class="brand-mark">W</span>Portal Warga</div><div class="topbar-actions"><button id="theme" class="btn btn-icon" aria-label="Tema">◐</button><button id="logout" class="btn">Keluar</button></div></header>
    <main class="dashboard"><nav class="role-nav"><button class="nav-tab active" data-section="peta">Peta</button><button class="nav-tab" data-section="lapor">Lapor</button><button class="nav-tab" data-section="riwayat">Riwayat</button><button class="nav-tab" data-section="profil">Profil</button></nav>
      <section class="dashboard-content"><section class="panel-section active" data-panel="peta"><div class="page-heading"><div><h1>Halo, Warga Demo</h1><p>Peta wilayah & status portal</p></div><span class="role-chip">WARGA</span></div>
      <div class="map-and-panels">      <div class="map-wrap"><div id="map" class="map-canvas"></div><div class="map-controls"><div class="map-control-group mode-group" id="mode"><button data-mode="2D">2D</button><button data-mode="3D">3D</button></div><div class="map-control-group" id="theme-map"><button data-map-theme="light">Terang</button><button data-map-theme="dark">Gelap</button><button data-map-theme="satellite">Satelit</button></div></div></div>
      <aside class="side-stack"><section class="panel"><b>Status Peta</b><div class="map-statusbar"><span class="status-live">LIVE</span><span id="distance">Lokasi petugas disembunyikan</span></div></section><section class="panel"><b>Portal</b><div id="portal-list" class="mini-list"></div></section><section class="panel"><button id="reset-demo" class="btn" style="width:100%">Reset Demo</button></section></aside></div></section>
      <section class="panel-section" data-panel="lapor"><div class="panel"><h2>Buat Laporan</h2><div id="report-form-host"></div></div></section>      <section class="panel-section" data-panel="riwayat"><div class="panel"><h2>Riwayat Laporan Saya</h2><div id="report-list-host"></div><h3>Pengumuman</h3><div id="announcement-host"></div><h3>Jadwal Ronda Hari Ini</h3><div id="patrol-host"></div></div></section><section class="panel-section" data-panel="profil"><div class="panel"><h2>Profil Warga</h2><div id="profile-host"></div></div></section></section>
    </main><nav class="bottom-nav" aria-label="Navigasi mobile warga"><button class="active" data-section="peta">Peta</button><button data-section="lapor">Lapor</button><button data-section="riwayat">Riwayat</button><button data-section="profil">Profil</button></nav></div>`;
  document.querySelector("#theme").addEventListener("click", () => updateThemeButtons(toggleUiTheme()));
  document.querySelector("#logout").addEventListener("click", logout);
  document.querySelector("#reset-demo").addEventListener("click", () => { resetDemoData(); toast("Data demo telah direset.", "info"); location.reload(); });
  document.querySelectorAll("[data-section]").forEach((tab) => tab.addEventListener("click", () => {
    document.querySelectorAll("[data-section]").forEach((item) => item.classList.toggle("active", item.dataset.section === tab.dataset.section));
    document.querySelectorAll("[data-panel]").forEach((panel) => panel.classList.toggle("active", panel.dataset.panel === tab.dataset.section));
  }));
  document.querySelector("#app").querySelectorAll("#mode button").forEach((button) => button.classList.toggle("active", button.dataset.mode === getMapPreferences().mode));
  document.querySelector("#app").querySelectorAll("#theme-map button").forEach((button) => button.classList.toggle("active", button.dataset.mapTheme === getMapPreferences().theme));

  const data = getDemoData();
  const portalList = document.querySelector("#portal-list");
  data.portals.forEach((portal) => {
    const item = document.createElement("div"); item.className = "mini-item";
    const name = document.createElement("div"); name.textContent = portal.name;
    const status = document.createElement("span"); status.className = `status-badge ${portal.status === "TERBUKA" ? "status-open" : "status-closed"}`; status.textContent = portal.status;
    item.append(name, status); portalList.append(item);
  });

  const engine = new MapEngine("map");
  const markers = [];
  engine.onReady((map) => {
    clearMarkers(markers);
    addDummyGeofence(map);
    addPortalMarkers(map, data.portals, markers);
    if (data.system_settings?.showOfficersToResidents) addOfficerMarkers(map, data.officers, markers);
    addReportMarkers(map, data.reports.filter((report) => !report.sensitive), markers, "warga");
  });
  engine.init();
  document.querySelector("#mode").addEventListener("click", (event) => {
    if (!event.target.dataset.mode) return;
    engine.setMode(event.target.dataset.mode);
  });
  document.querySelector("#theme-map").addEventListener("click", (event) => {
    if (!event.target.dataset.mapTheme) return;
    const wrap = document.querySelector(".map-wrap"); wrap.classList.toggle("map-dark", event.target.dataset.mapTheme === "dark");
    engine.setTheme(event.target.dataset.mapTheme);
  });
  document.querySelector("#reset-demo")?.addEventListener("click", resetDemoData);
  initReportForm(document.querySelector("#report-form-host"), session);
  initReportList(document.querySelector("#report-list-host"), session);
  initProfileForm(document.querySelector("#profile-host"), session);
  initPortalControl(document.querySelector("#portal-list"), session);
  initAnnouncements(document.querySelector("#announcement-host"), session);
  initPatrolSchedule(document.querySelector("#patrol-host"), session);
  window.addEventListener("map-house-report", (event) => {
    const house = getDemoData().map_config.houses.find((item) => item.id === event.detail?.id);
    if (!house) return;
    document.querySelectorAll("[data-section]").forEach((item) => item.classList.toggle("active", item.dataset.section === "lapor"));
    document.querySelectorAll("[data-panel]").forEach((panel) => panel.classList.toggle("active", panel.dataset.panel === "lapor"));
    const address = document.querySelector("#report-address");
    const coordinates = document.querySelector("#report-coordinates");
    if (address) address.value = `Blok ${house.label}`;
    if (coordinates) coordinates.value = `${house.lat.toFixed(6)},${house.lng.toFixed(6)}`;
  });
}
