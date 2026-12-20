import { getDemoData, saveDemoData } from "../core/mock-adapter.js";
import { toast } from "../core/notifications.js";
import { MapEditor } from "../map/map-editor.js";

export function initMapSettings(container, map, role = "rw") {
  container.innerHTML = `
    <section class="panel map-studio">
      <div class="studio-tabs" role="tablist">
        <button class="btn active" data-studio-tab="geofence">Batas Wilayah</button>
        <button class="btn" data-studio-tab="portals">Portal</button>
        <button class="btn" data-studio-tab="houses">Rumah / Blok</button>
      </div>
      <div data-studio-panel="geofence"></div>
      <div data-studio-panel="portals" hidden></div>
      <div data-studio-panel="houses" hidden></div>
    </section>`;
  container.querySelectorAll("[data-studio-tab]").forEach((button) => {
    button.addEventListener("click", () => {
      container.querySelectorAll("[data-studio-tab]").forEach((tab) => tab.classList.toggle("active", tab === button));
      container.querySelectorAll("[data-studio-panel]").forEach((panel) => { panel.hidden = panel.dataset.studioPanel !== button.dataset.studioTab; });
    });
  });
  const editor = new MapEditor(map, role);
  renderGeofence(container, editor);
  renderPortals(container, editor);
  renderHouses(container, editor);
  return editor;
}

function field(labelText, input) {
  const wrapper = document.createElement("div");
  wrapper.className = "field";
  const label = document.createElement("label");
  label.textContent = labelText;
  wrapper.append(label, input);
  return wrapper;
}

function numberInput(value) {
  const input = document.createElement("input");
  input.type = "number";
  input.value = value;
  return input;
}

function renderGeofence(container, editor) {
  const panel = container.querySelector('[data-studio-panel="geofence"]');
  panel.replaceChildren();
  const data = getDemoData();
  const config = data.map_config.geofence;
  const name = document.createElement("input");
  name.value = config.name;
  const color = document.createElement("input");
  color.type = "color";
  color.value = /^#[0-9a-f]{6}$/i.test(config.color) ? config.color : "#40a688";
  const opacity = numberInput(config.fillOpacity);
  opacity.min = "0"; opacity.max = "1"; opacity.step = "0.05";
  const visible = document.createElement("input");
  visible.type = "checkbox";
  visible.checked = config.visible;
  panel.append(field("Nama Wilayah", name), field("Warna Garis", color), field("Transparansi Isi", opacity), field("Tampilkan di Peta", visible));
  const actions = document.createElement("div");
  actions.className = "studio-actions";
  const draw = document.createElement("button"); draw.className = "btn btn-primary"; draw.textContent = "Mode Gambar Batas";
  const undo = document.createElement("button"); undo.className = "btn"; undo.textContent = "Undo Titik Terakhir";
  const save = document.createElement("button"); save.className = "btn"; save.textContent = "Selesai & Simpan";
  const cancel = document.createElement("button"); cancel.className = "btn"; cancel.textContent = "Batal";
  const reset = document.createElement("button"); reset.className = "btn"; reset.textContent = "Reset Batas";
  const fit = document.createElement("button"); fit.className = "btn"; fit.textContent = "Arahkan Kamera";
  actions.append(draw, undo, save, cancel, reset, fit);
  panel.append(actions);
  draw.addEventListener("click", () => editor.startGeofenceDrawing((points) => renderVertices(panel, points)));
  undo.addEventListener("click", () => editor.undoGeofencePoint());
  cancel.addEventListener("click", () => { editor.cancelGeofenceDrawing(); renderVertices(panel, []); });
  save.addEventListener("click", () => {
    if (!editor.finishGeofence(name.value, color.value, Number(opacity.value), visible.checked)) toast("Minimal 3 titik diperlukan.", "warning");
  });
  reset.addEventListener("click", () => { editor.resetGeofence(); toast("Batas demo dipulihkan.", "info"); });
  fit.addEventListener("click", () => editor.fitGeofence());
  visible.addEventListener("change", () => {
    const data = getDemoData();
    data.map_config.geofence.visible = visible.checked;
    saveDemoData(data);
    editor.render();
  });
  renderVertices(panel, config.vertices);
}

function renderVertices(panel, points) {
  let list = panel.querySelector(".vertex-list");
  if (!list) { list = document.createElement("div"); list.className = "vertex-list numeric"; panel.append(list); }
  list.replaceChildren();
  points.forEach((point, index) => {
    const item = document.createElement("div");
    item.textContent = `${index + 1}: ${Number(point[0]).toFixed(6)}, ${Number(point[1]).toFixed(6)}`;
    list.append(item);
  });
}

function renderPortals(container, editor) {
  const panel = container.querySelector('[data-studio-panel="portals"]');
  panel.replaceChildren();
  const data = getDemoData();
  const list = document.createElement("div");
  list.className = "studio-list";
  data.portals.forEach((portal) => {
    const item = document.createElement("div");
    item.className = "studio-row";
    const text = document.createElement("div");
    text.textContent = `${portal.code || "-"} · ${portal.name} · ${portal.status}`;
    const edit = document.createElement("button"); edit.className = "btn"; edit.textContent = "Edit";
    const remove = document.createElement("button"); remove.className = "btn"; remove.textContent = "Hapus";
    edit.addEventListener("click", () => portalForm(panel, editor, portal));
    remove.addEventListener("click", () => {
      if (editor.role !== "rw") return;
      const current = getDemoData();
      current.portals = current.portals.filter((itemPortal) => itemPortal.id !== portal.id);
      saveDemoData(current);
      editor.render();
      renderPortals(container, editor);
    });
    item.append(text, edit, remove);
    list.append(item);
  });
  const add = document.createElement("button"); add.className = "btn btn-primary"; add.textContent = "Tambah Portal";
  add.addEventListener("click", () => portalForm(panel, editor, null));
  panel.append(list, add);
  if (editor.role === "rt") panel.querySelectorAll("button").forEach((button) => button.disabled = true);
}

function portalForm(panel, editor, portal) {
  if (editor.role !== "rw") return;
  const existing = portal || { code: "P-", name: "", unit_rt: "RT 01", status: "TERBUKA", lat: -6.200, lng: 106.816 };
  const form = document.createElement("div");
  form.className = "studio-form";
  const code = document.createElement("input"); code.value = existing.code || "";
  const name = document.createElement("input"); name.value = existing.name || "";
  const unit = document.createElement("input"); unit.value = existing.unit_rt || "";
  const status = document.createElement("select"); ["TERBUKA", "TERTUTUP"].forEach((value) => { const option = document.createElement("option"); option.value = value; option.textContent = value; status.append(option); }); status.value = existing.status;
  const lat = document.createElement("input"); lat.className = "numeric"; lat.value = existing.lat;
  const lng = document.createElement("input"); lng.className = "numeric"; lng.value = existing.lng;
  const pick = document.createElement("button"); pick.className = "btn"; pick.textContent = "Pilih Titik di Peta";
  const save = document.createElement("button"); save.className = "btn btn-primary"; save.textContent = "Simpan Portal";
  pick.addEventListener("click", () => editor.pickPoint((pickedLng, pickedLat) => { lat.value = pickedLat.toFixed(6); lng.value = pickedLng.toFixed(6); }));
  save.addEventListener("click", () => {
    const data = getDemoData();
    const next = { id: existing.id || `portal-${Date.now()}`, code: code.value, name: name.value, unit_rt: unit.value, status: status.value, lat: Number(lat.value), lng: Number(lng.value) };
    const index = data.portals.findIndex((item) => item.id === next.id);
    if (index >= 0) data.portals[index] = next; else data.portals.push(next);
    saveDemoData(data);
    editor.render();
    toast("Portal disimpan.", "info");
  });
  form.append(field("Kode Portal", code), field("Nama Portal", name), field("Unit RT", unit), field("Status Default", status), field("Koordinat Lat", lat), field("Koordinat Lng", lng), pick, save);
  panel.append(form);
}

function renderHouses(container, editor) {
  const panel = container.querySelector('[data-studio-panel="houses"]');
  panel.replaceChildren();
  const data = getDemoData();
  const search = document.createElement("input"); search.placeholder = "Cari A12 atau Blok B3";
  const labels = document.createElement("label");
  const labelsToggle = document.createElement("input"); labelsToggle.type = "checkbox"; labelsToggle.checked = localStorage.getItem("rt_rw_house_labels") !== "false";
  labels.append(labelsToggle, " Tampilkan Label Rumah");
  labelsToggle.addEventListener("change", () => { localStorage.setItem("rt_rw_house_labels", String(labelsToggle.checked)); editor.render(); });
  const list = document.createElement("div"); list.className = "studio-list";
  const renderList = () => {
    list.replaceChildren();
    const query = search.value.toLowerCase();
    data.map_config.houses.filter((house) => !query || house.label.toLowerCase().includes(query)).forEach((house) => {
      const item = document.createElement("div"); item.className = "studio-row";
      const label = document.createElement("span"); label.textContent = house.label;
      const zoom = document.createElement("button"); zoom.className = "btn"; zoom.textContent = "Sorot & Zoom";
      zoom.addEventListener("click", () => editor.map.flyTo({ center: [house.lng, house.lat], zoom: 18, duration: 700 }));
      const edit = document.createElement("button"); edit.className = "btn"; edit.textContent = "Edit";
      edit.addEventListener("click", () => openHouseEdit(panel, editor, house));
      item.append(label, zoom, edit); list.append(item);
    });
  };
  window.addEventListener("map-house-edit", (event) => {
    const house = getDemoData().map_config.houses.find((item) => item.id === event.detail?.id);
    if (house) openHouseEdit(panel, editor, house);
  });
  search.addEventListener("input", renderList);
  renderList();

  const manual = document.createElement("button"); manual.className = "btn"; manual.textContent = "Klik Peta untuk Tambah Rumah";
  manual.addEventListener("click", () => editor.startHouseAdd((lng, lat) => {
    const block = "A"; const number = String((data.map_config.houses.length + 1));
    const house = { id: `house-${block}${number}-${Date.now()}`, block, number, label: `${block}${number}`, unit_rt: "RT 01", lat, lng, width: 8, length: 10, rotation: 0, height: 4.5, status: "Terisi" };
    const current = getDemoData(); current.map_config.houses.push(house); saveDemoData(current); editor.render(); renderList();
  }));

  const bulk = document.createElement("div"); bulk.className = "studio-form";
  const block = document.createElement("input"); block.value = "A";
  const startNumber = numberInput(1); const endNumber = numberInput(15);
  const pattern = document.createElement("select"); ["Berurutan", "Ganjil", "Genap"].forEach((value) => { const option = document.createElement("option"); option.textContent = value; option.value = value; pattern.append(option); });
  const unit = document.createElement("input"); unit.value = "RT 01";
  const width = numberInput(8); const length = numberInput(10); const spacing = numberInput(12); const height = numberInput(4.5);
  const startPick = document.createElement("button"); startPick.className = "btn"; startPick.textContent = "Pilih Titik Awal";
  const endPick = document.createElement("button"); endPick.className = "btn"; endPick.textContent = "Pilih Titik Akhir";
  let startPoint = null; let endPoint = null;
  startPick.addEventListener("click", () => editor.pickPoint((lng, lat) => { startPoint = { lng, lat }; startPick.textContent = "Titik Awal Terpilih"; }));
  endPick.addEventListener("click", () => editor.pickPoint((lng, lat) => { endPoint = { lng, lat }; endPick.textContent = "Titik Akhir Terpilih"; }));
  const generate = document.createElement("button"); generate.className = "btn btn-primary"; generate.textContent = "Generate Deret";
  generate.addEventListener("click", () => {
    const startNo = Number(startNumber.value); const endNo = Number(endNumber.value);
    const numbers = [];
    for (let number = startNo; number <= endNo; number++) {
      if (pattern.value === "Ganjil" && number % 2 === 0) continue;
      if (pattern.value === "Genap" && number % 2 !== 0) continue;
      numbers.push(number);
    }
    editor.generateHouses({ block: block.value, unitRt: unit.value, width: Number(width.value), length: Number(length.value), spacing: Number(spacing.value), height: Number(height.value), numbers }, startPoint, endPoint);
  });
  bulk.append(field("Nama Blok", block), field("Nomor Mulai", startNumber), field("Nomor Akhir", endNumber), field("Pola Urutan", pattern), field("Unit RT", unit), field("Lebar (meter)", width), field("Panjang (meter)", length), field("Jarak (meter)", spacing), field("Tinggi 3D", height), startPick, endPick, generate);

  const exportButton = document.createElement("button"); exportButton.className = "btn"; exportButton.textContent = "Export JSON";
  exportButton.addEventListener("click", () => {
    const blob = new Blob([editor.exportJson()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = "map-config.json"; anchor.click(); URL.revokeObjectURL(url);
  });
  const importInput = document.createElement("input"); importInput.type = "file"; importInput.accept = "application/json";
  importInput.addEventListener("change", () => {
    const file = importInput.files?.[0];
    if (!file) return;
    file.text().then((text) => {
      if (editor.importJson(text)) {
        toast("Konfigurasi peta diimpor.", "info");
        renderHouses(container, editor);
      } else toast("Format JSON peta tidak valid.", "warning");
    });
  });

  panel.append(search, labels, list, manual, bulk, exportButton, field("Import JSON", importInput));
}

function openHouseEdit(panel, editor, house) {
  if (!["rw", "rt"].includes(editor.role)) return;
  let form = panel.querySelector(".house-edit-form");
  if (!form) {
    form = document.createElement("div");
    form.className = "studio-form house-edit-form";
    panel.append(form);
  }
  form.replaceChildren();
  const block = document.createElement("input"); block.value = house.block || "";
  const number = document.createElement("input"); number.value = house.number || "";
  const unit = document.createElement("input"); unit.value = house.unit_rt || "";
  const width = numberInput(house.width || 8);
  const length = numberInput(house.length || 10);
  const rotation = numberInput(house.rotation || 0); rotation.max = "360";
  const height = numberInput(house.height || 4.5);
  const status = document.createElement("input"); status.value = house.status || "";
  const save = document.createElement("button"); save.className = "btn btn-primary"; save.textContent = "Simpan Rumah";
  save.addEventListener("click", () => {
    const data = getDemoData();
    const target = data.map_config.houses.find((item) => item.id === house.id);
    if (!target) return;
    Object.assign(target, { block: block.value, number: number.value, label: `${block.value}${number.value}`, unit_rt: unit.value, width: Number(width.value), length: Number(length.value), rotation: Number(rotation.value), height: Number(height.value), status: status.value });
    saveDemoData(data);
    editor.render();
    toast("Rumah diperbarui.", "info");
  });
  form.append(field("Blok", block), field("Nomor Rumah", number), field("Unit RT", unit), field("Lebar (meter)", width), field("Panjang (meter)", length), field("Rotasi", rotation), field("Tinggi 3D", height), field("Status", status), save);
  form.scrollIntoView({ behavior: "smooth", block: "nearest" });
}
