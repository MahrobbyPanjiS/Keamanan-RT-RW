import { DATA_MODE } from "./config.js";

export class RealtimeClient {
  constructor(onEvent) {
    this.onEvent = onEvent;
    this.timer = null;
    this.socket = null;
  }

  connect() {
    if (DATA_MODE !== "mock") {
      const protocol = location.protocol === "https:" ? "wss:" : "ws:";
      this.socket = new WebSocket(`${protocol}//${location.host}/ws`);
      this.socket.onmessage = (message) => {
        try { this.onEvent(JSON.parse(message.data)); } catch {}
      };
      return;
    }
    this.timer = setInterval(() => {
      const events = [
        { type: "tracking.status", payload: { officer: "Petugas Fiktif A", status: "PATROLI" } },
        { type: "portal.status", payload: { portal: "Portal Utama Utara", status: "TERBUKA" } },
        { type: "report.created", payload: { id: "LAP-DEMO", urgency: "SEDANG" } },
      ];
      this.onEvent(events[Math.floor(Math.random() * events.length)]);
    }, 28000);
    if (typeof BroadcastChannel !== "undefined") {
      this.channel = new BroadcastChannel("keamanan_rtrw_realtime");
      this.channel.onmessage = (event) => this.onEvent(event.data);
    }
    window.addEventListener("storage", (event) => {
      if (event.key !== "keamanan_rtrw_realtime_event" || !event.newValue) return;
      try { this.onEvent(JSON.parse(event.newValue)); } catch {}
    });
  }

  emit(type, payload) {
    this.onEvent({ type, payload });
  }

  disconnect() {
    if (this.timer) clearInterval(this.timer);
    if (this.socket) this.socket.close();
    if (this.channel) this.channel.close();
  }
}
