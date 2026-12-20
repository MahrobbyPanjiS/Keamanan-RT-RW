export const DATA_MODE = "mock";
export const API_BASE_URL = "/api/v1";
export const WILAYAH_CENTER = [-6.200, 106.816];
export const OFFICER_LOCATION_VISIBLE_TO_WARGA_DEFAULT = false;
export const DEMO_BANNER_TEXT = "MODE DEMO LOKAL";
export const STORAGE_KEYS = {
  session: "rt_rw_demo_session",
  data: "rt_rw_demo_data",
  theme: "rt_rw_ui_theme",
  mapTheme: "rt_rw_map_theme",
  mapMode: "rt_rw_map_mode",
  mapVisibility: "rt_rw_map_visibility",
};

export function latLngToLngLat(latitude, longitude) {
  return [Number(longitude), Number(latitude)];
}

export function lngLatToLatLng(lngLat) {
  return { latitude: Number(lngLat[1]), longitude: Number(lngLat[0]) };
}
