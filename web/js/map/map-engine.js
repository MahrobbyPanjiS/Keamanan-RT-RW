import { getCenter, getMapPreferences, MAP_THEMES, saveMapPreferences } from "./map-styles.js";
import { toast } from "../core/notifications.js";
import { getDemoData } from "../core/mock-adapter.js";
import { isPointInPolygon } from "./map-geofence.js";

export class MapEngine {
  constructor(containerId) {
    this.containerId = containerId;
    this.map = null;
    this.callbacks = [];
    this.loadingTheme = null;
    this.styleRequestId = 0;
    this.statusTimer = null;
    this.tileErrorCount = 0;
    this.officerTrails = new Map();
    this.trailsVisible = true;
    window.addEventListener("ui-theme-changed", (event) => {
      const mapTheme = getMapPreferences().theme;
      if (mapTheme === "satellite") return;
      this.setTheme(event.detail.theme === "dark" ? "dark" : "light");
    });
  }

  async init() {
    const container = document.getElementById(this.containerId);
    if (!container) return null;
    if (!window.maplibregl) {
      container.innerHTML = '<div class="map-fallback">MapLibre gagal dimuat. Periksa koneksi atau CDN.</div>';
      return null;
    }
    const preferences = getMapPreferences();
    this.map = new maplibregl.Map({
      container,
      style: (MAP_THEMES[preferences.theme] || MAP_THEMES.light).style,
      center: getCenter(),
      zoom: 15,
      minZoom: 12,
      maxZoom: 22,
      renderWorldCopies: false,
      maxPitch: 60,
      pitch: preferences.mode === "3D" ? 55 : 0,
      bearing: preferences.mode === "3D" ? -18 : 0,
    });
    this.map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "bottom-left");
    this.map.on("error", (event) => {
      if (event?.sourceId === "base" || event?.sourceId === "labels") this.showTileStatus();
    });
    this.map.on("load", () => this.attachCustomLayers(preferences.mode));
    container.closest(".map-wrap")?.classList.toggle("map-dark", preferences.theme === "dark");
    this.addMapStatusBar(container.closest(".map-wrap"));
    const wrapper = container.closest(".map-wrap");
    if (wrapper && "ResizeObserver" in window) {
      this.resizeObserver = new ResizeObserver(() => this.map?.resize());
      this.resizeObserver.observe(wrapper);
    }
    return this.map;
  }

  addMapStatusBar(wrapper) {
    if (!wrapper || wrapper.querySelector(".map-tactical-status")) return;
    const bar = document.createElement("div");
    bar.className = "map-tactical-status";
    const coords = document.createElement("span");
    coords.className = "cursor-coordinates numeric";
    coords.textContent = "Lng --, Lat --";
    const active = document.createElement("span");
    active.textContent = "Petugas aktif: 2";
    const focus = document.createElement("button");
    focus.type = "button";
    focus.textContent = "Fokus Area";
    focus.addEventListener("click", () => this.fitBounds([[106.812, -6.203], [106.821, -6.197]]));
    bar.append(coords, active, focus);
    wrapper.append(bar);
    this.map.on("mousemove", (event) => {
      coords.textContent = `Lng ${event.lngLat.lng.toFixed(6)}, Lat ${event.lngLat.lat.toFixed(6)}`;
    });
  }

  showTileStatus() {
    this.tileErrorCount += 1;
    if (this.statusTimer) return;
    const wrap = document.querySelector(".map-wrap");
    if (!wrap) return;
    let pill = wrap.querySelector(".tile-status-pill");
    if (!pill) {
      pill = document.createElement("div");
      pill.className = "tile-status-pill";
      pill.innerHTML = '<span>Koneksi peta terbatas · Menampilkan mode aman</span><button type="button" data-grid="retry">Coba Lagi</button><button type="button" data-grid="grid">Mode Grid</button>';
      wrap.append(pill);
      pill.querySelector('[data-grid="retry"]').addEventListener("click", () => this.setTheme(getMapPreferences().theme));
      pill.querySelector('[data-grid="grid"]').addEventListener("click", () => this.enableGridFallback());
    }
    this.statusTimer = setTimeout(() => { this.statusTimer = null; }, 15000);
  }

  clearTileStatus() {
    document.querySelector(".map-wrap .tile-status-pill")?.remove();
  }

  enableGridFallback() {
    document.querySelector(".map-wrap")?.classList.add("grid-fallback");
  }

  onReady(callback) {
    this.callbacks.push(callback);
  }

  attachCustomLayers(mode) {
    this.addBuildings();
    this.callbacks.forEach((callback) => callback(this.map));
    this.applyMode(mode);
  }

  addBuildings() {
    if (this.map.getSource("dummy-buildings")) return;
    const center = getCenter();
    const blocks = [
      [-0.0007, -0.0008], [0.0001, -0.0008], [0.0009, -0.0006],
      [-0.0007, 0.0002], [0.0001, 0.0003], [0.0009, 0.0002],
    ];
    const features = blocks.map(([dy, dx], index) => {
      const x = center[0] + dx;
      const y = center[1] + dy;
      return {
        type: "Feature",
        properties: { height: 16 + (index % 3) * 8 },
        geometry: {
          type: "Polygon",
          coordinates: [[[x - 0.00022, y - 0.00018], [x + 0.00022, y - 0.00018], [x + 0.00022, y + 0.00018], [x - 0.00022, y + 0.00018], [x - 0.00022, y - 0.00018]]],
        },
      };
    });
    this.map.addSource("dummy-buildings", { type: "geojson", data: { type: "FeatureCollection", features } });
    this.map.addLayer({
      id: "dummy-buildings-3d",
      type: "fill-extrusion",
      source: "dummy-buildings",
      paint: { "fill-extrusion-color": "#80918b", "fill-extrusion-height": ["get", "height"], "fill-extrusion-opacity": 0.72 },
    });
  }

  applyMode(mode) {
    const next = mode === "3D" ? "3D" : "2D";
    this.map.easeTo({
      pitch: next === "3D" ? 55 : 0,
      bearing: next === "3D" ? -18 : 0,
      duration: 800,
    });
    const extrusion = this.map.getLayer("dummy-buildings-3d");
    if (extrusion) this.map.setLayoutProperty("dummy-buildings-3d", "visibility", next === "3D" ? "visible" : "none");
    const houseExtrusion = this.map.getLayer("houses-3d");
    if (houseExtrusion) this.map.setLayoutProperty("houses-3d", "visibility", next === "3D" ? "visible" : "none");
    const prefs = getMapPreferences();
    saveMapPreferences(prefs.theme, next);
  }

  setTheme(theme) {
    if (!MAP_THEMES[theme]) return;
    const requestId = ++this.styleRequestId;
    this.loadingTheme = theme;
    const prefs = getMapPreferences();
    const camera = {
      center: this.map.getCenter().toArray(),
      zoom: this.map.getZoom(),
      pitch: this.map.getPitch(),
      bearing: this.map.getBearing(),
    };
    saveMapPreferences(theme, prefs.mode);
    document.querySelectorAll("[data-map-theme]").forEach((button) => {
      button.classList.toggle("is-loading", button.dataset.mapTheme === theme);
      button.setAttribute("aria-busy", button.dataset.mapTheme === theme ? "true" : "false");
    });
    this.map.setStyle(MAP_THEMES[theme].style);
    this.map.once("style.load", () => {
      if (requestId !== this.styleRequestId) return;
      this.map.jumpTo(camera);
      this.attachCustomLayers(prefs.mode);
      this.loadingTheme = null;
      this.clearTileStatus();
      document.querySelectorAll("[data-map-theme]").forEach((button) => {
        button.classList.remove("is-loading");
        button.setAttribute("aria-busy", "false");
      });
      document.querySelector(".map-wrap")?.classList.toggle("map-dark", theme === "dark");
    });
  }

  setMode(mode) {
    this.applyMode(mode);
  }

  fitBounds(bounds) {
    this.map.fitBounds(bounds, { padding: 54, duration: 700 });
  }

  setTrailsVisible(visible) {
    this.trailsVisible = Boolean(visible);
    this.officerTrails.forEach((_, officerId) => {
      if (this.map.getLayer(`trail-${officerId}`)) {
        this.map.setLayoutProperty(`trail-${officerId}`, "visibility", visible ? "visible" : "none");
      }
    });
  }

  updateOfficerTrail(officerId, point) {
    if (!this.trailsVisible) return;
    const trail = this.officerTrails.get(officerId) || [];
    trail.push([point.lng, point.lat]);
    if (trail.length > 25) trail.shift();
    this.officerTrails.set(officerId, trail);
    const sourceId = `trail-${officerId}`;
    const data = { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: trail } };
    if (this.map.getSource(sourceId)) this.map.getSource(sourceId).setData(data);
    else {
      this.map.addSource(sourceId, { type: "geojson", data });
      this.map.addLayer({
        id: sourceId,
        type: "line",
        source: sourceId,
        paint: { "line-color": "#356b82", "line-width": 2, "line-dasharray": [2, 2] },
      });
    }
  }

  checkGeofence(point) {
    const polygon = getDemoData().map_config?.geofence?.vertices || [];
    if (polygon.length < 3) return true;
    const inside = isPointInPolygon({ lng: point.lng, lat: point.lat }, polygon.map((item) => [item[0], item[1]]));
    let banner = document.querySelector(".geofence-warning");
    if (!inside) {
      if (!banner) {
        banner = document.createElement("div");
        banner.className = "geofence-warning";
        banner.textContent = "PERINGATAN GEOFENCE";
        document.querySelector(".map-wrap")?.append(banner);
      }
    } else banner?.remove();
    return inside;
  }
}
