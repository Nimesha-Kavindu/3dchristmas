import * as THREE from "three";
import { ARButton } from "three/addons/webxr/ARButton.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";

import { MODELS } from "./config/models.js";
import { MultiplayerService } from "./multiplayer/multiplayer-service.js";
import { clampPosition, diffRemotePlayers } from "./multiplayer/player-state.js";

// ============================================================================
// 1. DOM REFERENCES
// ============================================================================
const canvasContainer = document.getElementById("canvas-container");
const uiOverlay = document.getElementById("ui-overlay");
const iosArBridge = document.getElementById("ios-ar-bridge");
const arCtaRow = document.querySelector(".ar-cta-row");

const joinModal = document.getElementById("join-modal");
const joinForm = document.getElementById("join-form");
const playerNameInput = document.getElementById("player-name-input");
const btnJoinArena = document.getElementById("btn-join-arena");
const btnPlaySolo = document.getElementById("btn-play-solo");
const joinStatusEl = document.getElementById("join-status");
const playersOnlinePill = document.getElementById("players-online-pill");

const titleEl = document.getElementById("active-model-title");
const subEl = document.getElementById("active-model-sub");
const btnPlayToggle = document.getElementById("btn-play-toggle");
const btnResetView = document.getElementById("btn-reset-view");
const btnExitAr = document.getElementById("btn-exit-ar");

const arStatusPill = document.getElementById("ar-status-pill");
const arStatusDot = document.getElementById("ar-status-dot");
const arStatusText = document.getElementById("ar-status-text");

const loaderCard = document.getElementById("loader-card");
const loaderLabel = document.getElementById("loader-label");
const loaderPercent = document.getElementById("loader-percent");
const progressFill = document.getElementById("progress-fill");
const toastBanner = document.getElementById("toast-banner");

const btnEnterAr = document.getElementById("btn-enter-ar");
const btnIosAr = document.getElementById("btn-ios-ar");
const btnReposition = document.getElementById("btn-reposition");

const btnMoveLeft = document.getElementById("btn-move-left");
const btnMoveUp = document.getElementById("btn-move-up");
const btnMoveDown = document.getElementById("btn-move-down");
const btnMoveRight = document.getElementById("btn-move-right");

const btnScaleDown = document.getElementById("btn-scale-down");
const btnScaleUp = document.getElementById("btn-scale-up");
const scaleReadout = document.getElementById("scale-readout");
const btnRotLeft = document.getElementById("btn-rot-left");
const btnRotRight = document.getElementById("btn-rot-right");
const modelSwitcher = document.getElementById("model-switcher");

// Prevent UI taps from firing WebXR floor select
[document.querySelector(".top-bar"), document.querySelector(".bottom-dock")].forEach(
  (region) => {
    if (region) {
      region.addEventListener("beforexrselect", (ev) => ev.preventDefault());
    }
  }
);

let toastTimer = null;
function showToast(msg, durationMs = 5000) {
  toastBanner.textContent = msg;
  toastBanner.classList.remove("hidden");
  clearTimeout(toastTimer);
  if (durationMs > 0) {
    toastTimer = setTimeout(() => toastBanner.classList.add("hidden"), durationMs);
  }
}

// ============================================================================
// 2. THREE.JS SCENE, RENDERER & LIGHTING
// ============================================================================
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
  70,
  window.innerWidth / window.innerHeight,
  0.01,
  20
);
camera.position.set(0.0, 0.75, 1.85);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.xr.enabled = true;
canvasContainer.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.target.set(0, 0.26, 0);
controls.minDistance = 0.3;
controls.maxDistance = 6.0;
controls.maxPolarAngle = Math.PI * 0.49;

const hemiLight = new THREE.HemisphereLight(0xffffff, 0xbbbbff, 2.2);
hemiLight.position.set(0.5, 1, 0.25);
scene.add(hemiLight);

const dirLight = new THREE.DirectionalLight(0xfff6e5, 1.3);
dirLight.position.set(1.5, 3.0, 1.8);
scene.add(dirLight);

// Shared Arena Stage (placed via reticle on tap in AR, or origin in 3D)
const stageAnchor = new THREE.Group();
scene.add(stageAnchor);

const arenaRing = new THREE.Mesh(
  new THREE.RingGeometry(2.95, 3.02, 72),
  new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
  })
);
arenaRing.rotation.x = -Math.PI / 2;
arenaRing.position.y = 0.002;
stageAnchor.add(arenaRing);

// Local player root & transform group
const localPlayerPosGroup = new THREE.Group();
stageAnchor.add(localPlayerPosGroup);

const userTransformGroup = new THREE.Group();
localPlayerPosGroup.add(userTransformGroup);

const modelSlot = new THREE.Group();
userTransformGroup.add(modelSlot);

// Remote players container inside the same shared arena
const remotePlayersGroup = new THREE.Group();
stageAnchor.add(remotePlayersGroup);

function createSoftShadowTexture() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0.0, "rgba(0, 0, 0, 0.42)");
  grad.addColorStop(0.55, "rgba(0, 0, 0, 0.16)");
  grad.addColorStop(1.0, "rgba(0, 0, 0, 0.0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

const sharedShadowTexture = createSoftShadowTexture();
const sharedShadowMaterial = new THREE.MeshBasicMaterial({
  map: sharedShadowTexture,
  transparent: true,
  depthWrite: false,
});

const contactShadow = new THREE.Mesh(
  new THREE.PlaneGeometry(0.85, 0.85),
  sharedShadowMaterial
);
contactShadow.rotation.x = -Math.PI / 2;
contactShadow.position.y = 0.002;
userTransformGroup.add(contactShadow);

const studioRing = new THREE.Mesh(
  new THREE.RingGeometry(0.42, 0.445, 56),
  new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.35,
    side: THREE.DoubleSide,
  })
);
studioRing.rotation.x = -Math.PI / 2;
studioRing.position.y = 0.003;
userTransformGroup.add(studioRing);

function createNameplateSprite(label) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "rgba(10, 15, 28, 0.78)";
  ctx.beginPath();
  ctx.roundRect(12, 10, 232, 44, 22);
  ctx.fill();

  ctx.strokeStyle = "rgba(251, 191, 36, 0.75)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 24px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 128, 33, 210);

  const texture = new THREE.CanvasTexture(canvas);
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(0.55, 0.14, 1);
  sprite.position.set(0, 0.82, 0);
  return sprite;
}

// ============================================================================
// 3. WEBXR HIT-TEST RETICLE & CONTROLLERS
// ============================================================================
const reticle = new THREE.Mesh(
  new THREE.RingGeometry(0.15, 0.2, 32).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })
);
reticle.matrixAutoUpdate = false;
reticle.visible = false;
scene.add(reticle);

let hitTestSource = null;
let hitTestSourceRequested = false;
let isInAr = false;
let isModelPlacedInAr = false;
const _camWorldPos = new THREE.Vector3();

function setArStatus(state) {
  if (state === "hidden") {
    arStatusPill.classList.add("hidden");
    return;
  }
  arStatusPill.classList.remove("hidden");
  if (state === "scanning") {
    arStatusDot.classList.remove("ready");
    arStatusText.textContent = "Move phone slowly to detect a surface...";
  } else if (state === "ready") {
    arStatusDot.classList.add("ready");
    arStatusText.textContent = "Tap screen to place arena";
  }
}

function onSelect() {
  if (!isInAr || !reticle.visible) return;
  reticle.matrix.decompose(stageAnchor.position, stageAnchor.quaternion, stageAnchor.scale);

  const xrCam = renderer.xr.getCamera();
  xrCam.getWorldPosition(_camWorldPos);
  userTransformGroup.rotation.y = Math.atan2(
    _camWorldPos.x - stageAnchor.position.x,
    _camWorldPos.z - stageAnchor.position.z
  );

  stageAnchor.visible = true;
  isModelPlacedInAr = true;
  popInProgress = 0.0;
  reticle.visible = false;

  setArStatus("hidden");
  btnReposition.classList.remove("hidden");
}

const controller1 = renderer.xr.getController(0);
controller1.addEventListener("select", onSelect);
scene.add(controller1);

const controller2 = renderer.xr.getController(1);
controller2.addEventListener("select", onSelect);
scene.add(controller2);

btnEnterAr.classList.add("hidden");
btnExitAr.classList.add("hidden");

async function setupArEntry() {
  const ua = navigator.userAgent || "";
  const isIOS =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  let webxrSupported = false;
  if (navigator.xr && typeof navigator.xr.isSessionSupported === "function") {
    try {
      webxrSupported = await navigator.xr.isSessionSupported("immersive-ar");
    } catch {
      webxrSupported = false;
    }
  }

  if (webxrSupported) {
    const arBtn = ARButton.createButton(renderer, {
      requiredFeatures: ["hit-test"],
      optionalFeatures: ["dom-overlay"],
      domOverlay: { root: uiOverlay },
    });
    arCtaRow.prepend(arBtn);
  } else if (isIOS) {
    btnIosAr.classList.remove("hidden");
    btnIosAr.addEventListener("click", () => {
      if (iosArBridge && typeof iosArBridge.activateAR === "function") {
        iosArBridge.activateAR();
      } else {
        showToast("Open this page in Safari on iPhone/iPad to view in AR.");
      }
    });
  }
}

renderer.xr.addEventListener("sessionstart", () => {
  isInAr = true;
  isModelPlacedInAr = false;
  document.body.classList.add("xr-active");

  controls.enabled = false;
  studioRing.visible = false;
  arenaRing.visible = false;
  stageAnchor.visible = false;
  reticle.visible = false;
  btnReposition.classList.add("hidden");
  setArStatus("scanning");
});

renderer.xr.addEventListener("sessionend", () => {
  isInAr = false;
  isModelPlacedInAr = false;
  hitTestSourceRequested = false;
  hitTestSource = null;
  reticle.visible = false;

  document.body.classList.remove("xr-active");
  setArStatus("hidden");
  btnReposition.classList.add("hidden");

  stageAnchor.position.set(0, 0, 0);
  stageAnchor.quaternion.identity();
  stageAnchor.scale.set(1, 1, 1);
  stageAnchor.visible = true;
  studioRing.visible = true;
  arenaRing.visible = true;
  controls.enabled = true;
});

btnReposition.addEventListener("click", (e) => {
  e.stopPropagation();
  if (!isInAr) return;
  isModelPlacedInAr = false;
  stageAnchor.visible = false;
  reticle.visible = false;
  btnReposition.classList.add("hidden");
  setArStatus("scanning");
});

// ============================================================================
// 4. GLTF + DRACO + MESHOPT LOADER WITH CACHING
// ============================================================================
const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.7/");
dracoLoader.preload();

const gltfLoader = new GLTFLoader();
gltfLoader.setDRACOLoader(dracoLoader);
gltfLoader.setMeshoptDecoder(MeshoptDecoder);

const modelCache = new Map();
let activeEntry = null;
let activeModelId = MODELS[0].id;
let loadRequestToken = 0;
let isPlaying = true;

function setLoaderProgress(visible, labelText = "Loading...", pct = 0) {
  if (!visible) {
    loaderCard.classList.add("hidden");
    return;
  }
  loaderCard.classList.remove("hidden");
  loaderLabel.textContent = labelText;
  const clamped = Math.max(0, Math.min(100, Math.round(pct)));
  loaderPercent.textContent = `${clamped}%`;
  progressFill.style.width = `${clamped}%`;
}

function loadGltfWithProgress(url, modelName) {
  return new Promise((resolve, reject) => {
    gltfLoader.load(
      url,
      (gltf) => resolve(gltf),
      (xhr) => {
        if (xhr.lengthComputable && xhr.total > 0) {
          setLoaderProgress(true, `Loading ${modelName}...`, (xhr.loaded / xhr.total) * 100);
        } else {
          const mb = (xhr.loaded / (1024 * 1024)).toFixed(1);
          loaderCard.classList.remove("hidden");
          loaderLabel.textContent = `Loading ${modelName} (${mb} MB)...`;
          loaderPercent.textContent = "";
          progressFill.style.width = "68%";
        }
      },
      (err) => reject(err)
    );
  });
}

async function fetchAndPrepareModel(cfg) {
  if (modelCache.has(cfg.id)) {
    return modelCache.get(cfg.id);
  }

  setLoaderProgress(true, `Loading ${cfg.name}...`, 4);

  let gltf = null;
  let resolvedUrl = cfg.paths[0];
  let lastErr = null;

  for (const candidateUrl of cfg.paths) {
    try {
      gltf = await loadGltfWithProgress(candidateUrl, cfg.name);
      resolvedUrl = candidateUrl;
      break;
    } catch (err) {
      lastErr = err;
    }
  }

  if (!gltf) {
    throw lastErr || new Error(`Could not load ${cfg.paths[0]}`);
  }

  const root = gltf.scene;
  root.traverse((node) => {
    if (node.isMesh) {
      node.frustumCulled = false;
    }
  });

  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());

  const rawHeight = Math.max(size.y, 0.001);
  const normScale = cfg.arHeight / rawHeight;

  const wrapper = new THREE.Group();
  wrapper.name = `Model_${cfg.id}`;
  root.scale.setScalar(normScale);
  root.position.set(
    -center.x * normScale,
    -box.min.y * normScale,
    -center.z * normScale
  );
  wrapper.add(root);

  const animations = gltf.animations || [];
  let mixer = null;
  const hasAnimations = animations.length > 0;
  if (hasAnimations) {
    mixer = new THREE.AnimationMixer(root);
    animations.forEach((clip) => mixer.clipAction(clip).play());
  }

  const entry = { cfg, wrapper, root, animations, mixer, hasAnimations, resolvedUrl };
  modelCache.set(cfg.id, entry);
  return entry;
}

async function selectModel(modelId) {
  const cfg = MODELS.find((m) => m.id === modelId) || MODELS[0];
  activeModelId = cfg.id;
  const token = ++loadRequestToken;

  document.querySelectorAll(".model-pill").forEach((pill) => {
    const active = pill.dataset.id === cfg.id;
    pill.classList.toggle("active", active);
    pill.setAttribute("aria-pressed", String(active));
  });

  titleEl.textContent = `${cfg.emoji} ${cfg.name}`;
  subEl.textContent = cfg.subtitle;
  toastBanner.classList.add("hidden");

  try {
    const entry = await fetchAndPrepareModel(cfg);
    if (token !== loadRequestToken) return;

    setLoaderProgress(false);
    modelSlot.clear();
    modelSlot.add(entry.wrapper);
    activeEntry = entry;

    btnPlayToggle.classList.toggle("hidden", !entry.hasAnimations);
    btnPlayToggle.disabled = !entry.hasAnimations;
    btnPlayToggle.textContent = isPlaying ? "⏸" : "▶";

    if (iosArBridge) {
      iosArBridge.setAttribute("src", entry.resolvedUrl);
    }

    popInProgress = 0.0;
    multiplayer.updateLocal({ modelId: cfg.id }, true);

    if (!isInAr) {
      controls.target.set(localPlayerPosGroup.position.x, cfg.arHeight * 0.45, localPlayerPosGroup.position.z);
      controls.update();
    }
  } catch (err) {
    if (token !== loadRequestToken) return;
    console.error("Model load error:", err);
    setLoaderProgress(false);
    showToast(`Could not load ${cfg.name}. Check ${cfg.paths[0]}.`, 7000);
  }
}

function buildModelPills() {
  modelSwitcher.innerHTML = "";
  modelSwitcher.classList.remove("hidden");
  MODELS.forEach((m) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "model-pill";
    btn.dataset.id = m.id;
    btn.innerHTML = `<span class="pill-emoji" aria-hidden="true">${m.emoji}</span><span>${m.name}</span>`;
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      selectModel(m.id);
    });
    modelSwitcher.appendChild(btn);
  });
}

// ============================================================================
// 5. MULTIPLAYER SYNC & REMOTE AVATAR SPAWNING
// ============================================================================
const multiplayer = new MultiplayerService("christmas-arena");
const remotePlayers = new Map(); // uid -> { group, transformGroup, modelHolder, mixer, data, loadingModelId }
let localNameSprite = null;

async function attachRemoteModel(remoteEntry, modelId) {
  if (remoteEntry.loadingModelId === modelId) return;
  remoteEntry.loadingModelId = modelId;

  const cfg = MODELS.find((m) => m.id === modelId) || MODELS[0];
  try {
    const prepared = await fetchAndPrepareModel(cfg);
    if (!remotePlayers.has(remoteEntry.data.uid)) return;

    remoteEntry.modelHolder.clear();
    const clonedWrapper = SkeletonUtils.clone(prepared.wrapper);
    remoteEntry.modelHolder.add(clonedWrapper);

    remoteEntry.mixer = null;
    if (prepared.animations.length > 0) {
      const clonedRoot = clonedWrapper.children[0] || clonedWrapper;
      remoteEntry.mixer = new THREE.AnimationMixer(clonedRoot);
      prepared.animations.forEach((clip) => remoteEntry.mixer.clipAction(clip).play());
    }
  } catch (err) {
    console.warn(`[Multiplayer] Failed to load remote model ${modelId}:`, err);
  }
}

function handlePlayersSnapshot(playersMap, localUid) {
  const totalOnline = Object.keys(playersMap || {}).length;
  playersOnlinePill.textContent = `👥 ${totalOnline} Online`;

  const { toSpawn, toUpdate, toRemove } = diffRemotePlayers(
    localUid,
    playersMap,
    new Set(remotePlayers.keys())
  );

  for (const uid of toRemove) {
    const entry = remotePlayers.get(uid);
    if (entry) {
      remotePlayersGroup.remove(entry.group);
      remotePlayers.delete(uid);
    }
  }

  for (const p of toSpawn) {
    const group = new THREE.Group();
    group.position.set(p.x, 0, p.z);

    const transformGroup = new THREE.Group();
    transformGroup.rotation.y = p.rotationY;
    transformGroup.scale.setScalar(p.scale);
    group.add(transformGroup);

    const modelHolder = new THREE.Group();
    transformGroup.add(modelHolder);

    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.85, 0.85),
      sharedShadowMaterial
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.002;
    transformGroup.add(shadow);

    const nameplate = createNameplateSprite(p.name);
    group.add(nameplate);

    remotePlayersGroup.add(group);

    const remoteEntry = {
      group,
      transformGroup,
      modelHolder,
      mixer: null,
      data: p,
      loadingModelId: null,
    };
    remotePlayers.set(p.uid, remoteEntry);
    attachRemoteModel(remoteEntry, p.modelId);
  }

  for (const p of toUpdate) {
    const entry = remotePlayers.get(p.uid);
    if (!entry) continue;
    const prevModelId = entry.data.modelId;
    entry.data = p;
    if (prevModelId !== p.modelId) {
      attachRemoteModel(entry, p.modelId);
    }
  }
}

function withTimeout(promise, ms, label) {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error(`${label} timed out (${ms / 1000}s)`)), ms)
    ),
  ]);
}

btnPlaySolo.addEventListener("click", () => {
  joinModal.classList.add("hidden");
  playersOnlinePill.textContent = "👤 Solo Mode";
  showToast("Playing in Solo 3D/AR mode (WASD / arrows to move).", 3500);
});

joinForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  btnJoinArena.disabled = true;
  joinStatusEl.textContent = "Signing in to Firebase...";

  try {
    const localState = await withTimeout(
      multiplayer.join({
        playerName: playerNameInput.value,
        modelId: activeModelId,
        onPlayersChange: handlePlayersSnapshot,
        onError: (err) => showToast(`Realtime DB error: ${err.message}`, 6000),
      }),
      8000,
      "Firebase connection"
    );

    localPlayerPosGroup.position.set(localState.x, 0, localState.z);
    if (localNameSprite) {
      localPlayerPosGroup.remove(localNameSprite);
    }
    localNameSprite = createNameplateSprite(`${localState.name} (You)`);
    localPlayerPosGroup.add(localNameSprite);

    joinModal.classList.add("hidden");
    showToast(`Joined as ${localState.name}! Use WASD / arrows to move.`, 4000);
  } catch (err) {
    console.error("Join failed:", err);
    joinStatusEl.textContent = `Could not join: ${err.message}. Check Firebase Auth/RTDB or Play Solo.`;
    btnJoinArena.disabled = false;
  }
});

window.addEventListener("beforeunload", () => {
  multiplayer.leave();
});

// ============================================================================
// 6. TRANSFORM & MOVEMENT CONTROLS
// ============================================================================
let userScale = 1.0;
let popInProgress = 1.0;
const MIN_SCALE = 0.25;
const MAX_SCALE = 3.0;

function applyUserScale(nextScale) {
  userScale = THREE.MathUtils.clamp(nextScale, MIN_SCALE, MAX_SCALE);
  userTransformGroup.scale.setScalar(userScale);
  scaleReadout.textContent = `${Math.round(userScale * 100)}%`;
}

function moveLocalPlayer(dx, dz) {
  const next = clampPosition(
    localPlayerPosGroup.position.x + dx,
    localPlayerPosGroup.position.z + dz
  );
  localPlayerPosGroup.position.set(next.x, 0, next.z);
  multiplayer.updateLocal({ x: next.x, z: next.z });
  if (!isInAr) {
    controls.target.set(next.x, (activeEntry?.cfg.arHeight || 0.55) * 0.45, next.z);
  }
}

const MOVE_STEP = 0.25;
btnMoveLeft.addEventListener("click", (e) => {
  e.stopPropagation();
  moveLocalPlayer(-MOVE_STEP, 0);
});
btnMoveRight.addEventListener("click", (e) => {
  e.stopPropagation();
  moveLocalPlayer(MOVE_STEP, 0);
});
btnMoveUp.addEventListener("click", (e) => {
  e.stopPropagation();
  moveLocalPlayer(0, -MOVE_STEP);
});
btnMoveDown.addEventListener("click", (e) => {
  e.stopPropagation();
  moveLocalPlayer(0, MOVE_STEP);
});

const pressedKeys = new Set();
window.addEventListener("keydown", (e) => {
  if (!e.key || document.activeElement === playerNameInput) return;
  pressedKeys.add(e.key.toLowerCase());
});
window.addEventListener("keyup", (e) => {
  if (!e.key) return;
  pressedKeys.delete(e.key.toLowerCase());
});

btnScaleDown.addEventListener("click", (e) => {
  e.stopPropagation();
  applyUserScale(userScale * 0.85);
  multiplayer.updateLocal({ scale: userScale }, true);
});

btnScaleUp.addEventListener("click", (e) => {
  e.stopPropagation();
  applyUserScale(userScale * 1.18);
  multiplayer.updateLocal({ scale: userScale }, true);
});

btnRotLeft.addEventListener("click", (e) => {
  e.stopPropagation();
  userTransformGroup.rotation.y -= Math.PI / 6;
  multiplayer.updateLocal({ rotationY: userTransformGroup.rotation.y }, true);
});

btnRotRight.addEventListener("click", (e) => {
  e.stopPropagation();
  userTransformGroup.rotation.y += Math.PI / 6;
  multiplayer.updateLocal({ rotationY: userTransformGroup.rotation.y }, true);
});

btnPlayToggle.addEventListener("click", (e) => {
  e.stopPropagation();
  if (!activeEntry || !activeEntry.hasAnimations) return;
  isPlaying = !isPlaying;
  btnPlayToggle.textContent = isPlaying ? "⏸" : "▶";
  multiplayer.updateLocal({ isPlaying }, true);
});

btnResetView.addEventListener("click", (e) => {
  e.stopPropagation();
  applyUserScale(1.0);
  userTransformGroup.rotation.y = 0;
  localPlayerPosGroup.position.set(0, 0, 0);
  multiplayer.updateLocal({ x: 0, z: 0, rotationY: 0, scale: 1.0 }, true);
  if (!isInAr) {
    const h = activeEntry ? activeEntry.cfg.arHeight : 0.55;
    camera.position.set(0.0, h + 0.2, 1.85);
    controls.target.set(0, h * 0.45, 0);
    controls.update();
  }
});

// ============================================================================
// 7. ANIMATION & RENDER LOOP
// ============================================================================
const clock = new THREE.Clock();

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

renderer.setAnimationLoop((_timestamp, frame) => {
  const dt = Math.min(clock.getDelta(), 0.05);

  // Smooth keyboard movement (WASD / Arrow keys)
  if (joinModal.classList.contains("hidden") && pressedKeys.size > 0) {
    let vx = 0;
    let vz = 0;
    if (pressedKeys.has("w") || pressedKeys.has("arrowup")) vz -= 1;
    if (pressedKeys.has("s") || pressedKeys.has("arrowdown")) vz += 1;
    if (pressedKeys.has("a") || pressedKeys.has("arrowleft")) vx -= 1;
    if (pressedKeys.has("d") || pressedKeys.has("arrowright")) vx += 1;
    if (vx !== 0 || vz !== 0) {
      const len = Math.hypot(vx, vz);
      moveLocalPlayer((vx / len) * dt * 1.4, (vz / len) * dt * 1.4);
    }
  }

  if (popInProgress < 1.0) {
    popInProgress = Math.min(1.0, popInProgress + dt * 3.5);
    const easeOut = 1 - Math.pow(1 - popInProgress, 3);
    userTransformGroup.scale.setScalar(Math.max(0.01, userScale * easeOut));
  }

  if (isPlaying && activeEntry && activeEntry.mixer) {
    activeEntry.mixer.update(dt);
  }

  // Smoothly interpolate all remote players' positions, rotations, scales & animations
  const lerpAlpha = Math.min(1, dt * 10);
  for (const entry of remotePlayers.values()) {
    const target = entry.data;
    entry.group.position.x = THREE.MathUtils.lerp(entry.group.position.x, target.x, lerpAlpha);
    entry.group.position.z = THREE.MathUtils.lerp(entry.group.position.z, target.z, lerpAlpha);
    entry.transformGroup.rotation.y = THREE.MathUtils.lerp(
      entry.transformGroup.rotation.y,
      target.rotationY,
      lerpAlpha
    );
    const curScale = entry.transformGroup.scale.x;
    entry.transformGroup.scale.setScalar(THREE.MathUtils.lerp(curScale, target.scale, lerpAlpha));

    if (target.isPlaying && entry.mixer) {
      entry.mixer.update(dt);
    }
  }

  if (frame) {
    const referenceSpace = renderer.xr.getReferenceSpace();
    const session = renderer.xr.getSession();

    if (hitTestSourceRequested === false) {
      session.requestReferenceSpace("viewer").then((viewerSpace) => {
        session.requestHitTestSource({ space: viewerSpace }).then((source) => {
          hitTestSource = source;
        });
      });
      session.addEventListener("end", () => {
        hitTestSourceRequested = false;
        hitTestSource = null;
      });
      hitTestSourceRequested = true;
    }

    if (hitTestSource && !isModelPlacedInAr) {
      const hitTestResults = frame.getHitTestResults(hitTestSource);
      if (hitTestResults.length) {
        const hit = hitTestResults[0];
        reticle.visible = true;
        reticle.matrix.fromArray(hit.getPose(referenceSpace).transform.matrix);
        setArStatus("ready");
      } else {
        reticle.visible = false;
        setArStatus("scanning");
      }
    }
  } else if (controls.enabled) {
    controls.update();
  }

  renderer.render(scene, camera);
});

// ============================================================================
// 8. INITIALIZE
// ============================================================================
buildModelPills();
setupArEntry();

const initialParam = new URLSearchParams(window.location.search).get("model");
selectModel(initialParam || MODELS[0].id);
