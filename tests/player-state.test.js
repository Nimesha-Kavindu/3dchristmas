import test from "node:test";
import assert from "node:assert/strict";

import { MODELS } from "../src/config/models.js";
import {
  DEFAULT_ARENA_RADIUS,
  MIN_PLAYER_SCALE,
  MAX_PLAYER_SCALE,
  sanitizePlayerName,
  clampPosition,
  clampScale,
  createPlayerPayload,
  diffRemotePlayers,
} from "../src/multiplayer/player-state.js";

test("sanitizePlayerName strips unsafe characters, trims, and falls back", () => {
  assert.equal(sanitizePlayerName("  Senidu  "), "Senidu");
  assert.equal(sanitizePlayerName("<script>alert(1)</script>"), "scriptalert(1)/scr");
  assert.equal(sanitizePlayerName("", "abcd"), "Player-abcd");
  assert.equal(sanitizePlayerName("   ", "123456"), "Player-1234");
});

test("clampPosition keeps points inside arena and clamps points outside", () => {
  assert.deepEqual(clampPosition(1, 1), { x: 1, z: 1 });

  const clamped = clampPosition(10, 0, DEFAULT_ARENA_RADIUS);
  assert.equal(clamped.x, DEFAULT_ARENA_RADIUS);
  assert.equal(clamped.z, 0);

  const diag = clampPosition(10, 10, DEFAULT_ARENA_RADIUS);
  assert.ok(Math.hypot(diag.x, diag.z) <= DEFAULT_ARENA_RADIUS + 1e-9);

  assert.deepEqual(clampPosition(Number.NaN, Infinity), { x: 0, z: 0 });
});

test("clampScale enforces min/max bounds", () => {
  assert.equal(clampScale(0.01), MIN_PLAYER_SCALE);
  assert.equal(clampScale(10), MAX_PLAYER_SCALE);
  assert.equal(clampScale(1.5), 1.5);
  assert.equal(clampScale("invalid"), 1.0);
});

test("createPlayerPayload normalizes fields and requires uid", () => {
  assert.throws(() => createPlayerPayload({ name: "NoUid" }), /uid is required/);

  const payload = createPlayerPayload({
    uid: "user-99",
    name: "  Alex ",
    modelId: "snowman",
    x: 1.23456,
    z: -0.5,
    rotationY: 1.57079,
    scale: 5.0,
    isPlaying: false,
    now: 1700000000000,
  });

  assert.deepEqual(payload, {
    uid: "user-99",
    name: "Alex",
    modelId: "snowman",
    x: 1.2346,
    z: -0.5,
    rotationY: 1.5708,
    scale: MAX_PLAYER_SCALE,
    isPlaying: false,
    updatedAt: 1700000000000,
  });
});

test("diffRemotePlayers computes spawn, update, and remove while excluding localUid", () => {
  const activeIds = new Set(["u2", "u_left"]);
  const playersMap = {
    u1: { name: "Me", modelId: "lion", x: 0, z: 0 },
    u2: { name: "Bob", modelId: "santa", x: 1, z: 0 },
    u3: { name: "Cara", modelId: "snowman", x: -1, z: 0.5 },
    bad: null,
  };

  const diff = diffRemotePlayers("u1", playersMap, activeIds);
  assert.equal(diff.toSpawn.length, 1);
  assert.equal(diff.toSpawn[0].uid, "u3");
  assert.equal(diff.toSpawn[0].modelId, "snowman");

  assert.equal(diff.toUpdate.length, 1);
  assert.equal(diff.toUpdate[0].uid, "u2");
  assert.equal(diff.toUpdate[0].modelId, "santa");

  assert.deepEqual(diff.toRemove, ["u_left"]);
});

test("MODELS catalog has valid unique entries", () => {
  assert.ok(MODELS.length >= 3);
  const ids = new Set();
  for (const m of MODELS) {
    assert.ok(m.id && !ids.has(m.id));
    ids.add(m.id);
    assert.ok(Array.isArray(m.paths) && m.paths.length > 0);
    assert.ok(typeof m.arHeight === "number" && m.arHeight > 0);
  }
});
