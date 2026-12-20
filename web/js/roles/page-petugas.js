import { guardRole, logout } from "../core/auth.js";
import { applyUiTheme, toggleUiTheme, updateThemeButtons } from "../core/theme.js";
import { resetDemoData, getDemoData, broadcastRealtime } from "../core/mock-adapter.js";
import { MapEngine } from "../map/map-engine.js";
import { getMapPreferences } from "../map/map-styles.js";
import { addPortalMarkers, addOfficerMarkers, addReportMarkers, clearMarkers } from "../map/map-markers.js";
import { addDummyGeofence } from "../map/map-geofence.js";
import { updateNearestRoute } from "../map/map-routing.js";
import { GpsTracker } from "../map/gps-tracker.js";
import { toast } from "../core/notifications.js";
import { initPortalControl } from "../modules/portal-control.js";
import { initReportList } from "../modules/report-list.js";
import { initResidentRegistration } from "../modules/register-resident.js";
import { initProfileForm } from "../modules/profile-form.js";
import { initGuestbook } from "../modules/guestbook.js";
import { initPatrolSchedule } from "../modules/patrol-schedule.js";
import { initAnnouncements } from "../modules/announcements.js";

const session = guardRole("keamanan");
if (session) {
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(() => {});
  applyUiTheme(localStorage.getItem("rt_rw_ui_theme") || "light");
  updateThemeButtons(localStorage.getItem("rt_rw_ui_theme") || "light");
  document.querySelector("#app").innerHTML = `
    <div class="app-shell"><header class="topbar"><div class="brand"><span class="brand-mark">P</span>Operasi Petugas</div><div class="topbar-actions"><button id="theme" class="btn btn-icon" aria-label="Tema">◐</button><button id="logout" class="btn">Keluar</button></div></header>
    <main class="dashboard"><nav class="role-nav"><button class="nav-tab active" data-section="peta">Peta</button><button class="nav-tab" data-section="portal">Portal</button><button class="nav-tab" data-section="aduan">Aduan</button><button class="nav-tab" data-section="daftar">Daftar</button><button class="nav-tab" data-section="profil">Profil</button></nav>
      <section class="dashboard-content"><section class="panel-section active" data-panel="peta"><div class="page-heading"><div><h1>Petugas Fiktif A</h1><p>Peta realtime & kontrol lapangan</p></div><span class="role-chip">PETUGAS</span></div>
      <div class="map-and-panels">      <div class="map-wrap"><div id="map" class="map-canvas"></div><div class="map-controls"><div class="map-control-group mode-group" id="mode"><button data-mode="2D">2D</button><button data-mode="3D">3D</button></div><div class="map-control-group" id="theme-map"><button data-map-theme="light">Terang</button><button data-map-theme="dark">Gelap</button><button data-map-theme="satellite">Satelit</button></div></div></div>
      <aside class="side-stack"><section class="panel gps-panel"><b>GPS Petugas</b><div id="gps-status" class="status-badge">TERPUTUS</div><button id="gps-sim" class="btn btn-primary">Mulai Simulasi Patroli</button><button id="gps-native" class="btn">Hubungkan GPS HP</button><div id="gps-coordinates" class="numeric">Lat -- · Lng --</div><div id="gps-accuracy" class="numeric">Akurasi: -- m</div><div id="gps-updated" class="numeric">Update: --</div></section><section class="panel"><b>Jarak Haversine</b><div id="distance" class="numeric">Menghitung…</div></section><section class="panel"><button id="reset-demo" class="btn" style="width:100%">Reset Demo</button></section></aside></div></section>
      <section class="panel-section" data-panel="portal"><div class="panel"><h2>Portal & Operasional Pos</h2><div class="sub-tabs"><button data-pos="portal" class="active">Kontrol Portal</button><button data-pos="guest">Buku Tamu</button><button data-pos="patrol">Patroli</button></div><div data-pos-panel="portal" id="portal-host"></div><div data-pos-panel="guest" hidden id="guest-host"></div><div data-pos-panel="patrol" hidden id="patrol-host"></div></div></section><section class="panel-section" data-panel="aduan"><div class="panel"><h2>Aduan</h2><div id="report-list-host"></div></div></section><section class="panel-section" data-panel="daftar"><div class="panel"><h2>Pendaftaran Warga</h2><div id="resident-host"></div></div></section><section class="panel-section" data-panel="profil"><div class="panel"><h2>Profil & Pengumuman Petugas</h2><div id="profile-host"></div><div id="announcement-host"></div></div></section></section>
    </main><nav class="bottom-nav" aria-label="Navigasi mobile petugas"><button class="active" data-section="peta">Peta</button><button data-section="portal">Portal</button><button data-section="aduan">Aduan</button><button data-section="daftar">Daftar</button><button data-section="profil">Profil</button></nav></div>`;

  document.querySelector("#theme").addEventListener("click", () => updateThemeButtons(toggleUiTheme()));
  document.querySelector("#logout").addEventListener("click", logout);
  document.querySelector("#reset-demo").addEventListener("click", () => { resetDemoData(); toastReset(); location.reload(); });
  const toastReset = () => toast("Data demo telah direset.", "info");
  document.querySelector("#app").querySelectorAll("#mode button").forEach((button) => button.classList.toggle("active", button.dataset.mode === getMapPreferences().mode));
  document.querySelector("#app").querySelectorAll("#theme-map button").forEach((button) => button.classList.toggle("active", button.dataset.mapTheme === getMapPreferences().theme));

  const data = getDemoData();
  const engine = new MapEngine("map");
  const markers = [];
  let currentPosition = { lat: data.officers[0].lat, lng: data.officers[0].lng };

  engine.onReady((map) => {
    clearMarkers(markers);
    addDummyGeofence(map);
    addPortalMarkers(map, data.portals, markers);
    addOfficerMarkers(map, data.officers, markers);
    addReportMarkers(map, data.reports, markers, "keamanan");
    const report = data.reports.find((item) => item.urgency === "SOS") || data.reports[0];
    const route = updateNearestRoute(map, data.officers, report);
    document.querySelector("#distance").textContent = route.text;
  });
  engine.init();

  document.querySelector("#mode").addEventListener("click", (event) => {
    if (event.target.dataset.mode) engine.setMode(event.target.dataset.mode);
  });
  document.querySelector("#theme-map").addEventListener("click", (event) => {
    if (!event.target.dataset.mapTheme) return;
    document.querySelector(".map-wrap").classList.toggle("map-dark", event.target.dataset.mapTheme === "dark");
    engine.setTheme(event.target.dataset.mapTheme);
  });

  const tracker = new GpsTracker((position) => {
    currentPosition = position;
    data.officers[0].lat = position.lat;
    data.officers[0].lng = position.lng;
    engine.checkGeofence(position);
    broadcastRealtime("OFFICER_LOCATION_UPDATED", { id: data.officers[0].id, lat: position.lat, lng: position.lng, mode: position.mode || "LIVE" });
    if (engine.map) {
      const officerMarker = markers.find((marker) => marker._officerId === "off-1");
      if (officerMarker) officerMarker.setLngLat([position.lng, position.lat]);
      const report = data.reports.find((item) => item.urgency === "SOS") || data.reports[0];
      const route = updateNearestRoute(engine.map, data.officers, report);
      document.querySelector("#distance").textContent = route.text;
    }
    document.querySelector("#gps-coordinates").textContent = `Lat ${position.lat.toFixed(6)} · Lng ${position.lng.toFixed(6)}`;
    document.querySelector("#gps-accuracy").textContent = `Akurasi: ${Number(position.accuracy || 0).toFixed(1)} m`;
    document.querySelector("#gps-updated").textContent = `Update: ${position.timestamp ? new Date(position.timestamp).toLocaleTimeString("id-ID") : "-"}`;
  }, (status) => { document.querySelector("#gps-status").textContent = status; });

  document.querySelector("#gps-sim").addEventListener("click", () => {
    tracker.startSimulation(currentPosition);
  });
  document.querySelector("#gps-native").addEventListener("click", () => tracker.startNative());
  document.querySelectorAll("[data-section]").forEach((tab) => tab.addEventListener("click", () => {
    document.querySelectorAll("[data-section]").forEach((item) => item.classList.toggle("active", item.dataset.section === tab.dataset.section));
    document.querySelectorAll("[data-panel]").forEach((panel) => panel.classList.toggle("active", panel.dataset.panel === tab.dataset.section));
  }));
  initPortalControl(document.querySelector("#portal-host"), session);
  initGuestbook(document.querySelector("#guest-host"), session);
  initPatrolSchedule(document.querySelector("#patrol-host"), session);
  initAnnouncements(document.querySelector("#announcement-host"), session);
  document.querySelectorAll("[data-pos]").forEach((tab) => tab.addEventListener("click", () => {
    document.querySelectorAll("[data-pos]").forEach((item) => item.classList.toggle("active", item === tab));
    document.querySelectorAll("[data-pos-panel]").forEach((panel) => panel.hidden = panel.dataset.posPanel !== tab.dataset.pos);
  }));
  initReportList(document.querySelector("#report-list-host"), session);
  initResidentRegistration(document.querySelector("#resident-host"), session);
  initProfileForm(document.querySelector("#profile-host"), session);
}
