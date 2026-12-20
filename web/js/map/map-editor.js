import { getDemoData, saveDemoData } from "../core/mock-adapter.js";
import { toast } from "../core/notifications.js";
import { latLngToLngLat, lngLatToLatLng } from "../core/config.js";

export { latLngToLngLat, lngLatToLatLng };

function polygonFromHouse(house) {
  const metersPerDegreeLat = 111320;
  const metersPerDegreeLng = 111320 * Math.cos(house.lat * Math.PI / 180);
  const angle = (house.rotation || 0) * Math.PI / 180;
  const halfW = (house.width || 8) / 2 / metersPerDegreeLng;
  const halfL = (house.length || 10) / 2 / metersPerDegreeLat;
  return [[-halfW, -halfL], [halfW, -halfL], [halfW, halfL], [-halfW, halfL], [-halfW, -halfL]].map(([x, y]) => {
    const rx = x * Math.cos(angle) - y * Math.sin(angle);
    const ry = x * Math.sin(angle) + y * Math.cos(angle);
    return [house.lng + rx, house.lat + ry];
  });
}

export class MapEditor {
  constructor(map, role = "rw") {
    this.map = map;
    this.role = role;
    this.clickHandler = null;
    this.drawing = false;
    this.drawVertices = [];
    this.vertexMarkers = [];
    this.houseMarkers = [];
    this.portalMarkers = [];
  }

  setMap(map) {
    this.map = map;
    this.render();
  }

  persist(updater) {
    const data = getDemoData();
    updater(data);
    saveDemoData(data);
    this.render();
  }

  render() {
    if (!this.map) return;
    this.renderGeofence();
    this.renderHouses();
    this.renderPortals();
  }

  renderPortals() {
    this.portalMarkers.forEach((marker) => marker.remove());
    this.portalMarkers = [];
    const portals = getDemoData().portals || [];
    portals.forEach((portal) => {
      if (!Number.isFinite(Number(portal.lat)) || !Number.isFinite(Number(portal.lng))) return;
      const element = document.createElement("div");
      element.className = "marker-pin";
      element.textContent = portal.code || "Portal";
      const popupContent = document.createElement("div");
      const strong = document.createElement("strong");
      strong.textContent = portal.name || "";
      popupContent.append(strong, document.createElement("br"), document.createTextNode(portal.status || ""));
      const marker = new maplibregl.Marker({ element }).setLngLat([portal.lng, portal.lat]).setPopup(new maplibregl.Popup({ offset: 20 }).setDOMContent(popupContent)).addTo(this.map);
      this.portalMarkers.push(marker);
    });
  }

  renderGeofence() {
    const data = getDemoData();
    const config = data.map_config.geofence;
    this.vertexMarkers.forEach((marker) => marker.remove());
    this.vertexMarkers = [];
    if (!config.visible || config.vertices.length < 3) return;
    const ring = config.vertices.map((point) => [Number(point[0]), Number(point[1])]);
    ring.push(ring[0]);
    const geojson = { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [ring] } };
    if (this.map.getSource("editor-geofence")) this.map.getSource("editor-geofence").setData(geojson);
    else {
      this.map.addSource("editor-geofence", { type: "geojson", data: geojson });
      this.map.addLayer({ id: "editor-geofence-fill", type: "fill", source: "editor-geofence", paint: { "fill-color": config.color || "#40a688", "fill-opacity": Number(config.fillOpacity ?? 0.12) } });
      this.map.addLayer({ id: "editor-geofence-line", type: "line", source: "editor-geofence", paint: { "line-color": config.color || "#40a688", "line-width": 2 } });
    }
    if (this.map.getLayer("editor-geofence-fill")) {
      this.map.setPaintProperty("editor-geofence-fill", "fill-color", config.color || "#40a688");
      this.map.setPaintProperty("editor-geofence-fill", "fill-opacity", Number(config.fillOpacity ?? 0.12));
      this.map.setPaintProperty("editor-geofence-line", "line-color", config.color || "#40a688");
    }
    if (!this.drawing) {
      config.vertices.forEach((point, index) => {
        const element = document.createElement("div");
        element.className = "marker-pin";
        element.textContent = String(index + 1);
        const marker = new maplibregl.Marker({ element, draggable: true }).setLngLat([Number(point[0]), Number(point[1])]).addTo(this.map);
        marker.on("drag", () => {
          const position = marker.getLngLat();
          config.vertices[index] = latLngToLngLat(position.lat, position.lng);
          const ring = config.vertices.map((vertex) => [Number(vertex[0]), Number(vertex[1])]);
          ring.push(ring[0]);
          if (this.map.getSource("editor-geofence")) this.map.getSource("editor-geofence").setData({ type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [ring] } });
        });
        marker.on("dragend", () => {
          const position = marker.getLngLat();
          config.vertices[index] = latLngToLngLat(position.lat, position.lng);
          const current = getDemoData();
          current.map_config.geofence.vertices[index] = latLngToLngLat(position.lat, position.lng);
          saveDemoData(current);
          this.renderGeofence();
        });
        this.vertexMarkers.push(marker);
      });
    }
  }

  renderHouses() {
    const data = getDemoData();
    const houses = data.map_config.houses || [];
    this.houseMarkers.forEach((marker) => marker.remove());
    this.houseMarkers = [];
    if (!houses.length) return;
    const features = houses.map((house) => ({
      type: "Feature",
      properties: { height: Number(house.height || 4.5), label: house.label },
      geometry: { type: "Polygon", coordinates: [polygonFromHouse(house)] },
    }));
    const geojson = { type: "FeatureCollection", features };
    if (this.map.getSource("houses")) this.map.getSource("houses").setData(geojson);
    else {
      this.map.addSource("houses", { type: "geojson", data: geojson });
      this.map.addLayer({ id: "houses-fill", type: "fill", source: "houses", paint: { "fill-color": "#d7b56d", "fill-opacity": 0.42, "fill-outline-color": "#80622f" } });
      this.map.addLayer({ id: "houses-3d", type: "fill-extrusion", source: "houses", paint: { "fill-extrusion-color": "#d7b56d", "fill-extrusion-height": ["get", "height"], "fill-extrusion-opacity": 0.82 }, layout: { visibility: localStorage.getItem("rt_rw_map_mode") === "3D" ? "visible" : "none" } });
    }
    this.map.on("click", "houses-fill", (event) => {
      const label = event.features?.[0]?.properties?.label;
      const house = houses.find((item) => item.label === label);
      if (!house) return;
      const popup = document.createElement("div");
      const title = document.createElement("strong"); title.textContent = house.label;
      const details = document.createElement("div"); details.textContent = `${house.unit_rt || "-"} · ${house.lat.toFixed(6)}, ${house.lng.toFixed(6)} · ${house.status || "-"}`;
      popup.append(title, details);
      const action = document.createElement("button"); action.className = "btn";
      if (["rw", "rt"].includes(this.role)) {
        action.textContent = "Edit Rumah";
        action.addEventListener("click", () => window.dispatchEvent(new CustomEvent("map-house-edit", { detail: { id: house.id } })));
      } else {
        action.textContent = "Lapor Lokasi Ini";
        action.addEventListener("click", () => window.dispatchEvent(new CustomEvent("map-house-report", { detail: { id: house.id } })));
      }
      popup.append(action);
      new maplibregl.Popup({ offset: 12 }).setLngLat(event.lngLat).setDOMContent(popup).addTo(this.map);
    });
    if (localStorage.getItem("rt_rw_house_labels") !== "false") {
      houses.forEach((house) => {
        const element = document.createElement("div");
        element.className = "distance-label";
        element.textContent = house.label;
        const popup = new maplibregl.Popup({ offset: 12 }).setHTML(`<strong>${house.label}</strong><br>${house.unit_rt || "-"}<br>${house.lat.toFixed(6)}, ${house.lng.toFixed(6)}<br>${house.status || "-"}`);
        const marker = new maplibregl.Marker({ element, draggable: ["rw", "rt"].includes(this.role) }).setLngLat([house.lng, house.lat]).setPopup(popup).addTo(this.map);
        marker.on("dragend", () => {
          const position = marker.getLngLat();
          const data = getDemoData();
          const target = data.map_config.houses.find((item) => item.id === house.id);
          if (target) { target.lat = position.lat; target.lng = position.lng; saveDemoData(data); this.renderHouses(); }
        });
        this.houseMarkers.push(marker);
      });
    }
  }

  startGeofenceDrawing(onChange) {
    this.drawing = true;
    this.drawVertices = [];
    this.clearVertexMarkers();
    this.setClickHandler((event) => {
      this.drawVertices.push([event.lngLat.lng, event.lngLat.lat]);
      onChange?.(this.drawVertices);
      this.addVertexMarker(event.lngLat.lng, event.lngLat.lat);
      this.previewGeofence();
    });
  }

  previewGeofence() {
    if (this.drawVertices.length < 1) return;
    const coordinates = this.drawVertices.map((point) => [Number(point[0]), Number(point[1])]);
    if (coordinates.length > 2) coordinates.push(coordinates[0]);
    const data = { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates } };
    if (this.map.getSource("geofence-drawing")) this.map.getSource("geofence-drawing").setData(data);
    else {
      this.map.addSource("geofence-drawing", { type: "geojson", data });
      this.map.addLayer({ id: "geofence-drawing-line", type: "line", source: "geofence-drawing", paint: { "line-color": "#356b82", "line-width": 3 } }, "editor-geofence-fill");
    }
  }

  undoGeofencePoint() {
    this.drawVertices.pop();
    const marker = this.vertexMarkers.pop();
    marker?.remove();
    this.previewGeofence();
  }

  cancelGeofenceDrawing() {
    this.clearClickHandler();
    this.drawing = false;
    this.drawVertices = [];
    this.clearVertexMarkers();
    if (this.map.getLayer("geofence-drawing-line")) this.map.removeLayer("geofence-drawing-line");
    if (this.map.getSource("geofence-drawing")) this.map.removeSource("geofence-drawing");
  }

  finishGeofence(name, color, fillOpacity, visible = true) {
    if (this.drawVertices.length < 3) return false;
    this.persist((data) => {
      data.map_config.geofence = { name, color, fillOpacity, visible, vertices: this.drawVertices.map((point) => [Number(point[0]), Number(point[1])]) };
    });
    this.clearClickHandler();
    this.drawing = false;
    this.clearVertexMarkers();
    if (this.map.getLayer("geofence-drawing-line")) this.map.removeLayer("geofence-drawing-line");
    if (this.map.getSource("geofence-drawing")) this.map.removeSource("geofence-drawing");
    toast("Batas wilayah disimpan.", "info");
    return true;
  }

  resetGeofence() {
    this.persist((data) => {
      data.map_config.geofence.vertices = [[106.812, -6.197], [106.820, -6.197], [106.821, -6.203], [106.811, -6.203]];
    });
  }

  fitGeofence() {
    const vertices = getDemoData().map_config.geofence.vertices;
    if (!vertices.length) return;
    const lngs = vertices.map((point) => point[0]);
    const lats = vertices.map((point) => point[1]);
    this.map.fitBounds([[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]], { padding: 50, duration: 700 });
  }

  addVertexMarker(lng, lat) {
    const element = document.createElement("div");
    element.className = "marker-pin";
    element.textContent = `#${this.vertexMarkers.length + 1}`;
    const marker = new maplibregl.Marker({ element, draggable: true }).setLngLat([lng, lat]).addTo(this.map);
    marker.on("dragend", () => {
      const point = marker.getLngLat();
      const index = this.vertexMarkers.indexOf(marker);
      if (index >= 0 && this.drawVertices[index]) this.drawVertices[index] = [point.lng, point.lat];
      this.previewGeofence();
    });
    this.vertexMarkers.push(marker);
  }

  clearVertexMarkers() {
    this.vertexMarkers.forEach((marker) => marker.remove());
    this.vertexMarkers = [];
  }

  setClickHandler(handler) {
    this.clearClickHandler();
    this.clickHandler = (event) => handler(event);
    this.map.on("click", this.clickHandler);
  }

  clearClickHandler() {
    if (this.clickHandler) this.map.off("click", this.clickHandler);
    this.clickHandler = null;
  }

  pickPoint(onPick) {
    this.setClickHandler((event) => {
      onPick(event.lngLat.lng, event.lngLat.lat);
      this.clearClickHandler();
    });
  }

  startHouseAdd(onPick) {
    this.pickPoint(onPick);
  }

  generateHouses(params, start, end) {
    const count = params.numbers.length;
    if (!start || !end || count < 1) return;
    const dx = end.lng - start.lng;
    const dy = end.lat - start.lat;
    const length = Math.sqrt(dx * dx + dy * dy);
    const angle = Math.atan2(dy, dx) * 180 / Math.PI;
    const spacing = (params.spacing || 12) / 111320;
    const perpendicular = angle + 90;
    const centerLng = (start.lng + end.lng) / 2;
    const centerLat = (start.lat + end.lat) / 2;
    const houses = params.numbers.map((number, index) => {
      const offset = (index - (count - 1) / 2) * spacing;
      const rad = perpendicular * Math.PI / 180;
      const lng = centerLng + Math.cos(rad) * offset;
      const lat = centerLat + Math.sin(rad) * offset;
      const label = `${params.block}${number}`;
      return { id: `house-${label}-${Date.now()}`, block: params.block, number: String(number), label, unit_rt: params.unitRt, lat, lng, width: params.width, length: params.length, rotation: angle, height: params.height, status: "Terisi" };
    });
    this.persist((data) => { data.map_config.houses = [...(data.map_config.houses || []), ...houses]; });
    toast(`${houses.length} rumah ditambahkan.`, "info");
  }

  exportJson() {
    const data = getDemoData();
    return JSON.stringify({ geofence: data.map_config.geofence, portals: data.portals, houses: data.map_config.houses }, null, 2);
  }

  importJson(json) {
    try {
      const parsed = JSON.parse(json);
      if (!parsed.geofence || !Array.isArray(parsed.portals) || !Array.isArray(parsed.houses)) return false;
      this.persist((data) => {
        data.map_config.geofence = parsed.geofence;
        data.portals = parsed.portals;
        data.map_config.houses = parsed.houses;
      });
      return true;
    } catch { return false; }
  }
}
