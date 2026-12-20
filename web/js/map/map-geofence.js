import { getDemoData } from "../core/mock-adapter.js";

export function isPointInPolygon(point, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i][0], yi = polygon[i][1];
    const xj = polygon[j][0], yj = polygon[j][1];
    const intersect = ((yi > point.lat) !== (yj > point.lat)) && (point.lng < (xj - xi) * (point.lat - yi) / ((yj - yi) || 1e-12) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

export function addDummyGeofence(map) {
  const data = getDemoData();
  const config = data.map_config?.geofence;
  if (!config?.visible) return;
  if (map.getSource("dummy-geofence")) return;
  const ring = [...config.vertices.map((point) => [Number(point[0]), Number(point[1])])];
  if (ring.length) ring.push(ring[0]);
  map.addSource("dummy-geofence", {
    type: "geojson",
    data: { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [ring] } },
  });
  map.addLayer({
    id: "dummy-geofence-fill",
    type: "fill",
    source: "dummy-geofence",
    paint: { "fill-color": config.color || "#40a688", "fill-opacity": Number(config.fillOpacity ?? 0.12) },
  });
  map.addLayer({
    id: "dummy-geofence-line",
    type: "line",
    source: "dummy-geofence",
    paint: { "line-color": config.color || "#40a688", "line-width": 2, "line-dasharray": [2, 2] },
  });
}
