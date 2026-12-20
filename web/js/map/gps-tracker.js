export class GpsTracker {
  constructor(onPosition, statusCallback = () => {}) {
    this.onPosition = onPosition;
    this.statusCallback = statusCallback;
    this.watchId = null;
    this.simulationTimer = null;
  }

  startNative() {
    if (!navigator.geolocation) {
      this.statusCallback("TERPUTUS · Geolocation tidak tersedia.");
      return;
    }
    if (location.protocol !== "https:" && location.hostname !== "localhost") {
      this.statusCallback("TERPUTUS · GPS HP memerlukan HTTPS.");
      return;
    }
    this.statusCallback("LIVE · Menghubungkan GPS...");
    this.watchId = navigator.geolocation.watchPosition(
      (position) => {
        this.statusCallback("LIVE");
        this.onPosition({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: new Date(position.timestamp || Date.now()).toISOString(),
          mode: "LIVE",
        });
      },
      (error) => this.statusCallback(`TERPUTUS · ${error.message || "Izin lokasi ditolak."}`),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 },
    );
  }

  stopNative() {
    if (this.watchId !== null) navigator.geolocation.clearWatch(this.watchId);
    this.watchId = null;
  }

  startSimulation(initial = { lat: -6.1998, lng: 106.8155 }) {
    let position = { ...initial };
    let step = 0;
    this.stopSimulation();
    this.statusCallback("SIMULASI");
    this.simulationTimer = setInterval(() => {
      step += 1;
      position = { lat: initial.lat + Math.sin(step / 5) * 0.00045, lng: initial.lng + Math.cos(step / 7) * 0.00055 };
      this.onPosition({ ...position, accuracy: 5, timestamp: new Date().toISOString(), mode: "SIMULASI" });
    }, 900);
  }

  stopSimulation() {
    if (this.simulationTimer) clearInterval(this.simulationTimer);
    this.simulationTimer = null;
  }

  stopAll() {
    this.stopNative();
    this.stopSimulation();
  }
}
