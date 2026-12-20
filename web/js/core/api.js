import { API_BASE_URL, DATA_MODE } from "./config.js";
import { mockRequest } from "./mock-adapter.js";

export async function apiRequest(resource, options = {}) {
  if (DATA_MODE === "mock") {
    // Session is supplied explicitly by callers; mock adapter also validates role.
    return mockRequest(resource, options);
  }
  try {
    const response = await fetch(`${API_BASE_URL}${resource}`, {
      credentials: "include",
      headers: { "Content-Type": "application/json", ...(options.headers || {}) },
      ...options,
      body: options.body && typeof options.body !== "string" ? JSON.stringify(options.body) : options.body,
    });
    const payload = await response.json();
    if (payload && typeof payload.success === "boolean") return payload;
    return { success: response.ok, data: payload, error: response.ok ? null : { code: "API_ERROR", message: "Permintaan gagal.", details: null }, meta: {} };
  } catch (error) {
    return { success: false, data: null, error: { code: "NETWORK_ERROR", message: "Tidak dapat terhubung ke server.", details: String(error) }, meta: {} };
  }
}
