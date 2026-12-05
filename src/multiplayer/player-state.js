export const DEFAULT_ARENA_RADIUS = 3.0;
export const MIN_PLAYER_SCALE = 0.25;
export const MAX_PLAYER_SCALE = 3.0;

/**
 * Sanitize a user-provided nickname into a safe, non-empty display name.
 */
export function sanitizePlayerName(rawName, fallbackSuffix = "Guest") {
  const cleaned = String(rawName ?? "")
    .replace(/[<>&"'`]/g, "")
    .trim()
    .slice(0, 18);
  return cleaned || `Player-${String(fallbackSuffix).slice(0, 4)}`;
}

/**
 * Clamp a 2D arena position (x, z) inside a circular boundary.
 */
export function clampPosition(x, z, arenaRadius = DEFAULT_ARENA_RADIUS) {
  const nx = Number.isFinite(x) ? x : 0;
  const nz = Number.isFinite(z) ? z : 0;
  const dist = Math.hypot(nx, nz);
  if (dist <= arenaRadius || dist === 0) {
    return { x: nx, z: nz };
  }
  const ratio = arenaRadius / dist;
  return { x: nx * ratio, z: nz * ratio };
}

/**
 * Clamp player scale to safe bounds.
 */
export function clampScale(scale) {
  const num = Number(scale);
  if (!Number.isFinite(num)) return 1.0;
  return Math.max(MIN_PLAYER_SCALE, Math.min(MAX_PLAYER_SCALE, num));
}

/**
 * Build a normalized player state payload for Firebase Realtime Database.
 */
export function createPlayerPayload({
  uid,
  name,
  modelId = "lion",
  x = 0,
  z = 0,
  rotationY = 0,
  scale = 1.0,
  isPlaying = true,
  now = Date.now(),
}) {
  if (!uid) {
    throw new Error("uid is required to create a player payload");
  }
  const pos = clampPosition(x, z);
  return {
    uid: String(uid),
    name: sanitizePlayerName(name, String(uid).slice(-4)),
    modelId: String(modelId || "lion"),
    x: Number(pos.x.toFixed(4)),
    z: Number(pos.z.toFixed(4)),
    rotationY: Number((Number.isFinite(rotationY) ? rotationY : 0).toFixed(4)),
    scale: Number(clampScale(scale).toFixed(4)),
    isPlaying: Boolean(isPlaying),
    updatedAt: now,
  };
}

/**
 * Diff incoming Firebase players map against currently spawned remote player IDs.
 * Excludes localUid and stale/invalid entries.
 */
export function diffRemotePlayers(localUid, playersMap, activeRemoteIds) {
  const safeMap = playersMap && typeof playersMap === "object" ? playersMap : {};
  const toSpawn = [];
  const toUpdate = [];
  const seenRemoteIds = new Set();

  for (const [uid, data] of Object.entries(safeMap)) {
    if (!uid || uid === localUid || !data || typeof data !== "object") {
      continue;
    }
    seenRemoteIds.add(uid);
    const normalized = createPlayerPayload({ ...data, uid });
    if (activeRemoteIds.has(uid)) {
      toUpdate.push(normalized);
    } else {
      toSpawn.push(normalized);
    }
  }

  const toRemove = [];
  for (const existingUid of activeRemoteIds) {
    if (!seenRemoteIds.has(existingUid)) {
      toRemove.push(existingUid);
    }
  }

  return { toSpawn, toUpdate, toRemove };
}
