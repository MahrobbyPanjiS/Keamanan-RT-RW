import { STORAGE_KEYS, DATA_MODE } from "./config.js";
import { apiRequest } from "./api.js";

const rolePages = { warga: "warga.html", keamanan: "petugas.html", rt: "rt.html", rw: "rw.html" };

export function getSession() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.session)) || null; }
  catch { return null; }
}

export function setSession(account) {
  localStorage.setItem(STORAGE_KEYS.session, JSON.stringify(account));
}

export function logout() {
  localStorage.removeItem(STORAGE_KEYS.session);
  location.href = "login.html";
}

export async function login(username, password) {
  const result = await apiRequest("/auth/login", { method: "POST", body: { username, password } });
  if (result.success) setSession(result.data);
  return result;
}

export async function registerResident(payload) {
  return apiRequest("/auth/register", { method: "POST", body: payload });
}

export function rolePage(role) { return rolePages[role] || "login.html"; }

export function guardRole(expectedRole) {
  const session = getSession();
  if (!session) {
    location.replace("login.html");
    return null;
  }
  if (session.role !== expectedRole) {
    location.replace(rolePage(session.role));
    return null;
  }
  return session;
}

export function redirectForSession(session) {
  location.replace(rolePage(session.role));
}

export function canShowUI(permissionRoles) {
  const session = getSession();
  // UI-only hint: all real authorization must be enforced by Rust/WS server.
  return Boolean(session && permissionRoles.includes(session.role));
}
