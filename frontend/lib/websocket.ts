import { WS_URL } from "./constants";
import type { Event } from "./types";

type EventHandler = (event: Event) => void;
type StatusHandler = (connected: boolean) => void;

class WebSocketManager {
  private ws: WebSocket | null = null;
  private handlers: Set<EventHandler> = new Set();
  private statusHandlers: Set<StatusHandler> = new Set();
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private _isConnected = false;

  get isConnected() {
    return this._isConnected;
  }

  private setConnected(value: boolean) {
    if (this._isConnected !== value) {
      this._isConnected = value;
      this.statusHandlers.forEach((h) => h(value));
    }
  }

  connect() {
    if (this.ws?.readyState === WebSocket.OPEN) return;

    try {
      this.ws = new WebSocket(WS_URL);

      this.ws.onopen = () => {
        this.setConnected(true);
        console.log("[WS] Connected");
      };

      this.ws.onmessage = (msg) => {
        try {
          const data = JSON.parse(msg.data);
          if (data.type === "new_event" && data.event) {
            this.handlers.forEach((h) => h(data.event));
          }
        } catch {
          // ignore parse errors
        }
      };

      this.ws.onclose = () => {
        this.setConnected(false);
        console.log("[WS] Disconnected, reconnecting in 3s…");
        this.scheduleReconnect();
      };

      this.ws.onerror = () => {
        this.setConnected(false);
        this.ws?.close();
      };
    } catch {
      this.scheduleReconnect();
    }
  }

  disconnect() {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.ws?.close();
    this.ws = null;
    this.setConnected(false);
  }

  subscribe(handler: EventHandler) {
    this.handlers.add(handler);
    return () => this.handlers.delete(handler);
  }

  onStatusChange(handler: StatusHandler) {
    this.statusHandlers.add(handler);
    return () => this.statusHandlers.delete(handler);
  }

  private scheduleReconnect() {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectTimer = setTimeout(() => this.connect(), 3000);
  }
}

export const wsManager = new WebSocketManager();
