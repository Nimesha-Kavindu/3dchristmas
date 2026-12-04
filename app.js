import * as THREE from "three";
import { ARButton } from "three/addons/webxr/ARButton.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

// ============================================================================
// 1. MODEL CATALOG (Relative paths for GitHub Pages subdirectories)
// ============================================================================
const MODELS = [
  {
    id: "lion",
    name: "Lion",
    subtitle: "Interactive 3D & WebAR",
    emoji: "🦁",
    paths: ["./glbs/lion.glb", "./models/lion.glb"],
    arHeight: 0.60
  }
  /* Kept in ./glbs/ for later use — uncomment anytime to re-enable:
  ,{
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
  */
];

// ============================================================================
// 2. DOM REFERENCES
// ============================================================================
const canvasContainer = document.getElementById("canvas-container");
const uiOverlay = document.getElementById("ui-overlay");
const iosArBridge = document.getElementById("ios-ar-bridge");
const arCtaRow = document.querySelector(".ar-cta-row");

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

// Official W3C dom-overlay event: stops button taps from firing WebXR floor select!
[
  document.querySelector(".top-bar"),
  document.querySelector(".bottom-dock")
].forEach((region) => {
  if (region) {
    region.addEventListener("beforexrselect", (ev) => ev.preventDefault());
  }
});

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
// 3. THREE.JS SCENE, RENDERER & ZERO-OVERHEAD LIGHTING (LIKE THREE.JS EXAMPLE)
// ============================================================================
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
  70,
  window.innerWidth / window.innerHeight,
  0.01,
  20
);
camera.position.set(0.0, 0.55, 1.25);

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
controls.maxDistance = 4.5;
controls.maxPolarAngle = Math.PI * 0.49;

// Fast, zero-shadow-pass lighting (keeps 60 FPS in AR so ARCore hit-test is instant!)
const hemiLight = new THREE.HemisphereLight(0xffffff, 0xbbbbff, 2.2);
hemiLight.position.set(0.5, 1, 0.25);
scene.add(hemiLight);

const dirLight = new THREE.DirectionalLight(0xfff6e5, 1.3);
dirLight.position.set(1.5, 3.0, 1.8);
scene.add(dirLight);

// Stage Anchor (placed via reticle.matrix.decompose on tap)
const stageAnchor = new THREE.Group();
scene.add(stageAnchor);

const userTransformGroup = new THREE.Group();
stageAnchor.add(userTransformGroup);

const modelSlot = new THREE.Group();
userTransformGroup.add(modelSlot);

// Ultra-lightweight baked radial contact shadow plane (0ms GPU cost vs heavy shadowMap)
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

const contactShadow = new THREE.Mesh(
  new THREE.PlaneGeometry(0.85, 0.85),
  new THREE.MeshBasicMaterial({
    map: createSoftShadowTexture(),
    transparent: true,
    depthWrite: false
  })
);
contactShadow.rotation.x = -Math.PI / 2;
contactShadow.position.y = 0.002;
userTransformGroup.add(contactShadow);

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
studioRing.position.y = 0.003;
userTransformGroup.add(studioRing);

// ============================================================================
// 4. OFFICIAL THREE.JS HIT-TEST RETICLE & CONTROLLERS (EXACT MATRIX LOCK)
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
    arStatusText.textContent = "Tap screen to place";
  }
}

function onSelect() {
  if (!isInAr || !reticle.visible) return;

  // Official Three.js webxr_ar_hittest placement: direct matrix decompose!
  reticle.matrix.decompose(stageAnchor.position, stageAnchor.quaternion, stageAnchor.scale);

  // Face the placed model toward the user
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

// ============================================================================
// 5. OFFICIAL ARBUTTON + CROSS-PLATFORM FALLBACK (ANDROID / iOS / DESKTOP)
// ============================================================================
btnEnterAr.classList.add("hidden"); // Replaced by official ARButton on WebXR devices
btnExitAr.classList.add("hidden");  // ARButton handles START AR / STOP AR natively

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
    // Official Three.js ARButton with hit-test + dom-overlay
    const arBtn = ARButton.createButton(renderer, {
      requiredFeatures: ["hit-test"],
      optionalFeatures: ["dom-overlay"],
      domOverlay: { root: uiOverlay }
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

  // Restore 3D studio preview cleanly
  stageAnchor.position.set(0, 0, 0);
  stageAnchor.quaternion.identity();
  stageAnchor.scale.set(1, 1, 1);
  stageAnchor.visible = true;
  studioRing.visible = true;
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
// 6. GLTF + DRACO + MESHOPT LOADER WITH IN-MEMORY CACHING
// ============================================================================
const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.7/");
dracoLoader.preload();

const gltfLoader = new GLTFLoader();
gltfLoader.setDRACOLoader(dracoLoader);
gltfLoader.setMeshoptDecoder(MeshoptDecoder);

const modelCache = new Map();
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
    -box.min.y * normScale,
    -center.z * normScale
  );
  wrapper.add(root);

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

    if (!isInAr) {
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
  if (MODELS.length <= 1) {
    modelSwitcher.classList.add("hidden");
    return;
  }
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
// 7. TRANSFORM CONTROLS & PASSIVE TWO-FINGER PINCH / TWIST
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
  if (!isInAr) {
    const h = activeEntry ? activeEntry.cfg.arHeight : 0.55;
    camera.position.set(0.0, h, 1.25);
    controls.target.set(0, h * 0.45, 0);
    controls.update();
  }
});

// Passive two-finger touch listener (never blocks WebXR native select!)
let prevPinchDist = 0;
let prevTwistAngle = 0;

window.addEventListener("touchstart", (e) => {
  if (e.touches.length === 2) {
    const dx = e.touches[1].clientX - e.touches[0].clientX;
    const dy = e.touches[1].clientY - e.touches[0].clientY;
    prevPinchDist = Math.hypot(dx, dy);
    prevTwistAngle = Math.atan2(dy, dx);
  }
}, { passive: true });

window.addEventListener("touchmove", (e) => {
  if (e.touches.length === 2 && isInAr && isModelPlacedInAr) {
    const dx = e.touches[1].clientX - e.touches[0].clientX;
    const dy = e.touches[1].clientY - e.touches[0].clientY;
    const dist = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx);

    if (prevPinchDist > 12) {
      applyUserScale(userScale * (dist / prevPinchDist));
    }
    let dAngle = angle - prevTwistAngle;
    if (dAngle > Math.PI) dAngle -= Math.PI * 2;
    if (dAngle < -Math.PI) dAngle += Math.PI * 2;
    userTransformGroup.rotation.y -= dAngle * 1.3;

    prevPinchDist = dist;
    prevTwistAngle = angle;
  }
}, { passive: true });

window.addEventListener("touchend", () => {
  prevPinchDist = 0;
}, { passive: true });

// ============================================================================
// 8. ANIMATION & OFFICIAL THREE.JS HIT-TEST LOOP
// ============================================================================
const clock = new THREE.Clock();

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

renderer.setAnimationLoop((timestamp, frame) => {
  const dt = Math.min(clock.getDelta(), 0.05);

  if (popInProgress < 1.0) {
    popInProgress = Math.min(1.0, popInProgress + dt * 3.5);
    const easeOut = 1 - Math.pow(1 - popInProgress, 3);
    userTransformGroup.scale.setScalar(Math.max(0.01, userScale * easeOut));
  }

  if (isPlaying && activeEntry && activeEntry.mixer) {
    activeEntry.mixer.update(dt);
  }

  // Exact official Three.js webxr_ar_hittest pipeline
  if (frame) {
    const referenceSpace = renderer.xr.getReferenceSpace();
    const session = renderer.xr.getSession();

    if (hitTestSourceRequested === false) {
      session.requestReferenceSpace("viewer").then(function (viewerSpace) {
        session.requestHitTestSource({ space: viewerSpace }).then(function (source) {
          hitTestSource = source;
        });
      });

      session.addEventListener("end", function () {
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
// 9. INITIALIZE
// ============================================================================
buildModelPills();
setupArEntry();

const initialParam = new URLSearchParams(window.location.search).get("model");
selectModel(initialParam || MODELS[0].id);
