import {
  ref,
  set,
  update,
  remove,
  onValue,
  onDisconnect,
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-database.js";
import { db, ensureSignedIn } from "../config/firebase.js";
import { createPlayerPayload, sanitizePlayerName } from "./player-state.js";

export class MultiplayerService {
  constructor(roomId = "christmas-arena") {
    this.roomId = roomId;
    this.localUid = null;
    this.playerRef = null;
    this.roomPlayersRef = ref(db, `rooms/${roomId}/players`);
    this.unsubscribe = null;
    this.localState = null;
    this._lastWriteAt = 0;
    this._pendingTimer = null;
  }

  async join({ playerName, modelId = "lion", onPlayersChange, onError }) {
    const user = await ensureSignedIn();
    this.localUid = user.uid;
    this.playerRef = ref(db, `rooms/${this.roomId}/players/${this.localUid}`);

    // Randomize initial spawn slightly so players don't overlap at (0, 0)
    const angle = Math.random() * Math.PI * 2;
    const radius = 0.45 + Math.random() * 0.55;
    this.localState = createPlayerPayload({
      uid: this.localUid,
      name: sanitizePlayerName(playerName, this.localUid.slice(-4)),
      modelId,
      x: Math.cos(angle) * radius,
      z: Math.sin(angle) * radius,
      rotationY: 0,
      scale: 1.0,
      isPlaying: true,
    });

    await onDisconnect(this.playerRef).remove();
    await set(this.playerRef, this.localState);

    this.unsubscribe = onValue(
      this.roomPlayersRef,
      (snapshot) => {
        const playersMap = snapshot.val() || {};
        onPlayersChange?.(playersMap, this.localUid);
      },
      (err) => {
        console.warn("[Multiplayer] RTDB listener error:", err);
        onError?.(err);
      }
    );

    return this.localState;
  }

  updateLocal(patch, immediate = false) {
    if (!this.playerRef || !this.localState) return;

    this.localState = createPlayerPayload({
      ...this.localState,
      ...patch,
      uid: this.localUid,
      now: Date.now(),
    });

    const flush = () => {
      this._lastWriteAt = Date.now();
      this._pendingTimer = null;
      update(this.playerRef, this.localState).catch((err) => {
        console.warn("[Multiplayer] Update failed:", err.message);
      });
    };

    const elapsed = Date.now() - this._lastWriteAt;
    if (immediate || elapsed >= 60) {
      if (this._pendingTimer) {
        clearTimeout(this._pendingTimer);
        this._pendingTimer = null;
      }
      flush();
    } else if (!this._pendingTimer) {
      this._pendingTimer = setTimeout(flush, 60 - elapsed);
    }
  }

  async leave() {
    if (this._pendingTimer) {
      clearTimeout(this._pendingTimer);
      this._pendingTimer = null;
    }
    if (this.unsubscribe) {
      this.unsubscribe();
      this.unsubscribe = null;
    }
    if (this.playerRef) {
      try {
        await remove(this.playerRef);
      } catch {
        // Ignore cleanup errors on unload
      }
      this.playerRef = null;
    }
    this.localUid = null;
  }
}
