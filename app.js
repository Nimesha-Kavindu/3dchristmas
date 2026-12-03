import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

// ============================================================================
// 1. MODEL CATALOG (Relative paths for GitHub Pages subdirectories)
//    Tries ./models/... or ./glbs/... automatically so either folder works!
// ============================================================================
const MODELS = [
  {
    id: "cart",
    name: "Santa's Sleigh",
    subtitle: "Animated sleigh, Santa & trotting reindeer",
    emoji: "🛷",
    paths: ["./glbs/cart.glb", "./models/cart.glb"],
    arHeight: 0.55
  },
  {
    id: "tree",
    name: "Christmas Tree",
    subtitle: "Decorated pine tree with moving toy train",
    emoji: "🎄",
    paths: ["./glbs/tree.glb", "./models/tree.glb"],
    arHeight: 0.68
  },
  {
    id: "santa",
    name: "Santa Claus",
    subtitle: "Festive Santa ringing his brass handbell",
    emoji: "🎅",
    paths: ["./glbs/santa.glb", "./models/santa.glb"],
    arHeight: 0.62
  },
  {
    id: "ginger",
    name: "Gingerbread",
    subtitle: "Animated gingerbread cookie with candy cane",
    emoji: "🍪",
    paths: ["./glbs/ginger.glb", "./models/ginger.glb"],
    arHeight: 0.48
  },
  {
    id: "snowman",
    name: "Snowman",
    subtitle: "Cheerful winter snowman",
    emoji: "⛄",
    paths: ["./glbs/snowman.glb", "./models/snowman.glb"],
    arHeight: 0.54
  },
  {
    id: "bethlehem",
    name: "Bethlehem",
    subtitle: "Bethlehem Nativity diorama",
    emoji: "⭐",
    paths: ["./glbs/bethlehem.glb", "./models/bethlehem.glb"],
    arHeight: 0.50
  },
  {
    id: "village",
    name: "Full Village",
    subtitle: "Complete Christmas scene with flying sleigh",
    emoji: "🏔️",
    paths: ["./village.glb", "./models/village.glb", "./glbs/village.glb"],
    arHeight: 0.72
  }
];

// ============================================================================
// 2. DOM REFERENCES
// ============================================================================
const canvasContainer = document.getElementById("canvas-container");
const uiOverlay = document.getElementById("ui-overlay");
const iosArBridge = document.getElementById("ios-ar-bridge");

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

const btnScaleDown = document.getElementById("btn-scale-down");
const btnScaleUp = document.getElementById("btn-scale-up");
const scaleReadout = document.getElementById("scale-readout");
const btnRotLeft = document.getElementById("btn-rot-left");
const btnRotRight = document.getElementById("btn-rot-right");
const modelSwitcher = document.getElementById("model-switcher");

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
// 3. THREE.JS SCENE, RENDERER & MOBILE-FIRST LIGHTING
// ============================================================================
const renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: true,
  powerPreference: "high-performance"
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.xr.enabled = true;
canvasContainer.appendChild(renderer.domElement);

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
  48,
  window.innerWidth / window.innerHeight,
  0.01,
  50
);
camera.position.set(0.0, 0.58, 1.45);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.target.set(0, 0.26, 0);
controls.minDistance = 0.35;
controls.maxDistance = 4.5;
controls.maxPolarAngle = Math.PI * 0.49;

// Lightweight festive lighting: HemisphereLight + single 1024x1024 shadow DirectionalLight
const hemiLight = new THREE.HemisphereLight(0xf0f6ff, 0x3d2e28, 1.35);
scene.add(hemiLight);

const dirLight = new THREE.DirectionalLight(0xfff6e5, 1.9);
dirLight.position.set(1.8, 3.4, 2.0);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(1024, 1024);
dirLight.shadow.camera.near = 0.2;
dirLight.shadow.camera.far = 9.0;
const shadowBounds = 1.1;
dirLight.shadow.camera.left = -shadowBounds;
dirLight.shadow.camera.right = shadowBounds;
dirLight.shadow.camera.top = shadowBounds;
dirLight.shadow.camera.bottom = -shadowBounds;
dirLight.shadow.bias = -0.0005;
scene.add(dirLight);
scene.add(dirLight.target);

// Stage Anchor (moves to real floor/table in AR, sits at origin in 3D preview)
const stageAnchor = new THREE.Group();
scene.add(stageAnchor);

// User Transform Group (handles scale +/-, pinch & rotation cleanly)
const userTransformGroup = new THREE.Group();
stageAnchor.add(userTransformGroup);

// Active Model Holder (never spawns duplicates!)
const modelSlot = new THREE.Group();
userTransformGroup.add(modelSlot);

// Transparent Shadow-Catcher Plane underneath placed model (y = 0)
const shadowCatcher = new THREE.Mesh(
  new THREE.CircleGeometry(0.85, 40),
  new THREE.ShadowMaterial({ opacity: 0.34 })
);
shadowCatcher.rotation.x = -Math.PI / 2;
shadowCatcher.position.y = 0.001;
shadowCatcher.receiveShadow = true;
userTransformGroup.add(shadowCatcher);

// Subtle frosty studio ring (shown in 3D preview only, hidden in AR)
const studioRing = new THREE.Mesh(
  new THREE.RingGeometry(0.42, 0.445, 56),
  new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide
  })
);
studioRing.rotation.x = -Math.PI / 2;
studioRing.position.y = 0.002;
userTransformGroup.add(studioRing);

// ============================================================================
// 4. LIGHTWEIGHT ANIMATED 3D RETICLE (FLOOR & TABLE HIT-TEST RING)
// ============================================================================
const reticle = new THREE.Group();
reticle.visible = false;

const reticleOuter = new THREE.Mesh(
  new THREE.RingGeometry(0.095, 0.12, 40).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide })
);
const reticleInner = new THREE.Mesh(
  new THREE.CircleGeometry(0.022, 24).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: 0x22c55e, side: THREE.DoubleSide })
);
// 4 subtle cardinal ticks around the ring
const reticleTicks = new THREE.Group();
for (let i = 0; i < 4; i++) {
  const start = (i * Math.PI) / 2 - 0.18;
  const tick = new THREE.Mesh(
    new THREE.RingGeometry(0.132, 0.142, 10, 1, start, 0.36).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
  );
  reticleTicks.add(tick);
}
reticle.add(reticleOuter, reticleInner, reticleTicks);
scene.add(reticle);

// ============================================================================
// 5. GLTF + DRACO + MESHOPT LOADER WITH IN-MEMORY MODEL CACHING
// ============================================================================
const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.7/");
dracoLoader.preload();

const gltfLoader = new GLTFLoader();
gltfLoader.setDRACOLoader(dracoLoader);
gltfLoader.setMeshoptDecoder(MeshoptDecoder);

// Cache: id -> { wrapper, mixer, hasAnimations, resolvedUrl }
const modelCache = new Map();
let currentModelId = null;
let activeEntry = null;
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
      node.castShadow = true;
      node.receiveShadow = true;
      // Prevent animated/scaled AR meshes from being prematurely culled when walking close
      node.frustumCulled = false;
    }
  });

  // Auto-Grounding & Scaling via Box3 so bottom sits flush at y = 0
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
    -box.min.y * normScale, // Sits cleanly at y = 0!
    -center.z * normScale
  );
  wrapper.add(root);

  // Setup AnimationMixer for all embedded animations
  let mixer = null;
  const hasAnimations = Boolean(gltf.animations && gltf.animations.length > 0);
  if (hasAnimations) {
    mixer = new THREE.AnimationMixer(root);
    gltf.animations.forEach((clip) => {
      mixer.clipAction(clip).play();
    });
  }

  const entry = { cfg, wrapper, mixer, hasAnimations, resolvedUrl };
  modelCache.set(cfg.id, entry);
  return entry;
}

async function selectModel(modelId) {
  const cfg = MODELS.find((m) => m.id === modelId) || MODELS[0];
  currentModelId = cfg.id;
  const token = ++loadRequestToken;

  // Highlight active pill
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
    if (token !== loadRequestToken) return; // User switched again while loading

    setLoaderProgress(false);

    // Swap cleanly inside modelSlot (zero duplicate instances)
    modelSlot.clear();
    modelSlot.add(entry.wrapper);
    activeEntry = entry;

    // Sync Play/Pause UI
    btnPlayToggle.disabled = !entry.hasAnimations;
    btnPlayToggle.style.opacity = entry.hasAnimations ? "1" : "0.45";
    btnPlayToggle.textContent = !entry.hasAnimations ? "⏹" : isPlaying ? "⏸" : "▶";

    // Sync iOS Quick Look fallback model path
    if (iosArBridge) {
      iosArBridge.setAttribute("src", entry.resolvedUrl);
    }

    // Trigger subtle pop-in transition
    popInProgress = 0.0;

    // Frame camera nicely in 3D preview mode
    if (!xrSession) {
      controls.target.set(0, cfg.arHeight * 0.45, 0);
      controls.update();
    }
  } catch (err) {
    if (token !== loadRequestToken) return;
    console.error("Model load error:", err);
    setLoaderProgress(false);
    showToast(
      window.location.protocol === "file:"
        ? "Browsers block .glb files over file://. Serve over HTTP/HTTPS (e.g. GitHub Pages or python -m http.server)."
        : `Could not load ${cfg.name}. Check that ${cfg.paths[0]} is committed.`,
      8000
    );
  }
}

function buildModelPills() {
  modelSwitcher.innerHTML = "";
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
// 6. SCALE, ROTATE & TWO-FINGER PINCH / TWIST GESTURES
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

btnScaleDown.addEventListener("click", (e) => {
  e.stopPropagation();
  applyUserScale(userScale * 0.85);
});

btnScaleUp.addEventListener("click", (e) => {
  e.stopPropagation();
  applyUserScale(userScale * 1.18);
});

btnRotLeft.addEventListener("click", (e) => {
  e.stopPropagation();
  userTransformGroup.rotation.y -= Math.PI / 6;
});

btnRotRight.addEventListener("click", (e) => {
  e.stopPropagation();
  userTransformGroup.rotation.y += Math.PI / 6;
});

btnPlayToggle.addEventListener("click", (e) => {
  e.stopPropagation();
  if (!activeEntry || !activeEntry.hasAnimations) return;
  isPlaying = !isPlaying;
  btnPlayToggle.textContent = isPlaying ? "⏸" : "▶";
});

btnResetView.addEventListener("click", (e) => {
  e.stopPropagation();
  applyUserScale(1.0);
  userTransformGroup.rotation.y = 0;
  if (!xrSession) {
    const h = activeEntry ? activeEntry.cfg.arHeight : 0.58;
    camera.position.set(0.0, h, 1.45);
    controls.target.set(0, h * 0.45, 0);
    controls.update();
  }
});

// Two-finger pinch-to-scale & twist-to-rotate inside AR DOM Overlay
const activePointers = new Map();
let prevPinchDist = 0;
let prevTwistAngle = 0;
let suppressNextXrSelect = false;

function getTouchMetrics() {
  const pts = Array.from(activePointers.values());
  const dx = pts[1].x - pts[0].x;
  const dy = pts[1].y - pts[0].y;
  return { dist: Math.hypot(dx, dy), angle: Math.atan2(dy, dx) };
}

uiOverlay.addEventListener("pointerdown", (e) => {
  // Prevent taps on UI buttons from triggering WebXR floor placement
  if (e.target.closest("button, nav, .transform-bar, .brand-pill")) {
    suppressNextXrSelect = true;
    setTimeout(() => { suppressNextXrSelect = false; }, 120);
    return;
  }
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (activePointers.size === 2) {
    suppressNextXrSelect = true;
    const m = getTouchMetrics();
    prevPinchDist = m.dist;
    prevTwistAngle = m.angle;
  }
});

uiOverlay.addEventListener("pointermove", (e) => {
  if (!activePointers.has(e.pointerId)) return;
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (activePointers.size === 2 && xrSession && isModelPlacedInAr) {
    const m = getTouchMetrics();
    if (prevPinchDist > 12) {
      applyUserScale(userScale * (m.dist / prevPinchDist));
    }
    let deltaAngle = m.angle - prevTwistAngle;
    if (deltaAngle > Math.PI) deltaAngle -= Math.PI * 2;
    if (deltaAngle < -Math.PI) deltaAngle += Math.PI * 2;
    userTransformGroup.rotation.y -= deltaAngle * 1.3;
    prevPinchDist = m.dist;
    prevTwistAngle = m.angle;
  }
});

function clearPointer(e) {
  activePointers.delete(e.pointerId);
  if (activePointers.size < 2) {
    prevPinchDist = 0;
    setTimeout(() => { suppressNextXrSelect = false; }, 80);
  }
}
uiOverlay.addEventListener("pointerup", clearPointer);
uiOverlay.addEventListener("pointercancel", clearPointer);

// Allow pointer events on empty overlay background ONLY during active WebXR session (for 2-finger pinch)
function setOverlayTouchCapture(enabled) {
  uiOverlay.style.pointerEvents = enabled ? "auto" : "none";
}

// ============================================================================
// 7. WEBXR FLOOR & TABLE HIT-TEST + CROSS-PLATFORM FALLBACK (iOS & DESKTOP)
// ============================================================================
let xrSession = null;
let xrHitTestSource = null;
let xrHitTestRequested = false;
let xrLightProbe = null;
let isModelPlacedInAr = false;

const _hitMatrix = new THREE.Matrix4();
const _hitPos = new THREE.Vector3();
const _hitQuat = new THREE.Quaternion();
const _hitScale = new THREE.Vector3();
const _surfaceUp = new THREE.Vector3();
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
    arStatusText.textContent = "Tap screen to place";
  }
}

function placeModelAtReticle() {
  stageAnchor.position.copy(reticle.position);
  stageAnchor.quaternion.copy(reticle.quaternion);

  // Face the placed model toward the user along the horizontal plane
  const xrCam = renderer.xr.getCamera();
  xrCam.getWorldPosition(_camWorldPos);
  const faceAngle = Math.atan2(
    _camWorldPos.x - stageAnchor.position.x,
    _camWorldPos.z - stageAnchor.position.z
  );
  userTransformGroup.rotation.y = faceAngle;

  // Move directional shadow frustum with the placed AR stage
  dirLight.position.set(
    stageAnchor.position.x + 1.4,
    stageAnchor.position.y + 3.0,
    stageAnchor.position.z + 1.6
  );
  dirLight.target.position.copy(stageAnchor.position);

  stageAnchor.visible = true;
  isModelPlacedInAr = true;
  popInProgress = 0.0;
  reticle.visible = false;

  setArStatus("hidden");
  btnReposition.classList.remove("hidden");
}

// Single WebXR tap controller
const xrController = renderer.xr.getController(0);
xrController.addEventListener("select", () => {
  if (!xrSession || suppressNextXrSelect || activePointers.size >= 2) return;
  if (!isModelPlacedInAr && reticle.visible) {
    placeModelAtReticle();
  }
});
scene.add(xrController);

async function startWebXrSession() {
  if (xrSession) return;
  toastBanner.classList.add("hidden");

  try {
    const session = await navigator.xr.requestSession("immersive-ar", {
      requiredFeatures: ["hit-test"],
      optionalFeatures: ["dom-overlay", "light-estimation"],
      domOverlay: { root: uiOverlay }
    });

    xrSession = session;
    renderer.xr.setReferenceSpaceType("local");
    await renderer.xr.setSession(session);

    document.body.classList.add("xr-active");
    setOverlayTouchCapture(true);
    controls.enabled = false;
    studioRing.visible = false;

    // Hide model until a real horizontal floor/table surface is tapped
    isModelPlacedInAr = false;
    stageAnchor.visible = false;
    reticle.visible = false;
    xrHitTestSource = null;
    xrHitTestRequested = false;

    btnEnterAr.classList.add("hidden");
    btnExitAr.classList.remove("hidden");
    btnReposition.classList.add("hidden");
    setArStatus("scanning");

    // Optional real-world light estimation
    if (typeof session.requestLightProbe === "function") {
      session.requestLightProbe().then((probe) => {
        xrLightProbe = probe;
      }).catch(() => {
        xrLightProbe = null;
      });
    }

    session.addEventListener("end", onWebXrSessionEnded);
  } catch (err) {
    console.error("Failed to start WebXR session:", err);
    showToast(`Could not start AR: ${err.message || "Check camera permissions & HTTPS."}`);
  }
}

function onWebXrSessionEnded() {
  xrSession = null;
  xrHitTestSource = null;
  xrHitTestRequested = false;
  xrLightProbe = null;
  isModelPlacedInAr = false;
  reticle.visible = false;

  document.body.classList.remove("xr-active");
  setOverlayTouchCapture(false);
  setArStatus("hidden");

  // Restore 3D studio preview cleanly
  stageAnchor.position.set(0, 0, 0);
  stageAnchor.quaternion.identity();
  stageAnchor.visible = true;
  studioRing.visible = true;
  dirLight.position.set(1.8, 3.4, 2.0);
  dirLight.target.position.set(0, 0, 0);
  dirLight.intensity = 1.9;

  controls.enabled = true;
  btnExitAr.classList.add("hidden");
  btnReposition.classList.add("hidden");
  btnEnterAr.classList.remove("hidden");
}

btnEnterAr.addEventListener("click", startWebXrSession);

btnExitAr.addEventListener("click", (e) => {
  e.stopPropagation();
  if (xrSession) xrSession.end();
});

btnReposition.addEventListener("click", (e) => {
  e.stopPropagation();
  if (!xrSession) return;
  isModelPlacedInAr = false;
  stageAnchor.visible = false;
  reticle.visible = false;
  btnReposition.classList.add("hidden");
  setArStatus("scanning");
});

// Cross-platform capability detection (Android WebXR vs iOS Quick Look vs Desktop)
async function detectArCapabilities() {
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
    btnEnterAr.classList.remove("hidden");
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

// ============================================================================
// 8. RENDER & HIT-TEST ANIMATION LOOP
// ============================================================================
const clock = new THREE.Clock();

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

renderer.setAnimationLoop((timestamp, frame) => {
  const dt = Math.min(clock.getDelta(), 0.05);

  // Smooth pop-in scale easing
  if (popInProgress < 1.0) {
    popInProgress = Math.min(1.0, popInProgress + dt * 3.4);
    const easeOut = 1 - Math.pow(1 - popInProgress, 3);
    userTransformGroup.scale.setScalar(Math.max(0.01, userScale * easeOut));
  }

  // Advance embedded .glb animations
  if (isPlaying && activeEntry && activeEntry.mixer) {
    activeEntry.mixer.update(dt);
  }

  // Animate reticle subtly when scanning
  if (reticle.visible) {
    reticleTicks.rotation.y += dt * 0.85;
    const pulse = 1.0 + Math.sin(timestamp * 0.006) * 0.05;
    reticleOuter.scale.setScalar(pulse);
  }

  // WebXR Hit-Test & Light Estimation
  if (frame && xrSession) {
    const referenceSpace = renderer.xr.getReferenceSpace();

    // Request viewer hit-test source once per session
    if (!xrHitTestRequested) {
      xrSession.requestReferenceSpace("viewer").then((viewerSpace) => {
        xrSession.requestHitTestSource({ space: viewerSpace }).then((source) => {
          xrHitTestSource = source;
        });
      });
      xrHitTestRequested = true;
    }

    if (!isModelPlacedInAr && xrHitTestSource) {
      const hitResults = frame.getHitTestResults(xrHitTestSource);
      let foundHorizontal = false;

      for (const hit of hitResults) {
        const pose = hit.getPose(referenceSpace);
        if (!pose) continue;

        _hitMatrix.fromArray(pose.transform.matrix);
        _hitMatrix.decompose(_hitPos, _hitQuat, _hitScale);

        // Filter for horizontal surfaces (floors & tables: surface normal Y > 0.72)
        _surfaceUp.set(0, 1, 0).applyQuaternion(_hitQuat);
        if (_surfaceUp.y > 0.72) {
          // Smoothly snap reticle to detected surface
          if (!reticle.visible) {
            reticle.position.copy(_hitPos);
            reticle.quaternion.copy(_hitQuat);
          } else {
            reticle.position.lerp(_hitPos, 0.35);
            reticle.quaternion.slerp(_hitQuat, 0.35);
          }
          reticle.visible = true;
          foundHorizontal = true;
          setArStatus("ready");
          break;
        }
      }

      if (!foundHorizontal) {
        reticle.visible = false;
        setArStatus("scanning");
      }
    }

    // Apply soft WebXR light estimation if supported
    if (xrLightProbe) {
      const estimate = frame.getLightEstimate(xrLightProbe);
      if (estimate && estimate.primaryLightIntensity) {
        const lum = Math.max(
          estimate.primaryLightIntensity.x,
          estimate.primaryLightIntensity.y,
          estimate.primaryLightIntensity.z
        );
        dirLight.intensity = THREE.MathUtils.clamp(lum * 1.1, 0.9, 2.8);
      }
    }
  } else if (controls.enabled) {
    controls.update();
  }

  renderer.render(scene, camera);
});

// ============================================================================
// 9. INITIALIZE APP
// ============================================================================
buildModelPills();
detectArCapabilities();

const initialParam = new URLSearchParams(window.location.search).get("model");
selectModel(initialParam || MODELS[0].id);
