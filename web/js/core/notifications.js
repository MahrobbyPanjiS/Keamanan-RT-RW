const activeToasts = new Map();

export function initNotifications() {
  if (!document.querySelector(".toast-region")) {
    const region = document.createElement("div");
    region.className = "toast-region";
    region.setAttribute("aria-live", "polite");
    document.body.append(region);
  }
  if (!document.querySelector(".dynamic-island")) {
    const island = document.createElement("div");
    island.className = "dynamic-island";
    island.setAttribute("role", "status");
    island.setAttribute("aria-live", "polite");
    document.body.append(island);
  }
}

export function toast(message, type = "info", options = {}) {
  initNotifications();
  const region = document.querySelector(".toast-region");
  const dedupeKey = options.dedupeKey || null;
  if (dedupeKey && activeToasts.has(dedupeKey)) {
    const existing = activeToasts.get(dedupeKey);
    existing.querySelector("span").textContent = message;
    return existing;
  }
  while (region.children.length >= 3) region.firstElementChild?.remove();
  const item = document.createElement("div");
  item.className = `toast toast--${type}`;
  item.setAttribute("role", "status");
  const text = document.createElement("span");
  text.textContent = message;
  item.append(text);
  region.append(item);
  if (dedupeKey) activeToasts.set(dedupeKey, item);
  if (options.sound !== false && type !== "sensitive") playTone(type);
  if (type === "sos" || type === "emergency" || options.island) showDynamicIsland(message, type);
  setTimeout(() => {
    item.remove();
    if (dedupeKey && activeToasts.get(dedupeKey) === item) activeToasts.delete(dedupeKey);
  }, options.duration || 4200);
  return item;
}

export function showDynamicIsland(message, type = "info") {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  initNotifications();
  const island = document.querySelector(".dynamic-island");
  island.textContent = message;
  island.className = `dynamic-island active island-${type}`;
  setTimeout(() => island.className = "dynamic-island", 4200);
}

export function playTone(type = "info") {
  if (localStorage.getItem("rt_rw_sound_muted") === "true") return;
  try {
    const context = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = type === "sos" ? 880 : type === "warning" ? 620 : 440;
    const volume = Math.min(1, Math.max(0, Number(localStorage.getItem("rt_rw_sound_volume") || 0.035)));
    gain.gain.value = volume;
    oscillator.connect(gain).connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.12);
  } catch {}
}
