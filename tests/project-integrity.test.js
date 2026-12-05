import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { MODELS } from "../src/config/models.js";
import {
  DEFAULT_ARENA_RADIUS,
  clampPosition,
  createPlayerPayload,
  diffRemotePlayers,
  sanitizePlayerName,
} from "../src/multiplayer/player-state.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

test("index.html local CSS, JS, and initial GLB references exist on disk", () => {
  const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  assert.match(html, /href="\.\/styles\/main\.css"/);
  assert.match(html, /src="\.\/src\/app\.js"/);
  assert.match(html, /src="\.\/glbs\/lion\.glb"/);

  assert.ok(fs.existsSync(path.join(ROOT, "styles/main.css")));
  assert.ok(fs.existsSync(path.join(ROOT, "src/app.js")));
  assert.ok(fs.existsSync(path.join(ROOT, "src/config/firebase.js")));
  assert.ok(fs.existsSync(path.join(ROOT, "src/multiplayer/multiplayer-service.js")));
  assert.ok(fs.existsSync(path.join(ROOT, "glbs/lion.glb")));
});

test("every model in MODELS has its primary GLB file present in glbs/", () => {
  for (const model of MODELS) {
    const primaryPath = path.join(ROOT, model.paths[0]);
    assert.ok(
      fs.existsSync(primaryPath),
      `Missing GLB file for ${model.id}: ${model.paths[0]}`
    );
    const stat = fs.statSync(primaryPath);
    assert.ok(stat.size > 1000, `GLB file looks empty for ${model.id}`);
  }
});

test("diffRemotePlayers handles empty rooms and full disconnects cleanly", () => {
  const active = new Set(["p2", "p3"]);
  const emptyDiff = diffRemotePlayers("p1", null, active);
  assert.deepEqual(emptyDiff.toSpawn, []);
  assert.deepEqual(emptyDiff.toUpdate, []);
  assert.deepEqual(emptyDiff.toRemove.sort(), ["p2", "p3"]);
});

test("sanitizePlayerName truncates long names to 18 chars", () => {
  const longName = "VeryLongChristmasPlayerName123";
  const result = sanitizePlayerName(longName);
  assert.equal(result.length, 18);
  assert.equal(result, "VeryLongChristmasP");
});

test("createPlayerPayload clamps out-of-bounds coordinates to arena radius", () => {
  const payload = createPlayerPayload({
    uid: "u-bounds",
    name: "Tester",
    x: 50,
    z: -50,
  });
  assert.ok(Math.hypot(payload.x, payload.z) <= DEFAULT_ARENA_RADIUS + 1e-3);
  const exact = clampPosition(0, 0);
  assert.deepEqual(exact, { x: 0, z: 0 });
});
