import { STORAGE_KEYS } from "./config.js";

const seedData = {
  accounts: [
    { id: "usr-warga", username: "warga.demo", password: "demo", role: "warga", name: "Warga Demo", rt: "RT 01", rw: "RW 01" },
    { id: "usr-petugas", username: "petugas.demo", password: "demo", role: "keamanan", name: "Petugas Demo", rt: "RT 01", rw: "RW 01" },
    { id: "usr-rt", username: "rt.demo", password: "demo", role: "rt", name: "Ketua RT Demo", rt: "RT 01", rw: "RW 01" },
    { id: "usr-rw", username: "rw.demo", password: "demo", role: "rw", name: "Ketua RW Demo", rt: "Semua", rw: "RW 01" },
  ],
  residents: [
    { id: "res-1", nama_lengkap: "Warga Fiktif 1", no_hp: "081200000001", alamat: "Blok A01 No 01", unit_rt: "RT 01", status_hunian: "PEMILIK", status_verifikasi: "TERVERIFIKASI" },
    { id: "res-2", nama_lengkap: "Warga Fiktif 2", no_hp: "081200000002", alamat: "Blok B02 No 07", unit_rt: "RT 02", status_hunian: "KONTRAK", status_verifikasi: "MENUNGGU_VERIFIKASI" },
  ],
  portals: [
    { id: "portal-utara", code: "P-01", name: "Portal Utama Utara", unit_rt: "RT 01", status: "TERBUKA", lat: -6.1988, lng: 106.8161 },
    { id: "portal-selatan", code: "P-02", name: "Portal Selatan", unit_rt: "RT 02", status: "TERTUTUP", lat: -6.2021, lng: 106.8174 },
  ],
  map_config: {
    geofence: {
      name: "RW 01 Perumahan Demo",
      visible: true,
      color: "#40a688",
      fillOpacity: 0.12,
      vertices: [[106.812, -6.197], [106.820, -6.197], [106.821, -6.203], [106.811, -6.203]],
    },
    houses: [
      { id: "house-A1", block: "A", number: "1", label: "A1", unit_rt: "RT 01", lat: -6.1992, lng: 106.8150, width: 8, length: 10, rotation: 0, height: 4.5, status: "Terisi" },
      { id: "house-A2", block: "A", number: "2", label: "A2", unit_rt: "RT 01", lat: -6.1992, lng: 106.81525, width: 8, length: 10, rotation: 0, height: 4.5, status: "Terisi" },
    ],
  },
  system_settings: { showOfficersToResidents: false },
  officers: [
    { id: "off-1", name: "Petugas Fiktif A", status: "PATROLI", lat: -6.1998, lng: 106.8155, updated_at: "2026-12-20T03:00:00Z" },
    { id: "off-2", name: "Petugas Fiktif B", status: "ONLINE", lat: -6.2011, lng: 106.8181, updated_at: "2026-12-20T03:01:00Z" },
  ],
  reports: [
    { id: "LAP-26001", owner_id: "usr-warga", category: "OTK", title: "Orang tak dikenal", description: "Aktivitas mencurigakan di area fiktif.", urgency: "SEDANG", status: "MENUNGGU", lat: -6.2004, lng: 106.8168, sensitive: false, created_at: "2026-12-20T02:45:00Z", updates: [] },
    { id: "SOS-26002", owner_id: "usr-warga", category: "DARURAT_MEDIS_KEBAKARAN", title: "Simulasi SOS", description: "Laporan simulasi darurat untuk pengujian.", urgency: "SOS", status: "DITANGANI", lat: -6.2015, lng: 106.8159, sensitive: false, created_at: "2026-12-20T03:05:00Z", updates: [] },
    { id: "SEN-26003", owner_id: "usr-warga", assigned_roles: ["keamanan"], category: "KDRT_SENSITIF", title: "Contoh laporan rahasia", description: "Data fiktif. Hanya ditampilkan kepada role berwenang.", urgency: "TINGGI", status: "DITANGANI", lat: -6.1995, lng: 106.8180, sensitive: true, created_at: "2026-12-20T02:58:00Z", updates: [] },
  ],
  guests: [{ id: "guest-1", name: "Tamu Fiktif", vehicle: "B 0000 XYZ", destination: "Blok A01", entered_at: "2026-12-20T02:30:00Z" }],
  shifts: [{ id: "shift-1", officer: "Petugas Fiktif A", start: "2026-12-20T20:00:00Z", end: "2026-12-21T00:00:00Z", route: "Utara-Selatan" }],
  announcements: [{ id: "ann-1", title: "Pengumuman Demo", body: "Simulasi pengumuman lingkungan.", urgency: "INFO", scope: "RW 01" }],
  guest_logs: [{ id: "guest-1", name: "Tamu Fiktif", phone: "081200000099", destination: "Blok A01", vehicle_type: "MOTOR", plate: "B 0001 XYZ", purpose: "Kunjungan", note: "Data demo", status: "DI_AREA", entered_at: "2026-12-20T02:30:00Z", exited_at: null }],
  patrol_shifts: [{ id: "shift-demo", name: "Ronda Malam Demo", period: "MALAM", start: "20:00", end: "23:00", officers: "Petugas Fiktif A", checkpoints: ["Portal Utara", "Pos Utama"] }],
  patrol_checkins: [{ id: "check-demo", shift_id: "shift-demo", officer: "Petugas Fiktif A", checkpoint: "Portal Utara", timestamp: "2026-12-20T20:05:00Z", status: "AMAN", note: "Pos aman", lat: -6.1988, lng: 106.8161 }],
  audit_logs: [{ id: "audit-1", actor: "Petugas Demo", action: "PORTAL_STATUS", target: "Portal Selatan", detail: "TERBUKA -> TERTUTUP", timestamp: "2026-12-20T03:00:00Z" }],
};

function clone(value) { return JSON.parse(JSON.stringify(value)); }

const realtimeChannel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("keamanan_rtrw_realtime") : null;

export function broadcastRealtime(type, payload = {}) {
  const event = { type, payload, timestamp: Date.now() };
  realtimeChannel?.postMessage(event);
  try { localStorage.setItem("keamanan_rtrw_realtime_event", JSON.stringify(event)); } catch {}
  return event;
}

export function getDemoData() {
  const saved = localStorage.getItem(STORAGE_KEYS.data);
  if (!saved) {
    localStorage.setItem(STORAGE_KEYS.data, JSON.stringify(seedData));
    return clone(seedData);
  }
  try {
    const data = JSON.parse(saved);
    if (!data.map_config) data.map_config = clone(seedData.map_config);
    else {
      if (!data.map_config.geofence || !Array.isArray(data.map_config.geofence.vertices) || data.map_config.geofence.vertices.length < 3) {
        data.map_config.geofence = clone(seedData.map_config.geofence);
      }
    }
    if (!data.system_settings) data.system_settings = clone(seedData.system_settings);
    return data;
  }
  catch { localStorage.setItem(STORAGE_KEYS.data, JSON.stringify(seedData)); return clone(seedData); }
}

export function saveDemoData(data) {
  localStorage.setItem(STORAGE_KEYS.data, JSON.stringify(data));
  broadcastRealtime("MAP_DATA_UPDATED", { section: "map" });
  return data;
}

export function resetDemoData() {
  localStorage.setItem(STORAGE_KEYS.data, JSON.stringify(seedData));
  broadcastRealtime("MAP_DATA_RESET", {});
  return clone(seedData);
}

export async function mockRequest(resource, options = {}) {
  const data = getDemoData();
  const method = (options.method || "GET").toUpperCase();
  const actor = options.actor || null;
  // Prototipe RBAC: simulasi ini bukan kontrol keamanan; Rust wajib memverifikasi ulang.
  const forbidden = (code = "FORBIDDEN") => ({ success: false, data: null, error: { code, message: "Akses ditolak pada simulasi peran.", details: null }, meta: {} });
  if (resource === "/auth/login" && method === "POST") {
    const body = options.body || {};
    const account = data.accounts.find((item) => item.username === body.username && item.password === body.password);
    if (!account) return { success: false, data: null, error: { code: "AUTH_INVALID", message: "Nama pengguna atau kata sandi demo tidak sesuai.", details: null }, meta: {} };
    const { password, ...sessionAccount } = account;
    return { success: true, data: sessionAccount, error: null, meta: {} };
  }
  if (resource === "/auth/register" && method === "POST") {
    const resident = { id: `res-${Date.now()}`, ...options.body, status_verifikasi: "MENUNGGU_VERIFIKASI" };
    data.residents.push(resident);
    saveDemoData(data);
    return { success: true, data: resident, error: null, meta: {} };
  }
  if (resource === "/reports" && method === "POST") {
    if (!actor) return forbidden("UNAUTHORIZED");
    const body = options.body || {};
    const report = {
      id: body.sos ? `SOS-${Date.now()}` : `LAP-${Date.now()}`,
      owner_id: actor.id,
      category: body.category || "LAINNYA",
      title: body.title || (body.sos ? "SOS Darurat" : "Laporan warga"),
      description: body.description || "",
      urgency: body.sos ? "SOS" : body.urgency || "SEDANG",
      status: "MENUNGGU",
      lat: Number(body.lat || -6.200),
      lng: Number(body.lng || 106.816),
      address: body.address || "",
      sensitive: body.category === "KDRT_SENSITIF" || Boolean(body.sensitive),
      assigned_roles: (body.category === "KDRT_SENSITIF" || Boolean(body.sensitive)) ? ["keamanan"] : [],
      created_at: new Date().toISOString(),
      updates: [],
    };
    data.reports.push(report);
    saveDemoData(data);
    broadcastRealtime("REPORT_CREATED", { id: report.id });
    return { success: true, data: report, error: null, meta: {} };
  }
  if (resource === "/reports" && method === "GET") {
    if (!actor) return forbidden("UNAUTHORIZED");
    let reports = data.reports;
    if (actor.role === "warga") reports = reports.filter((report) => report.owner_id === actor.id);
    if (actor.role === "keamanan") reports = reports.filter((report) => !report.sensitive || report.assigned_roles?.includes("keamanan"));
    return { success: true, data: clone(reports), error: null, meta: { count: reports.length } };
  }
  if (resource === "/reports/action" && method === "POST") {
    if (!actor || !["keamanan", "rt", "rw"].includes(actor.role)) return forbidden();
    const body = options.body || {};
    const report = data.reports.find((item) => item.id === body.id);
    if (!report) return forbidden("NOT_FOUND");
    if (body.status) {
      report.status = body.status;
      data.audit_logs.push({ id: `audit-${Date.now()}`, actor: actor.name, action: "REPORT_STATUS", target: report.id, detail: `${body.previous || "-"} -> ${body.status}`, timestamp: new Date().toISOString() });
    }
    report.updates ||= [];
    if (body.note) report.updates.push({ note: body.note, actor: actor.name, timestamp: new Date().toISOString() });
    saveDemoData(data);
    return { success: true, data: report, error: null, meta: {} };
  }
  if (resource === "/portals/action" && method === "POST") {
    if (!actor || !["keamanan", "rt", "rw"].includes(actor.role)) return forbidden();
    const body = options.body || {};
    const portal = data.portals.find((item) => item.id === body.id);
    if (!portal) return forbidden("NOT_FOUND");
    const previous = portal.status;
    portal.status = body.status;
    data.audit_logs.push({ id: `audit-${Date.now()}`, actor: actor.name, action: "PORTAL_STATUS", target: portal.name, detail: `${previous} -> ${portal.status}`, note: body.note || "", timestamp: new Date().toISOString() });
    saveDemoData(data);
    broadcastRealtime("PORTAL_STATUS_CHANGED", { id: portal.id, status: portal.status });
    return { success: true, data: portal, error: null, meta: {} };
  }
  if (resource === "/residents/register" && method === "POST") {
    if (!actor || !["keamanan", "rt", "rw"].includes(actor.role)) return forbidden();
    const resident = { id: `res-${Date.now()}`, ...(options.body || {}), status_verifikasi: ["rt", "rw"].includes(actor.role) ? "TERVERIFIKASI" : "MENUNGGU_VERIFIKASI" };
    data.residents.push(resident);
    saveDemoData(data);
    broadcastRealtime("RESIDENT_UPDATED", { id: resident.id });
    return { success: true, data: resident, error: null, meta: {} };
  }
  if (resource === "/settings" && method === "PATCH") {
    if (!actor || actor.role !== "rw") return forbidden();
    data.system_settings = { ...data.system_settings, ...(options.body || {}) };
    saveDemoData(data);
    return { success: true, data: data.system_settings, error: null, meta: {} };
  }
  if (resource === "/residents/action" && method === "POST") {
    if (!actor) return forbidden();
    const body = options.body || {};
    const resident = data.residents.find((item) => item.id === body.id);
    if (!resident) return forbidden("NOT_FOUND");
    if (["TERVERIFIKASI", "NONAKTIF", "MENUNGGU_VERIFIKASI"].includes(body.status)) {
      if (actor.role === "keamanan" && body.status !== "MENUNGGU_VERIFIKASI") return forbidden();
      if (!["rt", "rw"].includes(actor.role) && body.status !== "MENUNGGU_VERIFIKASI") return forbidden();
      resident.status_verifikasi = body.status;
    }
    if (body.edit) Object.assign(resident, body.edit);
    saveDemoData(data);
    return { success: true, data: resident, error: null, meta: {} };
  }
  const collectionMap = {
    "/users": "accounts",
    "/residents": "residents",
    "/portals": "portals",
    "/tracking/officers": "officers",
    "/reports": "reports",
    "/guestbook": "guests",
    "/patrol/shifts": "shifts",
    "/announcements": "announcements",
    "/audit-logs": "audit_logs",
  };
  const collection = collectionMap[resource];
  if (collection) {
    if (!actor) return forbidden("UNAUTHORIZED");
    if (resource === "/tracking/officers" && actor.role === "warga" && !data.system_settings.showOfficersToResidents) {
      return { success: true, data: [], error: null, meta: { hidden: true } };
    }
    return { success: true, data: clone(data[collection]), error: null, meta: { count: data[collection].length } };
  }
  return { success: false, data: null, error: { code: "MOCK_NOT_FOUND", message: "Resource mock belum tersedia.", details: null }, meta: {} };
}
