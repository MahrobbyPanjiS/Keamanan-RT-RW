import { STORAGE_KEYS, WILAYAH_CENTER } from "../core/config.js";

// URL style resmi OpenFreeMap diverifikasi aktif pada 2026-12-20.
export const OPENFREEMAP_STYLES = {
  light: "https://tiles.openfreemap.org/styles/liberty",
  dark: "https://tiles.openfreemap.org/styles/dark",
};

function esriRasterStyle(theme) {
  if (theme === "dark") {
    return {
      version: 8,
      sources: {
        base: {
          type: "raster",
          tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}"],
          tileSize: 256,
          maxzoom: 16,
          attribution: "Tiles &copy; Esri",
        },
        labels: {
          type: "raster",
          tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}"],
          tileSize: 256,
          maxzoom: 16,
          attribution: "Tiles &copy; Esri",
        },
      },
      layers: [
        { id: "base", type: "raster", source: "base" },
        { id: "labels", type: "raster", source: "labels", paint: { "raster-opacity": 0.9 } },
      ],
    };
  }
  return {
    version: 8,
    sources: {
      base: {
        type: "raster",
        tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}"],
        tileSize: 256,
        maxzoom: 19,
        attribution: "Tiles &copy; Esri",
      },
    },
    layers: [{ id: "base", type: "raster", source: "base" }],
  };
}

export const MAP_THEMES = {
  light: {
    label: "Terang",
    vectorUrl: OPENFREEMAP_STYLES.light,
    fallbackStyle: esriRasterStyle("light"),
  },
  dark: {
    label: "Gelap",
    vectorUrl: OPENFREEMAP_STYLES.dark,
    fallbackStyle: esriRasterStyle("dark"),
  },
  satellite: {
    label: "Satelit",
    style: {
      version: 8,
      sources: {
        base: {
          type: "raster",
          tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"],
          tileSize: 256,
          maxzoom: 18,
          attribution: "Tiles &copy; Esri",
        },
        labels: {
          type: "raster",
          tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"],
          tileSize: 256,
          maxzoom: 16,
          attribution: "Tiles &copy; Esri",
        },
      },
      layers: [
        { id: "base", type: "raster", source: "base", paint: { "raster-contrast": 0.06 } },
        { id: "labels", type: "raster", source: "labels", paint: { "raster-opacity": 0.92 } },
      ],
    },
  },
};

export function getMapPreferences() {
  return {
    theme: localStorage.getItem(STORAGE_KEYS.mapTheme) || "light",
    mode: localStorage.getItem(STORAGE_KEYS.mapMode) || "2D",
  };
}

export function saveMapPreferences(theme, mode) {
  localStorage.setItem(STORAGE_KEYS.mapTheme, theme);
  localStorage.setItem(STORAGE_KEYS.mapMode, mode);
}

export function getCenter() {
  return [WILAYAH_CENTER[1], WILAYAH_CENTER[0]];
}
