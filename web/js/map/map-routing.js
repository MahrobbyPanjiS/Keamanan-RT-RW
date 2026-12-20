export function haversineMeters(a, b) {
  const radius = 6371000;
  const toRad = (value) => value * Math.PI / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * radius * Math.asin(Math.sqrt(h));
}

export function nearestOfficer(officers, report) {
  if (!officers.length) return null;
  return officers.map((officer) => ({ officer, distance: haversineMeters({ lat: officer.lat, lng: officer.lng }, { lat: report.lat, lng: report.lng }) })).sort((a, b) => a.distance - b.distance)[0];
}

export function updateNearestRoute(map, officers, report) {
  const nearest = nearestOfficer(officers, report);
  if (!nearest) return { text: "Tidak ada petugas aktif", nearest: null };
  const coords = [[nearest.officer.lng, nearest.officer.lat], [report.lng, report.lat]];
  if (map.getSource("nearest-route")) map.getSource("nearest-route").setData({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: coords } });
  else {
    map.addSource("nearest-route", { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: coords } } });
    map.addLayer({ id: "nearest-route-line", type: "line", source: "nearest-route", paint: { "line-color": "#d86b20", "line-width": 3, "line-dasharray": [2, 2] } });
  }
  return { text: `${Math.round(nearest.distance)} m dari ${nearest.officer.name}`, nearest };
}
