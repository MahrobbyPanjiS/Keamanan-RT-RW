import { escapeHtml } from "../core/ui-helpers.js";

export function animateMarker(marker, target, duration = 700) {
  if (!marker) return;
  const start = marker.getLngLat();
  const started = performance.now();
  const frame = (now) => {
    const progress = Math.min(1, (now - started) / duration);
    const eased = 1 - (1 - progress) ** 3;
    marker.setLngLat([start.lng + (target.lng - start.lng) * eased, start.lat + (target.lat - start.lat) * eased]);
    if (progress < 1) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

export function markerElement(label, kind) {
  const element = document.createElement("div");
  element.className = "custom-marker";
  const pin = document.createElement("div");
  pin.className = `marker-pin ${kind}`;
  pin.textContent = label;
  element.append(pin);
  return element;
}

export function clearMarkers(markers) {
  markers.forEach((marker) => marker.remove());
  markers.length = 0;
}

export function addPortalMarkers(map, portals, markers) {
  portals.forEach((portal) => {
    const kind = portal.status === "TERBUKA" ? "portal-open" : "portal-closed";
    const element = markerElement(portal.code || portal.name, kind);
    element.title = `${portal.name}: ${portal.status}`;
    const popup = new maplibregl.Popup({ offset: 20 }).setHTML(`<strong>${escapeHtml(portal.name)}</strong><br>${escapeHtml(portal.status)}`);
    markers.push(new maplibregl.Marker({ element }).setLngLat([portal.lng, portal.lat]).setPopup(popup).addTo(map));
  });
}

export function addOfficerMarkers(map, officers, markers) {
  officers.forEach((officer) => {
    const element = markerElement(officer.name.split(" ").pop().charAt(0), "officer");
    element.title = `${officer.name}: ${officer.status}`;
    const popup = new maplibregl.Popup({ offset: 20 }).setHTML(`<strong>${escapeHtml(officer.name)}</strong><br>${escapeHtml(officer.status)}`);
    const marker = new maplibregl.Marker({ element }).setLngLat([officer.lng, officer.lat]).setPopup(popup).addTo(map);
    marker._officerId = officer.id;
    markers.push(marker);
  });
}

export function addReportMarkers(map, reports, markers, role) {
  reports.filter((report) => !report.sensitive || ["keamanan", "rt", "rw"].includes(role)).forEach((report) => {
    const element = markerElement(report.urgency === "SOS" ? "!" : "•", report.urgency === "SOS" ? "report-sos" : "");
    element.title = `${report.id}: ${report.category}`;
    const popup = new maplibregl.Popup({ offset: 20 }).setHTML(`<strong>${escapeHtml(report.id)}</strong><br>${escapeHtml(report.category)}<br>${escapeHtml(report.urgency)}`);
    markers.push(new maplibregl.Marker({ element }).setLngLat([report.lng, report.lat]).setPopup(popup).addTo(map));
  });
}
