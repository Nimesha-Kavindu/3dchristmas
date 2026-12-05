import {
  ref,
  set,
  update,
  push,
  remove,
  onValue,
  onDisconnect,
  query,
  limitToLast,
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-database.js";
import { db, ensureSignedIn } from "../config/firebase.js";

const ROOM_BASE = "rooms/christmas-village";

export class VillageMultiplayer {
  constructor() {
    this.localUid = null;
    this.playerRef = null;
    this.playersRef = ref(db, `${ROOM_BASE}/players`);
    this.chatRef = ref(db, `${ROOM_BASE}/chat`);
    this.unsubPlayers = null;
    this.unsubChat = null;
    this._lastWriteAt = 0;
    this._lastSignature = "";
  }

  async join(localPlayer, { onPlayersSnapshot, onChatSnapshot }) {
    const user = await ensureSignedIn();
    this.localUid = user.uid;
    this.playerRef = ref(db, `${ROOM_BASE}/players/${this.localUid}`);

    await onDisconnect(this.playerRef).remove();
    await set(this.playerRef, this._buildPayload(localPlayer));

    this.unsubPlayers = onValue(
      this.playersRef,
      (snap) => {
        onPlayersSnapshot?.(snap.val() || {}, this.localUid);
      },
      (err) => console.warn("[Village RTDB] Players read error:", err.message)
    );

    const recentChat = query(this.chatRef, limitToLast(40));
    this.unsubChat = onValue(
      recentChat,
      (snap) => {
        const val = snap.val();
        if (!val) return;
        const list = Object.values(val).sort((a, b) => (a.ts || 0) - (b.ts || 0));
        onChatSnapshot?.(list);
      },
      (err) => console.warn("[Village RTDB] Chat read error:", err.message)
    );

    return this.localUid;
  }

  _buildPayload(p) {
    const now = performance.now();
    const bubbleActive = Boolean(p.bubbleText && p.bubbleUntil > now);
    return {
      id: this.localUid || p.id,
      name: String(p.name || "Villager").slice(0, 18),
      avatar: String(p.avatar || "boy_alex"),
      x: Math.round(p.x),
      y: Math.round(p.y),
      dir: p.dir || 0,
      frame: p.frame || 0,
      isMoving: Boolean(p.isMoving),
      onDisco: Boolean(p.onDisco),
      bubbleText: bubbleActive ? String(p.bubbleText).slice(0, 90) : "",
      bubbleActive,
      updatedAt: Date.now(),
    };
  }

  syncLocal(localPlayer, force = false) {
    if (!this.playerRef) return;
    const nowMs = Date.now();
    const payload = this._buildPayload(localPlayer);
    const sig = `${payload.x},${payload.y},${payload.dir},${payload.frame},${payload.avatar},${payload.onDisco},${payload.bubbleText}`;

    if (!force && sig === this._lastSignature) return;
    if (!force && nowMs - this._lastWriteAt < 65) return;

    this._lastSignature = sig;
    this._lastWriteAt = nowMs;
    update(this.playerRef, payload).catch((err) => {
      console.warn("[Village RTDB] Sync error:", err.message);
    });
  }

  sendChat(author, text) {
    if (!this.localUid) return;
    const timeStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    push(this.chatRef, {
      author,
      text: String(text).slice(0, 90),
      time: timeStr,
      ts: Date.now(),
    }).catch((err) => console.warn("[Village RTDB] Chat error:", err.message));
  }

  leave() {
    if (this.unsubPlayers) {
      this.unsubPlayers();
      this.unsubPlayers = null;
    }
    if (this.unsubChat) {
      this.unsubChat();
      this.unsubChat = null;
    }
    if (this.playerRef) {
      remove(this.playerRef).catch(() => {});
      this.playerRef = null;
    }
  }
}
