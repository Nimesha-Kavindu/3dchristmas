import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

// =============================================================================
// DOM ELEMENTS
// =============================================================================
const videoEl = document.getElementById("camera-feed");
const canvasEl = document.getElementById("ar-canvas");
const launcherEl = document.getElementById("launcher");
const hudEl = document.getElementById("hud");
const statusNoteEl = document.getElementById("status-note");
const modeBadgeEl = document.getElementById("mode-badge");
const arHintEl = document.getElementById("ar-hint");

const btnWebXR = document.getElementById("btn-webxr");
const btnNativeAR = document.getElementById("btn-native-ar");
const btnCameraAR = document.getElementById("btn-camera-ar");
const btnPreview3D = document.getElementById("btn-preview-3d");
const btnFlipCam = document.getElementById("btn-flip-cam");
const btnExit = document.getElementById("btn-exit");

const btnModelSnowman = document.getElementById("btn-model-snowman");
const btnModelSanta = document.getElementById("btn-model-santa");
const btnModelBoth = document.getElementById("btn-model-both");
const btnSnow = document.getElementById("btn-snow");
const btnScaleDown = document.getElementById("btn-scale-down");
const btnScaleUp = document.getElementById("btn-scale-up");

// =============================================================================
// THREE.JS SCENE SETUP
// =============================================================================
const renderer = new THREE.WebGLRenderer({
  canvas: canvasEl,
  alpha: true,
  antialias: true,
  powerPreference: "high-performance",
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.xr.enabled = true;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(
  60,
  window.innerWidth / window.innerHeight,
  0.05,
  50
);
camera.position.set(0, 1.35, 3.2);

const controls = new OrbitControls(camera, canvasEl);
controls.enableDamping = true;
controls.target.set(0, 0.9, 0);
controls.enabled = false;

// Festive 3-point lighting
const hemiLight = new THREE.HemisphereLight(0xfff8f0, 0x334155, 1.35);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xfff5e8, 2.2);
keyLight.position.set(-2.5, 4.5, 3.5);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.near = 0.5;
keyLight.shadow.camera.far = 15;
keyLight.shadow.bias = -0.0005;
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0xbae6fd, 1.0);
rimLight.position.set(2.5, 3.0, -2.5);
scene.add(rimLight);

// Shadow-catcher floor
const shadowFloor = new THREE.Mesh(
  new THREE.CircleGeometry(3.5, 48),
  new THREE.ShadowMaterial({ opacity: 0.28 })
);
shadowFloor.rotation.x = -Math.PI / 2;
shadowFloor.receiveShadow = true;
scene.add(shadowFloor);

// Root group holding Snowman & Santa
const stageGroup = new THREE.Group();
scene.add(stageGroup);

// =============================================================================
// SNOWFALL PARTICLES
// =============================================================================
const SNOW_COUNT = 260;
const snowPositions = new Float32Array(SNOW_COUNT * 3);
const snowSpeeds = new Float32Array(SNOW_COUNT);
for (let i = 0; i < SNOW_COUNT; i++) {
  snowPositions[i * 3] = (Math.random() - 0.5) * 6.0;
  snowPositions[i * 3 + 1] = Math.random() * 4.5;
  snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 6.0;
  snowSpeeds[i] = 0.35 + Math.random() * 0.55;
}
const snowGeo = new THREE.BufferGeometry();
snowGeo.setAttribute("position", new THREE.BufferAttribute(snowPositions, 3));
const snowMat = new THREE.PointsMaterial({
  color: 0xffffff,
  size: 0.04,
  transparent: true,
  opacity: 0.85,
  depthWrite: false,
});
const snowPoints = new THREE.Points(snowGeo, snowMat);
scene.add(snowPoints);

let snowEnabled = true;

function updateSnow(dt) {
  snowPoints.visible = snowEnabled;
  if (!snowEnabled) return;
  const pos = snowGeo.attributes.position.array;
  for (let i = 0; i < SNOW_COUNT; i++) {
    pos[i * 3 + 1] -= snowSpeeds[i] * dt;
    pos[i * 3] += Math.sin(performance.now() * 0.001 + i) * 0.002;
    if (pos[i * 3 + 1] < 0) {
      pos[i * 3 + 1] = 4.2;
      pos[i * 3] = (Math.random() - 0.5) * 6.0;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 6.0;
    }
  }
  snowGeo.attributes.position.needsUpdate = true;
}

// =============================================================================
// LOAD GLB MODELS (SNOWMAN WITH BYE ANIMATION + SANTA)
// =============================================================================
const loader = new GLTFLoader();
let snowmanModel = null;
let santaModel = null;
let snowmanMixer = null;
let activeMode = null; // "webxr" | "camera" | "preview"
let currentSelection = "snowman";
let modelScale = 1.0;

function prepModelShadows(root) {
  root.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

async function loadModels() {
  statusNoteEl.textContent = "Loading Snowman (1.4 MB)…";
  try {
    const snowGltf = await loader.loadAsync("./glbs/snowman.glb");
    snowmanModel = snowGltf.scene;
    prepModelShadows(snowmanModel);
    stageGroup.add(snowmanModel);

    if (snowGltf.animations && snowGltf.animations.length > 0) {
      snowmanMixer = new THREE.AnimationMixer(snowmanModel);
      for (const clip of snowGltf.animations) {
        snowmanMixer.clipAction(clip).play();
      }
    }

    applyModelSelection("snowman");
    statusNoteEl.textContent = "Snowman ready! (Loading Santa in background…)";
  } catch (err) {
    console.error("Failed to load snowman.glb:", err);
    statusNoteEl.textContent = "Failed to load Snowman model.";
  }

  // Load Santa (49 MB) in the background so it never blocks Snowman
  try {
    const santaGltf = await loader.loadAsync("./glbs/santa.glb");
    santaModel = santaGltf.scene;
    prepModelShadows(santaModel);
    stageGroup.add(santaModel);
    applyModelSelection(currentSelection);
    statusNoteEl.textContent = "All models ready!";
  } catch (err) {
    console.warn("Failed to load santa.glb:", err);
    if (snowmanModel) {
      statusNoteEl.textContent = "Snowman ready! (Santa failed to load)";
    }
  }
}

function applyModelSelection(mode) {
  currentSelection = mode;
  btnModelSnowman.classList.toggle("active", mode === "snowman");
  btnModelSanta.classList.toggle("active", mode === "santa");
  btnModelBoth.classList.toggle("active", mode === "both");

  if (snowmanModel) {
    snowmanModel.visible = mode === "snowman" || mode === "both";
    snowmanModel.position.set(mode === "both" ? -0.7 : 0, 0, 0);
  }
  if (santaModel) {
    santaModel.visible = mode === "santa" || mode === "both";
    santaModel.position.set(mode === "both" ? 0.7 : 0, 0, 0);
  }
}

function setStageScale(nextScale) {
  modelScale = THREE.MathUtils.clamp(nextScale, 0.25, 2.5);
  stageGroup.scale.setScalar(modelScale);
}

// =============================================================================
// CAMERA AR MODE (getUserMedia + Gyroscope World-Anchoring)
// =============================================================================
let cameraStream = null;
let facingMode = "environment";
let gyroEnabled = false;
let gyroAlphaOffset = null;
let lastDeviceOrient = null;

const _zee = new THREE.Vector3(0, 0, 1);
const _euler = new THREE.Euler();
const _q0 = new THREE.Quaternion();
const _q1 = new THREE.Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5)); // -PI/2 around X

function applyDeviceOrientationToCamera(event) {
  if (activeMode !== "camera" || !gyroEnabled) return;
  if (event.alpha == null || event.beta == null || event.gamma == null) return;

  lastDeviceOrient = event;
  const alpha = THREE.MathUtils.degToRad(event.alpha);
  const beta = THREE.MathUtils.degToRad(event.beta);
  const gamma = THREE.MathUtils.degToRad(event.gamma);
  const screenOrient = THREE.MathUtils.degToRad(
    (window.screen?.orientation?.angle ?? window.orientation ?? 0)
  );

  // Align initial phone heading so the Snowman starts right in front of you
  if (gyroAlphaOffset === null) {
    gyroAlphaOffset = -alpha;
  }

  _euler.set(beta, alpha + gyroAlphaOffset, -gamma, "YXZ");
  camera.quaternion.setFromEuler(_euler);
  camera.quaternion.multiply(_q1);
  camera.quaternion.multiply(_q0.setFromAxisAngle(_zee, -screenOrient));
}

async function enableGyroscope() {
  if (
    typeof DeviceOrientationEvent !== "undefined" &&
    typeof DeviceOrientationEvent.requestPermission === "function"
  ) {
    try {
      const perm = await DeviceOrientationEvent.requestPermission();
      if (perm !== "granted") return false;
    } catch {
      return false;
    }
  }
  gyroAlphaOffset = null;
  gyroEnabled = true;
  window.addEventListener("deviceorientation", applyDeviceOrientationToCamera, true);
  return true;
}

function disableGyroscope() {
  gyroEnabled = false;
  gyroAlphaOffset = null;
  window.removeEventListener("deviceorientation", applyDeviceOrientationToCamera, true);
}

function recenterInFrontOfCamera() {
  if (lastDeviceOrient && lastDeviceOrient.alpha != null) {
    gyroAlphaOffset = -THREE.MathUtils.degToRad(lastDeviceOrient.alpha);
  }
  stageGroup.position.set(0, 0, 0);
  stageGroup.rotation.set(0, 0, 0);
  shadowFloor.position.set(0, 0, 0);
  setStageScale(0.85);
}

async function startCameraStream() {
  stopCameraStream();
  const constraints = {
    video: {
      facingMode: { ideal: facingMode },
      width: { ideal: 1280 },
      height: { ideal: 720 },
    },
    audio: false,
  };
  cameraStream = await navigator.mediaDevices.getUserMedia(constraints);
  videoEl.srcObject = cameraStream;
  videoEl.style.display = "block";
  await videoEl.play();
}

function stopCameraStream() {
  if (cameraStream) {
    for (const track of cameraStream.getTracks()) {
      track.stop();
    }
    cameraStream = null;
  }
  videoEl.srcObject = null;
  videoEl.style.display = "none";
}

async function enterCameraAR() {
  try {
    statusNoteEl.textContent = "Requesting camera & motion sensors…";
    // Request iOS motion permission inside user gesture before async camera setup
    const hasGyro = await enableGyroscope();
    await startCameraStream();

    activeMode = "camera";
    launcherEl.style.display = "none";
    hudEl.style.display = "flex";
    btnFlipCam.hidden = false;
    modeBadgeEl.textContent = hasGyro ? "Live Camera AR (Gyro)" : "Live Camera AR";
    arHintEl.textContent =
      "Move phone around to view in 3D · Drag to spin · Pinch to scale · Double-tap to recenter";

    scene.background = null;
    controls.enabled = false;
    // Match typical mobile rear-camera vertical FOV (~54 deg) to minimize rotational slide
    camera.fov = 54;
    camera.updateProjectionMatrix();
    // Place camera at eye level (0, 1.15, 0) and Snowman 2.6m ahead at (0, 0, -2.6)
    camera.position.set(0, 1.15, 0);
    camera.rotation.set(0, 0, 0);
    stageGroup.visible = true;
    stageGroup.position.set(0, 0, -2.6);
    stageGroup.rotation.set(0, 0, 0);
    shadowFloor.position.set(0, 0, -2.6);
    setStageScale(0.85);
  } catch (err) {
    disableGyroscope();
    console.warn("Camera unavailable:", err);
    statusNoteEl.textContent =
      "Camera blocked or unavailable (requires HTTPS or localhost). Try 3D Preview!";
  }
}

// Touch / Mouse drag & pinch for Camera AR mode
let isDragging = false;
let lastPointer = { x: 0, y: 0 };
let pinchStartDist = 0;
let pinchStartScale = 1.0;

canvasEl.addEventListener("pointerdown", (e) => {
  if (activeMode !== "camera") return;
  isDragging = true;
  lastPointer = { x: e.clientX, y: e.clientY };
});

canvasEl.addEventListener("pointermove", (e) => {
  if (activeMode !== "camera" || !isDragging) return;
  const dx = e.clientX - lastPointer.x;
  const dy = e.clientY - lastPointer.y;
  lastPointer = { x: e.clientX, y: e.clientY };
  stageGroup.rotation.y += dx * 0.01;
  stageGroup.position.y = THREE.MathUtils.clamp(
    stageGroup.position.y - dy * 0.004,
    -0.8,
    1.2
  );
  shadowFloor.position.y = stageGroup.position.y;
});

window.addEventListener("pointerup", () => {
  isDragging = false;
});

canvasEl.addEventListener(
  "touchstart",
  (e) => {
    if (activeMode !== "camera" || e.touches.length !== 2) return;
    isDragging = false;
    const dx = e.touches[0].clientX - e.touches[1].clientX;
    const dy = e.touches[0].clientY - e.touches[1].clientY;
    pinchStartDist = Math.hypot(dx, dy);
    pinchStartScale = modelScale;
  },
  { passive: true }
);

canvasEl.addEventListener(
  "touchmove",
  (e) => {
    if (activeMode !== "camera" || e.touches.length !== 2 || pinchStartDist <= 0) return;
    const dx = e.touches[0].clientX - e.touches[1].clientX;
    const dy = e.touches[0].clientY - e.touches[1].clientY;
    const dist = Math.hypot(dx, dy);
    setStageScale(pinchStartScale * (dist / pinchStartDist));
  },
  { passive: true }
);

canvasEl.addEventListener(
  "wheel",
  (e) => {
    if (activeMode !== "camera") return;
    e.preventDefault();
    setStageScale(modelScale - e.deltaY * 0.001);
  },
  { passive: false }
);

canvasEl.addEventListener("dblclick", () => {
  if (activeMode !== "camera") return;
  recenterInFrontOfCamera();
  stageGroup.position.set(0, 0, -2.6);
  shadowFloor.position.set(0, 0, -2.6);
});

// =============================================================================
// TRUE WEBXR AR MODE (immersive-ar + hit-test surface placement)
// =============================================================================
let xrSession = null;
let hitTestSource = null;
let hitTestSourceRequested = false;

const reticle = new THREE.Mesh(
  new THREE.RingGeometry(0.14, 0.19, 36).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: 0x34d399, side: THREE.DoubleSide })
);
reticle.matrixAutoUpdate = false;
reticle.visible = false;
scene.add(reticle);

async function checkWebXRSupport() {
  if (!("xr" in navigator)) return;
  try {
    const supported = await navigator.xr.isSessionSupported("immersive-ar");
    if (supported) {
      btnWebXR.hidden = false;
    }
  } catch {
    // WebXR not available in this context
  }
}

async function enterWebXR() {
  statusNoteEl.textContent = "Starting WebXR Surface Tracking…";
  hudEl.style.display = "flex";

  const configs = [
    {
      requiredFeatures: ["hit-test"],
      optionalFeatures: ["dom-overlay"],
      domOverlay: { root: hudEl },
    },
    { optionalFeatures: ["hit-test"] },
    {},
  ];

  try {
    let lastErr = null;
    for (const cfg of configs) {
      try {
        xrSession = await navigator.xr.requestSession("immersive-ar", cfg);
        break;
      } catch (err) {
        lastErr = err;
        console.warn("WebXR config rejected:", cfg, err);
      }
    }
    if (!xrSession) {
      throw lastErr || new Error("immersive-ar not supported");
    }

    stopCameraStream();
    activeMode = "webxr";
    launcherEl.style.display = "none";
    btnFlipCam.hidden = true;
    modeBadgeEl.textContent = "WebXR Surface AR";
    arHintEl.textContent = "Point at floor/table & tap to move Snowman there";

    scene.background = null;
    controls.enabled = false;
    // Show Snowman immediately in front of user, then tap any surface to snap it there
    stageGroup.visible = true;
    stageGroup.position.set(0, -0.5, -1.8);
    shadowFloor.position.copy(stageGroup.position);
    setStageScale(0.55);

    xrSession.addEventListener("end", () => {
      xrSession = null;
      hitTestSource = null;
      hitTestSourceRequested = false;
      reticle.visible = false;
      exitToLauncher();
    });

    xrSession.addEventListener("select", () => {
      stageGroup.visible = true;
      if (reticle.visible) {
        stageGroup.position.setFromMatrixPosition(reticle.matrix);
      } else {
        const dir = new THREE.Vector3(0, 0, -1.8).applyQuaternion(camera.quaternion);
        stageGroup.position.copy(camera.position).add(dir);
        stageGroup.position.y -= 0.6;
      }
      shadowFloor.position.copy(stageGroup.position);
    });

    renderer.xr.setReferenceSpaceType("local");
    await renderer.xr.setSession(xrSession);
  } catch (err) {
    console.error("WebXR start failed:", err);
    hudEl.style.display = "none";
    statusNoteEl.textContent =
      "WebXR ARCore is not supported on this device/browser. Switching to Live Camera AR…";
    setTimeout(() => {
      enterCameraAR();
    }, 900);
  }
}

// =============================================================================
// 3D PREVIEW MODE (No Camera Fallback)
// =============================================================================
function enterPreview3D() {
  stopCameraStream();
  activeMode = "preview";
  launcherEl.style.display = "none";
  hudEl.style.display = "flex";
  btnFlipCam.hidden = true;
  modeBadgeEl.textContent = "3D Preview";
  arHintEl.textContent = "Drag to orbit · Scroll/Pinch to zoom";

  scene.background = new THREE.Color(0x0f172a);
  controls.enabled = true;
  camera.position.set(0, 1.4, 3.2);
  controls.target.set(0, 0.9, 0);
  stageGroup.visible = true;
  stageGroup.position.set(0, 0, 0);
  stageGroup.rotation.set(0, 0, 0);
  shadowFloor.position.set(0, 0, 0);
  setStageScale(1.0);
}

function exitToLauncher() {
  if (xrSession) {
    xrSession.end().catch(() => {});
    return;
  }
  disableGyroscope();
  stopCameraStream();
  activeMode = null;
  controls.enabled = false;
  hudEl.style.display = "none";
  launcherEl.style.display = "flex";
}

// =============================================================================
// UI EVENT LISTENERS
// =============================================================================
btnWebXR.addEventListener("click", enterWebXR);
btnNativeAR.addEventListener("click", () => {
  const glbFile = currentSelection === "santa" ? "santa.glb" : "snowman.glb";
  const modelUrl = new URL(`./glbs/${glbFile}`, window.location.href).href;
  const title = currentSelection === "santa" ? "3D Santa Claus" : "Waving Snowman";
  const isAndroid = /Android/i.test(navigator.userAgent);

  if (isAndroid) {
    const intentUrl =
      `intent://arvr.google.com/scene-viewer/1.0?file=${encodeURIComponent(modelUrl)}` +
      `&mode=ar_preferred&title=${encodeURIComponent(title)}` +
      `#Intent;scheme=https;package=com.google.android.googlequicksearchbox;` +
      `action=android.intent.action.VIEW;S.browser_fallback_url=${encodeURIComponent(window.location.href)};end;`;
    window.location.href = intentUrl;
  } else {
    statusNoteEl.textContent =
      "Native Scene Viewer is for Android. On iOS/Desktop, use Open Camera AR!";
  }
});
btnCameraAR.addEventListener("click", enterCameraAR);
btnPreview3D.addEventListener("click", enterPreview3D);
btnExit.addEventListener("click", exitToLauncher);

btnFlipCam.addEventListener("click", async () => {
  facingMode = facingMode === "environment" ? "user" : "environment";
  try {
    await startCameraStream();
  } catch (err) {
    console.warn("Could not flip camera:", err);
  }
});

btnModelSnowman.addEventListener("click", () => applyModelSelection("snowman"));
btnModelSanta.addEventListener("click", () => applyModelSelection("santa"));
btnModelBoth.addEventListener("click", () => applyModelSelection("both"));

btnSnow.addEventListener("click", () => {
  snowEnabled = !snowEnabled;
  btnSnow.classList.toggle("active", snowEnabled);
});

btnScaleDown.addEventListener("click", () => setStageScale(modelScale - 0.15));
btnScaleUp.addEventListener("click", () => setStageScale(modelScale + 0.15));

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// =============================================================================
// RENDER LOOP
// =============================================================================
const clock = new THREE.Clock();

renderer.setAnimationLoop((_timestamp, frame) => {
  const dt = Math.min(clock.getDelta(), 0.05);

  if (snowmanMixer) {
    snowmanMixer.update(dt);
  }
  updateSnow(dt);

  if (controls.enabled) {
    controls.update();
  }

  // WebXR hit-test reticle update
  if (frame && activeMode === "webxr") {
    const referenceSpace = renderer.xr.getReferenceSpace();
    const session = renderer.xr.getSession();

    if (!hitTestSourceRequested && session) {
      hitTestSourceRequested = true;
      session
        .requestReferenceSpace("viewer")
        .then((viewerSpace) => {
          if (typeof session.requestHitTestSource === "function") {
            return session.requestHitTestSource({ space: viewerSpace });
          }
          return null;
        })
        .then((source) => {
          hitTestSource = source;
        })
        .catch((err) => {
          console.warn("Hit-test unavailable in this WebXR session:", err);
        });
    }

    if (hitTestSource && referenceSpace) {
      const hitTestResults = frame.getHitTestResults(hitTestSource);
      if (hitTestResults.length > 0) {
        const hit = hitTestResults[0];
        const pose = hit.getPose(referenceSpace);
        if (pose) {
          reticle.visible = true;
          reticle.matrix.fromArray(pose.transform.matrix);
        }
      } else {
        reticle.visible = false;
      }
    }
  }

  renderer.render(scene, camera);
});

// Boot
checkWebXRSupport();
loadModels();
