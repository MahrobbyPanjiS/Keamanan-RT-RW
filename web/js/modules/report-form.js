import { apiRequest } from "../core/api.js";
import { getDemoData } from "../core/mock-adapter.js";
import { toast } from "../core/notifications.js";
import { escapeHtml, formatPhone } from "../core/ui-helpers.js";

const categories = ["MALING_PENCURIAN", "OTK", "PEMULUNG_MENCURIGAKAN", "KERIBUTAN", "KDRT_SENSITIF", "DARURAT_MEDIS_KEBAKARAN", "GANGGUAN_FASILITAS", "LAINNYA"];

export function initReportForm(container, actor, options = {}) {
  container.replaceChildren();
  container.innerHTML = `
    <form class="feature-form" id="report-form">
      <div class="quick-actions"><button type="button" class="btn btn-danger sos-button" id="sos-button">SOS Darurat</button></div>
      <div class="field"><label for="report-category">Kategori</label><select id="report-category" required>${categories.map((category) => `<option value="${category}">${category}</option>`).join("")}</select></div>
      <div class="field"><label for="report-address">Alamat satu kolom</label><input id="report-address" placeholder="Blok G12 No 13" value="${escapeHtml(options.address || "")}"></div>
      <div class="field"><label for="report-house">Blok/Rumah dari Map Studio</label><select id="report-house"><option value="">Pilih rumah</option></select></div>
      <div class="field"><label for="report-description">Uraian singkat</label><textarea id="report-description" rows="3"></textarea></div>
      <div class="field"><label for="report-photo">Foto bukti (JPEG/PNG/WebP)</label><input id="report-photo" type="file" accept="image/jpeg,image/png,image/webp"></div>
      <div id="photo-preview"></div>
      <label class="check-field"><input id="report-sensitive" type="checkbox"> Mode Senyap / Rahasia</label>
      <div class="field"><label for="report-coordinates">Koordinat Lat,Lng</label><input id="report-coordinates" class="numeric" value="${options.lat && options.lng ? `${Number(options.lat).toFixed(6)},${Number(options.lng).toFixed(6)}` : "-6.200000,106.816000"}"></div>
      <button type="button" class="btn" id="pick-gps">Ambil Titik GPS</button>
      <button type="submit" class="btn btn-primary">Kirim Laporan</button>
    </form>`;

  const houseSelect = container.querySelector("#report-house");
  getDemoData().map_config.houses.forEach((house) => {
    const option = document.createElement("option");
    option.value = house.id;
    option.textContent = `${house.label} · ${house.unit_rt}`;
    houseSelect.append(option);
  });
  houseSelect.addEventListener("change", () => {
    const house = getDemoData().map_config.houses.find((item) => item.id === houseSelect.value);
    if (house) {
      container.querySelector("#report-address").value = `Blok ${house.label}`;
      container.querySelector("#report-coordinates").value = `${house.lat.toFixed(6)},${house.lng.toFixed(6)}`;
    }
  });

  const category = container.querySelector("#report-category");
  const sensitive = container.querySelector("#report-sensitive");
  category.addEventListener("change", () => {
    if (category.value === "KDRT_SENSITIF") {
      sensitive.checked = true;
      sensitive.disabled = true;
      container.querySelector(".feature-form").dataset.silent = "true";
    } else {
      sensitive.disabled = false;
    }
  });

  container.querySelector("#pick-gps").addEventListener("click", () => {
    if (!navigator.geolocation) { toast("Geolocation tidak tersedia.", "warning"); return; }
    if (location.protocol !== "https:" && location.hostname !== "localhost") toast("GPS HP memerlukan HTTPS.", "warning");
    navigator.geolocation.getCurrentPosition((position) => {
      container.querySelector("#report-coordinates").value = `${position.coords.latitude.toFixed(6)},${position.coords.longitude.toFixed(6)}`;
    }, () => toast("Izin lokasi ditolak atau tidak tersedia.", "warning"), { enableHighAccuracy: true });
  });

  container.querySelector("#report-photo").addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) { toast("Format foto tidak didukung.", "warning"); event.target.value = ""; return; }
    if (file.size > 8 * 1024 * 1024) { toast("Ukuran foto maksimum 8 MB.", "warning"); event.target.value = ""; return; }
    const preview = container.querySelector("#photo-preview");
    preview.replaceChildren();
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext("2d");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const image = document.createElement("img");
    image.src = canvas.toDataURL("image/jpeg", 0.78);
    image.alt = "Pratinjau foto bukti terkompresi";
    preview.append(image);
  });

  container.querySelector("#sos-button").addEventListener("click", () => {
    if (!window.confirm("Kirim laporan SOS Darurat?")) return;
    submitReport(container, actor, true);
  });
  container.querySelector("#report-form").addEventListener("submit", (event) => {
    event.preventDefault();
    submitReport(container, actor, false);
  });
}

async function submitReport(container, actor, sos) {
  const coordinates = container.querySelector("#report-coordinates").value.split(",");
  const category = sos ? "DARURAT_MEDIS_KEBAKARAN" : container.querySelector("#report-category").value;
  const silent = container.querySelector("#report-sensitive").checked;
  const result = await apiRequest("/reports", { method: "POST", actor, body: {
    category,
    sos,
    title: sos ? "SOS Darurat" : "Laporan warga",
    description: container.querySelector("#report-description").value,
    address: container.querySelector("#report-address").value,
    lat: Number(coordinates[0]),
    lng: Number(coordinates[1]),
    sensitive: silent,
  } });
  if (!result.success) { toast(result.error?.message || "Laporan gagal dikirim.", "warning"); return; }
  if (sensitiveCategory(category) || silent) toast("Laporan tersimpan dengan mode rahasia.", "sensitive", { sound: false });
  else if (sos) {
    const lat = Number(container.querySelector("#report-coordinates").value.split(",")[0]);
    const lng = Number(container.querySelector("#report-coordinates").value.split(",")[1]);
    const nearest = getDemoData().officers.map((officer) => ({ officer, distance: haversine(lat, lng, officer.lat, officer.lng) })).sort((a, b) => a.distance - b.distance)[0];
    toast(`SOS dikirim · petugas terdekat ${nearest ? `${nearest.officer.name}, ${Math.round(nearest.distance)} m` : "belum tersedia"}.`, "sos");
  } else toast("Laporan berhasil dikirim.", "info");
}

function sensitiveCategory(category) { return category === "KDRT_SENSITIF"; }

function haversine(lat1, lng1, lat2, lng2) {
  const rad = (value) => value * Math.PI / 180;
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371000 * 2 * Math.asin(Math.sqrt(a));
}
