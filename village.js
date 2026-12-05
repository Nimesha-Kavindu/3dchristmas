// ============================================================================
// CHRISTMAS VILLAGE — Expanded Gather.town Pixel-Art Winter Wonderland (96×70)
// Core: Wishing Tree • Santa AR • Post Office • Snowballs • Mystery Gifts • Ice
// +7 Expansions: Naughty/Nice Scanner • Sledding Bowling • Rideable Toy Train •
// DJ Penguin Disco • Runaway Cookie • Ice-Fishing Hole • Espresso Jitters Bar
// ============================================================================

import { VillageMultiplayer } from "./src/multiplayer/village-sync.js";

const TILE = 32;
const COLS = 122; // 3904 px
const ROWS = 88; // 2816 px
const WORLD = {
  width: COLS * TILE,
  height: ROWS * TILE,
  spawnX: 48 * TILE + 16,
  spawnY: 37 * TILE + 16
};

const STORAGE_KEYS = {
  profile: "xmas_village_profile_v1",
  wishes: "xmas_village_wishes_v1",
  chat: "xmas_village_chat_v1"
};

const AVATARS = [
  {
    id: "boy_alex",
    label: "Alex",
    emoji: "🧑",
    gender: "boy",
    hairStyle: "spiky",
    hair: "#1e293b",
    hairHi: "#334155",
    skin: "#fdd0b1",
    skinSh: "#f0b493",
    top: "#475569",
    topSh: "#334155",
    accent: "#e2e8f0",
    pants: "#1d4ed8",
    shoes: "#f8fafc",
    scarf: null,
    hat: null,
    glasses: false
  },
  {
    id: "girl_maya",
    label: "Maya",
    emoji: "👧",
    gender: "girl",
    hairStyle: "long",
    hair: "#7c2d12",
    hairHi: "#9a3412",
    skin: "#fed7ba",
    skinSh: "#edb693",
    top: "#e11d48",
    topSh: "#be123c",
    accent: "#fecdd3",
    pants: "#1e293b",
    shoes: "#991b1b",
    scarf: "#ffffff",
    hat: null,
    glasses: false
  },
  {
    id: "boy_leo",
    label: "Leo",
    emoji: "🧑",
    gender: "boy",
    hairStyle: "parted",
    hair: "#5b3218",
    hairHi: "#7c4724",
    skin: "#f6c49f",
    skinSh: "#e0a57f",
    top: "#15803d",
    topSh: "#166534",
    accent: "#fbbf24",
    pants: "#334155",
    shoes: "#0f172a",
    scarf: null,
    hat: null,
    glasses: true
  },
  {
    id: "girl_chloe",
    label: "Chloe",
    emoji: "👧",
    gender: "girl",
    hairStyle: "hat_long",
    hair: "#1e1b2e",
    hairHi: "#3b3556",
    skin: "#e9b58f",
    skinSh: "#cf9670",
    top: "#ea580c",
    topSh: "#c2410c",
    accent: "#fef3c7",
    pants: "#1e3a8a",
    shoes: "#78350f",
    scarf: "#fde68a",
    hat: { brim: "#dc2626", crown: "#b91c1c", pom: "#ffffff" },
    glasses: false
  },
  {
    id: "boy_sam",
    label: "Sam",
    emoji: "🧑",
    gender: "boy",
    hairStyle: "beanie",
    hair: "#0f172a",
    hairHi: "#334155",
    skin: "#c68b59",
    skinSh: "#a46d3f",
    top: "#0284c7",
    topSh: "#0369a1",
    accent: "#bae6fd",
    pants: "#1e293b",
    shoes: "#f1f5f9",
    scarf: null,
    hat: { brim: "#ffffff", crown: "#dc2626", pom: "#ffffff" },
    glasses: false
  },
  {
    id: "girl_luna",
    label: "Luna",
    emoji: "👧",
    gender: "girl",
    hairStyle: "bob",
    hair: "#d97706",
    hairHi: "#fbbf24",
    skin: "#fde0c8",
    skinSh: "#efc3a4",
    top: "#7c3aed",
    topSh: "#6d28d9",
    accent: "#e9d5ff",
    pants: "#0f172a",
    shoes: "#e2e8f0",
    scarf: null,
    hat: null,
    glasses: true
  }
];

const EXTRA_CHARACTER_STYLES = [
  {
    id: "boy_dj",
    hairStyle: "spiky",
    hair: "#0f172a",
    hairHi: "#38bdf8",
    skin: "#f6c49f",
    skinSh: "#e0a57f",
    top: "#1e1b4b",
    topSh: "#0f172a",
    accent: "#22d3ee",
    pants: "#1e293b",
    shoes: "#f43f5e",
    scarf: null,
    hat: null,
    glasses: true,
    headphones: "#22d3ee"
  },
  {
    id: "boy_guard",
    hairStyle: "parted",
    hair: "#451a03",
    hairHi: "#78350f",
    skin: "#fed7ba",
    skinSh: "#edb693",
    top: "#1e3a8a",
    topSh: "#172554",
    accent: "#fbbf24",
    pants: "#0f172a",
    shoes: "#020617",
    scarf: null,
    hat: { brim: "#fbbf24", crown: "#1e3a8a", pom: null },
    glasses: false
  }
];

const DEFAULT_WISHES = [
  { author: "Holly", avatar: "🧝", date: "Dec 24", text: "Wishing everyone warm cocoa, peaceful nights, and a magical New Year! ✨" },
  { author: "Nick",  avatar: "🎅", date: "Dec 24", text: "May joy and kindness fill every home around the world this Christmas! 🎄" },
  { author: "Noel",  avatar: "⛄", date: "Dec 23", text: "Just bowled a 6/6 STRIKE on the Northern Sledding Hill! 🛷🎳" },
  { author: "Clara", avatar: "🦌", date: "Dec 23", text: "Hop aboard the Village Toy Train for a cozy tour around every district! 🚂" },
  { author: "Pip",   avatar: "🍪", date: "Dec 22", text: "Step into Santa's Workshop (North-West) to launch 3D AR Magic—watch out for the Naughty Scanner! 🚨" }
];

const FUNNY_FREEZE_QUOTES = [
  "🥶 Hey! Cold!",
  "❄️ Who threw that?!",
  "☃️ I'm already a snowman!",
  "🎅 You're going on the Naughty List!",
  "🧊 Brain freeze!!",
  "😱 My hot cocoa!!"
];

const ICE_FISHING_CATCHES = [
  { icon: "🥾", rare: false, text: "🎣 Caught a... Frozen Left Rubber Boot?! 🥾❄️" },
  { icon: "🦀", rare: false, text: "🎣 Whoa! A Grumpy Crab wearing a tiny Santa hat! 🦀🎅" },
  { icon: "💡", rare: false, text: "🎣 Reeled up 40 feet of tangled 2019 fairy lights! 💡🔌" },
  { icon: "🧱", rare: false, text: "🎣 Oof—heavy! Aunt Martha's indestructible 1998 Fruitcake! 🧱" },
  { icon: "🎺", rare: false, text: "🎣 A soggy brass kazoo still humming Jingle Bells! 🎺🐟" },
  { icon: "🧦", rare: false, text: "🎣 Caught an Elf's polka-dot thermal sock! 🧦🥶" },
  { icon: "🦄", rare: true,  text: "🌟 LEGENDARY CATCH!! The Golden Arctic Narwhal!! 🦄✨" }
];

// ============================================================================
// 1. CENTRAL STATE (FIREBASE REALTIME DATABASE READY)
// ============================================================================
const state = {
  entered: false,
  selectedAvatar: "boy_alex",
  snowballHits: 0,
  cookiesCaught: 0,
  hasCrown: false,
  ridingTrain: false,
  espressoTimestamps: [],
  lastThrowAt: 0,
  activeEffect: null, // { type, label, icon, until, duration, subVariant }
  localPlayer: {
    id: "local_" + Math.random().toString(36).slice(2, 9),
    name: "You",
    avatar: "boy_alex",
    x: WORLD.spawnX,
    y: WORLD.spawnY,
    vx: 0,
    vy: 0,
    speed: 215,
    dir: 0, // 0=down, 1=up, 2=left, 3=right
    frame: 0,
    animTimer: 0,
    isMoving: false,
    onIce: false,
    onDisco: false,
    frozenUntil: 0,
    spinUntil: 0,
    lastBumpAt: 0,
    bubbleText: "",
    bubbleUntil: 0
  },
  remotePlayers: new Map(),
  camera: { x: WORLD.spawnX, y: WORLD.spawnY },
  activeHotspot: null,
  minimapVisible: false,
  chatOpen: false,
  emotesOpen: false,
  lastSyncAt: 0
};

// ============================================================================
// 2. TILE TYPES, CUTAWAY ROOMS, ZONE LABELS & O(1) COLLISION GRID
// ============================================================================
const T_SNOW        = 0;
const T_WOOD_FLOOR  = 1;
const T_COBBLESTONE = 2;
const T_RUG_BLUE    = 3;
const T_RUG_PURPLE  = 4;
const T_RUG_CREAM   = 5;
const T_RUG_RED     = 6;
const T_ICE         = 7;
const T_WALL_BODY   = 8;
const T_WALL_TOP    = 9;
const T_TRACK       = 10;
const T_TRACK_CROSS = 11;
const T_DISCO       = 12;
const T_SLED_CHUTE  = 13;

const floorGrid = new Uint8Array(COLS * ROWS);
const solidGrid = new Uint8Array(COLS * ROWS);

function setTile(tx, ty, type, solid = 0) {
  if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return;
  const idx = ty * COLS + tx;
  floorGrid[idx] = type;
  if (solid !== null) solidGrid[idx] = solid;
}

function fillRectTiles(x0, y0, w, h, type, solid = 0) {
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      setTile(x, y, type, solid);
    }
  }
}

function buildCutawayRoom(x0, y0, w, h, floorType, doors = []) {
  fillRectTiles(x0, y0, w, h, floorType, 0);
  const isDoor = (tx, ty) => doors.some(([dx, dy]) => Math.abs(tx - dx) <= 1 && Math.abs(ty - dy) <= 1);

  for (let x = x0; x < x0 + w; x++) {
    if (!isDoor(x, y0)) {
      setTile(x, y0, T_WALL_TOP, 1);
      setTile(x, y0 + 1, T_WALL_BODY, 1);
    }
    if (!isDoor(x, y0 + h - 1)) {
      setTile(x, y0 + h - 2, T_WALL_TOP, 1);
      setTile(x, y0 + h - 1, T_WALL_BODY, 1);
    }
  }
  for (let y = y0; y < y0 + h; y++) {
    if (!isDoor(x0, y)) setTile(x0, y, T_WALL_TOP, 1);
    if (!isDoor(x0 + w - 1, y)) setTile(x0 + w - 1, y, T_WALL_TOP, 1);
  }
}

// Subtle Gather.town-Style Foreground Zone Labels (clean, never cluttering paths or sprites!)
const ZONE_LABELS = [
  { text: "Santa's Workshop",   tx: 13.5, ty: 4.5 },
  { text: "Sledding Hill",      tx: 48.5, ty: 2.8 },
  { text: "Post Office",        tx: 82.5, ty: 4.5 },
  { text: "Cocoa & Espresso",   tx: 28.0, ty: 23.5 },
  { text: "Wishing Square",     tx: 48.5, ty: 26.8 },
  { text: "DJ Leo's Disco",     tx: 28.0, ty: 40.5 },
  { text: "Gingerbread Bakery", tx: 68.0, ty: 40.5 },
  { text: "Frozen Lake",        tx: 87.0, ty: 23.6 },
  { text: "⛸️ Ice Skating & Snowball Arena", tx: 97.0, ty: 54.0 }
];

const LANDMARKS = [
  {
    id: "wishing_tree",
    name: "Giant Wishing Tree",
    prompt: "Open Wishing Wall",
    icon: "🎄",
    x: 48 * TILE + 16,
    y: 32 * TILE + 16,
    interactX: 48 * TILE + 16,
    interactY: 33.6 * TILE,
    radius: 90
  },
  {
    id: "santa_cabin",
    name: "Santa's AR Desk",
    prompt: "Launch Santa's AR Magic",
    icon: "🎅",
    x: 13.5 * TILE,
    y: 9.8 * TILE,
    interactX: 13.5 * TILE,
    interactY: 11.0 * TILE,
    radius: 80
  },
  {
    id: "scanner_gate",
    name: "Naughty-or-Nice Scanner",
    prompt: "Run Naughty/Nice Scan",
    icon: "🚨",
    x: 13.5 * TILE,
    y: 17.5 * TILE,
    interactX: 13.5 * TILE,
    interactY: 17.5 * TILE,
    radius: 68
  },
  {
    id: "sled_launch",
    name: "Hilltop Toboggan",
    prompt: "Ride Sled (Snowman Bowling!)",
    icon: "🛷",
    x: 48 * TILE + 16,
    y: 5.3 * TILE,
    interactX: 48 * TILE + 16,
    interactY: 5.3 * TILE,
    radius: 78
  },
  {
    id: "post_office",
    name: "North Pole Post Desk",
    prompt: "Open Christmas Card Maker",
    icon: "📮",
    x: 82.5 * TILE,
    y: 9.8 * TILE,
    interactX: 82.5 * TILE,
    interactY: 11.0 * TILE,
    radius: 80
  },
  {
    id: "bonfire",
    name: "Town Square Bonfire",
    prompt: "Warm Up by the Fire",
    icon: "🔥",
    x: 48 * TILE + 16,
    y: 42 * TILE + 16,
    interactX: 48 * TILE + 16,
    interactY: 42 * TILE + 16,
    radius: 84
  },
  {
    id: "espresso_bar",
    name: "Holiday Espresso Counter",
    prompt: "Drink Holiday Espresso",
    icon: "☕",
    x: 25.5 * TILE,
    y: 26.8 * TILE,
    interactX: 25.5 * TILE,
    interactY: 28.0 * TILE,
    radius: 76
  },
  {
    id: "dj_booth",
    name: "DJ Pingu's Turntables",
    prompt: "Drop the Disco Bass!",
    icon: "🪩",
    x: 24.0 * TILE,
    y: 43.2 * TILE,
    interactX: 24.5 * TILE,
    interactY: 44.3 * TILE,
    radius: 80
  },
  {
    id: "cookie_oven",
    name: "Gingerbread Brick Oven",
    prompt: "Bake Runaway Cookie!",
    icon: "🍪",
    x: 72.2 * TILE,
    y: 43.2 * TILE,
    interactX: 71.2 * TILE,
    interactY: 44.4 * TILE,
    radius: 80
  },
  {
    id: "ice_fishing",
    name: "Arctic Ice-Fishing Hole",
    prompt: "Cast Ice-Fishing Line",
    icon: "🎣",
    x: 86.5 * TILE,
    y: 43.5 * TILE,
    interactX: 86.5 * TILE,
    interactY: 44.3 * TILE,
    radius: 86
  },
  {
    id: "skating_arena",
    name: "Ice Skating & Snowball Arena",
    prompt: "Start Snowball Arena Rush!",
    icon: "⛸️",
    x: 88.5 * TILE,
    y: 54.8 * TILE,
    interactX: 88.5 * TILE,
    interactY: 55.2 * TILE,
    radius: 85
  },
  {
    id: "station_north",
    name: "North Train Station",
    prompt: "Summon Express Toy Train",
    icon: "🚂",
    x: 37.5 * TILE,
    y: 19.2 * TILE,
    interactX: 37.5 * TILE,
    interactY: 19.5 * TILE,
    radius: 72
  },
  {
    id: "station_south",
    name: "South Train Station",
    prompt: "Summon Express Toy Train",
    icon: "🚂",
    x: 48.5 * TILE,
    y: 53.8 * TILE,
    interactX: 48.5 * TILE,
    interactY: 53.6 * TILE,
    radius: 72
  }
];

// Street Lamps (carefully clear of the railway loop x=16, x=78, y=20, y=52!)
const LAMP_COORDS = [
  [40, 28], [56, 28], [40, 39], [56, 39], [40, 45], [56, 45],
  [24, 34], [65, 34], [11, 22], [11, 33], [80, 22], [80, 49],
  [41, 18], [55, 18], [45, 55], [52, 55],
  // South-East Ice Skating & Snowball Arena Lamps
  [81, 55], [96, 55], [112, 55], [81, 78], [96, 78], [112, 78]
];

// ============================================================================
// 3. SPECIAL FEATURE STATES (SCANNER, SLEDDING, TRAIN, DISCO, COOKIE)
// ============================================================================
const scannerState = {
  mode: "idle", // "idle" | "nice" | "warn" | "naughty"
  flashUntil: 0,
  lastAutoScanAt: 0,
  guardAlertUntil: 0,
  guardNextThrowAt: 0
};

const sledState = {
  active: false,
  vy: 0,
  pinsResetAt: 0,
  pins: []
};

function initBowlingPins() {
  const rows = [
    [[48.5, 13.6]],
    [[47.5, 14.7], [49.5, 14.7]],
    [[46.5, 15.8], [48.5, 15.8], [50.5, 15.8]]
  ];
  sledState.pins = [];
  rows.forEach((r) => {
    r.forEach(([tx, ty]) => {
      sledState.pins.push({
        homeX: tx * TILE,
        homeY: ty * TILE,
        x: tx * TILE,
        y: ty * TILE,
        vx: 0,
        vy: 0,
        rot: 0,
        vRot: 0,
        knocked: false
      });
    });
  });
}
initBowlingPins();

// Closed Railway Loop Geometry: tx = 16..78, ty = 20..52 (centers 16.5..78.5, 20.5..52.5)
const TRACK_LEFT   = 16 * TILE + 16;
const TRACK_RIGHT  = 78 * TILE + 16;
const TRACK_TOP    = 20 * TILE + 16;
const TRACK_BOTTOM = 52 * TILE + 16;
const TRACK_W      = TRACK_RIGHT - TRACK_LEFT;  // 1984 px
const TRACK_H      = TRACK_BOTTOM - TRACK_TOP;  // 1024 px
const TRACK_PERIM  = 2 * (TRACK_W + TRACK_H);   // 6016 px

const trainState = {
  dist: 940, // Starts along top rail near North Station!
  baseSpeed: 142,
  turboUntil: 0,
  smokeTimer: 0,
  lastBoardToggleAt: 0
};

function getPointOnTrainTrack(rawDist) {
  let d = ((rawDist % TRACK_PERIM) + TRACK_PERIM) % TRACK_PERIM;
  if (d < TRACK_W) {
    return { x: TRACK_LEFT + d, y: TRACK_TOP, dir: 3, vx: 1, vy: 0 };
  }
  d -= TRACK_W;
  if (d < TRACK_H) {
    return { x: TRACK_RIGHT, y: TRACK_TOP + d, dir: 0, vx: 0, vy: 1 };
  }
  d -= TRACK_H;
  if (d < TRACK_W) {
    return { x: TRACK_RIGHT - d, y: TRACK_BOTTOM, dir: 2, vx: -1, vy: 0 };
  }
  d -= TRACK_W;
  return { x: TRACK_LEFT, y: TRACK_BOTTOM - d, dir: 1, vx: 0, vy: -1 };
}

// Runaway Gingerbread Cookie State
const COOKIE_WAYPOINTS = [
  [67.5, 37.0], [56.5, 37.0], [56.5, 29.0], [40.5, 29.0],
  [40.5, 37.0], [18.5, 37.0], [18.5, 21.5], [48.5, 21.5],
  [48.5, 45.0], [67.5, 45.0]
];

const cookieState = {
  active: false,
  x: 71.5 * TILE,
  y: 44.5 * TILE,
  dir: 2,
  frame: 1,
  animTimer: 0,
  wpIndex: 0,
  speed: 238,
  crumbTimer: 0,
  tauntTimer: 0,
  bubbleText: "",
  bubbleUntil: 0,
  nextSpawnAt: 0
};

const DISCO_PALETTE = ["#f43f5e", "#fbbf24", "#22d3ee", "#a855f7", "#4ade80", "#fb923c"];

// ============================================================================
// 4. PIXEL-ART SPRITE ATLAS, PROP ATLAS & PRE-BAKED TWILIGHT LIGHTMAP
// ============================================================================
const spriteAtlas = new Map();
const propSprites = {};

const worldBaseCanvas = document.createElement("canvas");
worldBaseCanvas.width = WORLD.width;
worldBaseCanvas.height = WORLD.height;

const worldLightCanvas = document.createElement("canvas");
worldLightCanvas.width = WORLD.width;
worldLightCanvas.height = WORLD.height;

const ySortedProps = [];
const animatedLights = [];

function makePixCanvas(pw, ph, scale = 2) {
  const c = document.createElement("canvas");
  c.width = pw * scale;
  c.height = ph * scale;
  const g = c.getContext("2d");
  g.imageSmoothingEnabled = false;
  g.scale(scale, scale);
  return { canvas: c, g };
}

function drawGatherHumanFrame(av, dir, step) {
  const { canvas: c, g } = makePixCanvas(22, 30, 2);
  const oy = step === 0 ? 0 : -1;
  const legL = step === 1 ? -1 : step === 2 ? 1 : 0;
  const legR = -legL;
  const armL = step === 1 ? 1 : step === 2 ? -1 : 0;
  const armR = -armL;

  // Back long hair layer (for long-haired girls facing down/side)
  if (av.hairStyle === "long" || av.hairStyle === "hat_long") {
    g.fillStyle = "#181d2f";
    g.fillRect(4, 9 + oy, 14, 10);
    g.fillStyle = av.hair;
    g.fillRect(5, 10 + oy, 12, 8);
  }

  // Legs & Sneakers
  g.fillStyle = "#181d2f";
  g.fillRect(6, 21 + Math.min(0, legL), 4, 7);
  g.fillRect(12, 21 + Math.min(0, legR), 4, 7);
  g.fillStyle = av.pants;
  g.fillRect(7, 21 + Math.min(0, legL), 3, 4);
  g.fillRect(12, 21 + Math.min(0, legR), 3, 4);
  // Crisp shoes
  g.fillStyle = av.shoes;
  g.fillRect(7, 25 + Math.min(0, legL), 3, 2);
  g.fillRect(12, 25 + Math.min(0, legR), 3, 2);

  // Arms + Hands
  g.fillStyle = "#181d2f";
  g.fillRect(3, 14 + oy + armL, 3, 7);
  g.fillRect(16, 14 + oy + armR, 3, 7);
  g.fillStyle = av.topSh;
  g.fillRect(4, 15 + oy + armL, 2, 4);
  g.fillRect(16, 15 + oy + armR, 2, 4);
  g.fillStyle = av.skin;
  g.fillRect(4, 19 + oy + armL, 2, 2);
  g.fillRect(16, 19 + oy + armR, 2, 2);

  // Torso (Hoodie / Cardigan / Cozy Winter Sweater)
  g.fillStyle = "#181d2f";
  g.fillRect(5, 13 + oy, 12, 9);
  g.fillStyle = av.top;
  g.fillRect(6, 14 + oy, 10, 7);
  g.fillStyle = av.topSh;
  g.fillRect(6, 19 + oy, 10, 2);

  // Clothing details (hoodie collar / stripes / cozy scarf)
  if (dir !== 1) {
    g.fillStyle = av.accent;
    if (av.hairStyle === "spiky") {
      // Hoodie drawstrings
      g.fillRect(9, 15 + oy, 1, 3);
      g.fillRect(12, 15 + oy, 1, 3);
    } else if (av.hairStyle === "long" || av.hairStyle === "bob") {
      // Cozy sweater collar & subtle chest trim
      g.fillRect(8, 14 + oy, 6, 1);
      g.fillRect(7, 17 + oy, 8, 1);
    } else {
      // Jacket zipper / badge
      g.fillRect(10, 14 + oy, 2, 6);
    }
    if (av.scarf) {
      g.fillStyle = av.scarf;
      g.fillRect(6, 14 + oy, 10, 2);
      g.fillRect(12, 16 + oy, 2, 3);
    }
  }

  // Head Outline + Ears
  g.fillStyle = "#181d2f";
  g.fillRect(5, 3 + oy, 12, 11);
  g.fillRect(4, 5 + oy, 14, 8);
  g.fillStyle = av.skinSh;
  g.fillRect(4, 9 + oy, 1, 2);
  g.fillRect(17, 9 + oy, 1, 2);

  // Face Skin + Shading
  g.fillStyle = av.skin;
  g.fillRect(6, 5 + oy, 10, 8);
  g.fillStyle = av.skinSh;
  g.fillRect(6, 12 + oy, 10, 1);

  if (dir === 1) {
    // Facing Away — full hair back!
    g.fillStyle = av.hair;
    g.fillRect(5, 4 + oy, 12, 9);
    g.fillStyle = av.hairHi;
    g.fillRect(7, 5 + oy, 8, 2);
    if (av.hairStyle === "long" || av.hairStyle === "hat_long") {
      g.fillRect(5, 13 + oy, 12, 5);
    }
  } else {
    const sh = dir === 2 ? -1 : dir === 3 ? 1 : 0;
    // Expressive Gather.town eyes (2px tall with subtle cheek blush)
    g.fillStyle = "#181d2f";
    if (dir !== 3) g.fillRect(8 + sh, 9 + oy, 2, 2);
    if (dir !== 2) g.fillRect(12 + sh, 9 + oy, 2, 2);
    // Tiny eye glint
    g.fillStyle = "#ffffff";
    if (dir !== 3) g.fillRect(8 + sh, 9 + oy, 1, 1);
    if (dir !== 2) g.fillRect(12 + sh, 9 + oy, 1, 1);

    // Optional stylish glasses!
    if (av.glasses) {
      g.fillStyle = "#0f172a";
      g.fillRect(7 + sh, 8 + oy, 4, 1);
      g.fillRect(11 + sh, 8 + oy, 4, 1);
      g.fillRect(10 + sh, 9 + oy, 2, 1);
    } else if (av.gender === "girl") {
      g.fillStyle = "#fda4af";
      if (dir !== 3) g.fillRect(7 + sh, 11 + oy, 2, 1);
      if (dir !== 2) g.fillRect(13 + sh, 11 + oy, 2, 1);
    }

    // Hair Front & Top Bangs by Style
    g.fillStyle = av.hair;
    g.fillRect(5, 3 + oy, 12, 4);
    g.fillStyle = av.hairHi;
    g.fillRect(7, 4 + oy, 7, 1);

    if (av.hairStyle === "spiky") {
      g.fillStyle = av.hair;
      g.fillRect(6, 2 + oy, 2, 2);
      g.fillRect(10, 1 + oy, 3, 2);
      g.fillRect(14, 2 + oy, 2, 2);
      g.fillRect(7, 6 + oy, 2, 2);
      g.fillRect(11, 6 + oy, 2, 2);
      g.fillRect(15, 6 + oy, 2, 3);
    } else if (av.hairStyle === "parted") {
      g.fillStyle = av.hair;
      g.fillRect(5, 5 + oy, 4, 3);
      g.fillRect(9, 5 + oy, 7, 2);
      g.fillRect(16, 5 + oy, 1, 4);
    } else if (av.hairStyle === "long" || av.hairStyle === "hat_long") {
      g.fillStyle = av.hair;
      g.fillRect(5, 5 + oy, 2, 10);
      g.fillRect(15, 5 + oy, 2, 10);
      g.fillRect(7, 6 + oy, 4, 2);
      g.fillRect(12, 6 + oy, 3, 2);
    } else if (av.hairStyle === "bob") {
      g.fillStyle = av.hair;
      g.fillRect(4, 5 + oy, 3, 8);
      g.fillRect(15, 5 + oy, 3, 8);
      g.fillRect(7, 6 + oy, 8, 2);
    } else if (av.hairStyle === "beanie") {
      g.fillStyle = av.hair;
      g.fillRect(5, 6 + oy, 2, 3);
      g.fillRect(15, 6 + oy, 2, 3);
    }
  }

  // Optional Cozy Winter Hat / Guard Cap / Beanie
  if (av.hat) {
    g.fillStyle = "#181d2f";
    g.fillRect(4, 1 + oy, 14, 5);
    g.fillStyle = av.hat.crown;
    g.fillRect(5, 2 + oy, 12, 3);
    g.fillStyle = av.hat.brim;
    g.fillRect(4, 4 + oy, 14, 2);
    if (av.hat.pom) {
      g.fillStyle = av.hat.pom;
      g.fillRect(10, 0 + oy, 3, 2);
    }
  }

  // Optional Neon DJ Headphones
  if (av.headphones) {
    g.fillStyle = av.headphones;
    g.fillRect(4, 3 + oy, 14, 2);
    g.fillRect(3, 6 + oy, 2, 5);
    g.fillRect(17, 6 + oy, 2, 5);
    g.fillStyle = "#f43f5e";
    g.fillRect(3, 8 + oy, 2, 2);
    g.fillRect(17, 8 + oy, 2, 2);
  }

  return c;
}

function bakeCharacterSprites() {
  [...AVATARS, ...EXTRA_CHARACTER_STYLES].forEach((av) => {
    const dirs = [[], [], [], []];
    for (let dir = 0; dir < 4; dir++) {
      for (let step = 0; step < 3; step++) {
        dirs[dir].push(drawGatherHumanFrame(av, dir, step));
      }
    }
    spriteAtlas.set(av.id, dirs);
  });

  // Walking Gift Box Disguise ("giftbox")
  const giftDirs = [[], [], [], []];
  for (let dir = 0; dir < 4; dir++) {
    for (let step = 0; step < 3; step++) {
      const { canvas: c, g } = makePixCanvas(22, 30, 2);
      const oy = step === 0 ? 0 : -1;
      const legL = step === 1 ? -1 : step === 2 ? 1 : 0;

      g.fillStyle = "#181d2f";
      g.fillRect(7, 23 + Math.min(0, legL), 3, 4);
      g.fillRect(12, 23 + Math.min(0, -legL), 3, 4);

      g.fillStyle = "#181d2f";
      g.fillRect(4, 9 + oy, 14, 15);
      g.fillStyle = "#dc2626";
      g.fillRect(5, 10 + oy, 12, 13);
      g.fillStyle = "#ef4444";
      g.fillRect(4, 9 + oy, 14, 4);

      g.fillStyle = "#fbbf24";
      g.fillRect(10, 9 + oy, 2, 14);
      g.fillRect(5, 16 + oy, 12, 2);
      g.fillRect(7, 6 + oy, 3, 3);
      g.fillRect(12, 6 + oy, 3, 3);
      g.fillStyle = "#fef08a";
      g.fillRect(10, 7 + oy, 2, 2);

      if (dir !== 1) {
        const shift = dir === 2 ? -1 : dir === 3 ? 1 : 0;
        g.fillStyle = "#0f172a";
        g.fillRect(7 + shift, 13 + oy, 6, 2);
        g.fillStyle = "#ffffff";
        g.fillRect(8 + shift, 13 + oy, 1, 1);
        g.fillRect(12 + shift, 13 + oy, 1, 1);
      }
      giftDirs[dir].push(c);
    }
  }
  spriteAtlas.set("giftbox", giftDirs);

  // Runaway Gingerbread Sprinter ("runaway_cookie")
  const cookieDirs = [[], [], [], []];
  for (let dir = 0; dir < 4; dir++) {
    for (let step = 0; step < 3; step++) {
      const { canvas: c, g } = makePixCanvas(20, 26, 2);
      const oy = step === 1 ? -2 : 0;
      const leg = step === 1 ? -2 : step === 2 ? 2 : 0;

      g.fillStyle = "#451a03";
      g.fillRect(5, 19 + Math.min(0, leg), 4, 5);
      g.fillRect(11, 19 + Math.min(0, -leg), 4, 5);
      g.fillStyle = "#d97706";
      g.fillRect(6, 19 + Math.min(0, leg), 2, 4);
      g.fillRect(12, 19 + Math.min(0, -leg), 2, 4);

      g.fillStyle = "#451a03";
      g.fillRect(4, 12 + oy, 12, 8);
      g.fillStyle = "#b45309";
      g.fillRect(5, 13 + oy, 10, 6);
      g.fillStyle = "#22c55e";
      g.fillRect(9, 14 + oy, 2, 2);
      g.fillStyle = "#ef4444";
      g.fillRect(9, 17 + oy, 2, 2);

      g.fillStyle = "#451a03";
      g.fillRect(4, 3 + oy, 12, 10);
      g.fillStyle = "#d97706";
      g.fillRect(5, 4 + oy, 10, 8);
      g.fillStyle = "#ef4444";
      g.fillRect(4, 5 + oy, 12, 2);
      g.fillStyle = "#ffffff";
      g.fillRect(6, 3 + oy, 8, 2);

      if (dir !== 1) {
        g.fillStyle = "#ffffff";
        g.fillRect(7, 8 + oy, 2, 2);
        g.fillRect(11, 8 + oy, 2, 2);
        g.fillStyle = "#0f172a";
        g.fillRect(8, 8 + oy, 1, 1);
        g.fillRect(12, 8 + oy, 1, 1);
      }
      cookieDirs[dir].push(c);
    }
  }
  spriteAtlas.set("runaway_cookie", cookieDirs);
}

function bakePropSprites() {
  // 1. Pine Tree
  {
    const { canvas: c, g } = makePixCanvas(36, 48, 2);
    g.fillStyle = "#2b1d14";
    g.fillRect(14, 36, 8, 8);
    g.fillStyle = "#6b4226";
    g.fillRect(15, 36, 6, 7);
    const tiers = [
      [4, 28, 28, 10, "#1e4620", "#2d6a30"],
      [7, 19, 22, 11, "#245527", "#38803c"],
      [10, 10, 16, 11, "#2d6a30", "#4caf50"],
      [13, 3, 10, 9, "#38803c", "#66bb6a"]
    ];
    tiers.forEach(([x, y, w, h, dark, mid]) => {
      g.fillStyle = "#142818";
      g.fillRect(x - 1, y - 1, w + 2, h + 2);
      g.fillStyle = dark;
      g.fillRect(x, y, w, h);
      g.fillStyle = mid;
      g.fillRect(x + 2, y + 1, w - 4, h - 4);
      g.fillStyle = "#f1f5f9";
      g.fillRect(x + 1, y, w - 2, 3);
    });
    propSprites.pineTree = { canvas: c, shadowRx: 22, shadowRy: 8 };
  }

  // 2. Birch Tree
  {
    const { canvas: c, g } = makePixCanvas(34, 46, 2);
    g.fillStyle = "#262b44";
    g.fillRect(13, 28, 8, 14);
    g.fillStyle = "#f1f5f9";
    g.fillRect(14, 28, 6, 13);
    g.fillStyle = "#475569";
    g.fillRect(14, 31, 3, 1);
    g.fillRect(17, 35, 3, 1);
    const puffs = [[6, 14, 22, 15], [9, 6, 16, 12]];
    puffs.forEach(([x, y, w, h]) => {
      g.fillStyle = "#1e3a2f";
      g.fillRect(x - 1, y - 1, w + 2, h + 2);
      g.fillStyle = "#4d9262";
      g.fillRect(x, y, w, h);
      g.fillStyle = "#74c38a";
      g.fillRect(x + 2, y + 1, w - 4, h - 5);
      g.fillStyle = "#f8fafc";
      g.fillRect(x + 2, y, w - 4, 3);
    });
    propSprites.birchTree = { canvas: c, shadowRx: 19, shadowRy: 7 };
  }

  // 3. Workstation Desk
  {
    const { canvas: c, g } = makePixCanvas(48, 32, 2);
    g.fillStyle = "#262b44";
    g.fillRect(19, 21, 10, 10);
    g.fillStyle = "#475569";
    g.fillRect(20, 22, 8, 8);
    g.fillStyle = "#334155";
    g.fillRect(2, 8, 44, 15);
    g.fillStyle = "#f1f5f9";
    g.fillRect(3, 9, 42, 10);
    g.fillStyle = "#cbd5e1";
    g.fillRect(3, 19, 42, 3);
    g.fillStyle = "#1e293b";
    g.fillRect(16, 2, 16, 10);
    g.fillStyle = "#38bdf8";
    g.fillRect(17, 3, 14, 7);
    g.fillStyle = "#f472b6";
    g.fillRect(19, 5, 5, 3);
    g.fillStyle = "#334155";
    g.fillRect(22, 12, 4, 2);
    g.fillStyle = "#f59e0b";
    g.fillRect(37, 4, 6, 5);
    g.fillStyle = "#d97706";
    g.fillRect(39, 9, 2, 4);
    g.fillStyle = "#dc2626";
    g.fillRect(7, 12, 4, 4);
    propSprites.desk = { canvas: c, shadowRx: 38, shadowRy: 9 };
  }

  // 4. Sofa Set
  {
    const { canvas: c, g } = makePixCanvas(52, 30, 2);
    g.fillStyle = "#451a03";
    g.fillRect(4, 2, 44, 15);
    g.fillStyle = "#d97706";
    g.fillRect(5, 3, 42, 6);
    g.fillStyle = "#f59e0b";
    g.fillRect(5, 9, 42, 7);
    g.fillStyle = "#b45309";
    g.fillRect(19, 4, 1, 12);
    g.fillRect(32, 4, 1, 12);
    g.fillStyle = "#451a03";
    g.fillRect(15, 20, 22, 9);
    g.fillStyle = "#d97706";
    g.fillRect(16, 21, 20, 6);
    g.fillStyle = "#16a34a";
    g.fillRect(24, 23, 4, 2);
    g.fillStyle = "#dc2626";
    g.fillRect(25, 23, 2, 1);
    propSprites.sofaSet = { canvas: c, shadowRx: 40, shadowRy: 9 };
  }

  // 5. Shelf
  {
    const { canvas: c, g } = makePixCanvas(32, 28, 2);
    g.fillStyle = "#1e293b";
    g.fillRect(2, 1, 28, 26);
    g.fillStyle = "#475569";
    g.fillRect(3, 2, 26, 24);
    for (let row = 0; row < 3; row++) {
      const sy = 4 + row * 7;
      g.fillStyle = "#1e293b";
      g.fillRect(4, sy, 24, 5);
      const cols = ["#ef4444", "#fbbf24", "#22c55e", "#38bdf8", "#f472b6"];
      for (let b = 0; b < 5; b++) {
        g.fillStyle = cols[(b + row * 2) % cols.length];
        g.fillRect(5 + b * 4.5, sy + 1, 3, 4);
      }
    }
    propSprites.shelf = { canvas: c, shadowRx: 26, shadowRy: 7 };
  }

  // 6. Potted Plant
  {
    const { canvas: c, g } = makePixCanvas(16, 22, 2);
    g.fillStyle = "#7c2d12";
    g.fillRect(4, 14, 8, 7);
    g.fillStyle = "#9a3412";
    g.fillRect(3, 13, 10, 2);
    g.fillStyle = "#15803d";
    g.fillRect(2, 4, 12, 9);
    g.fillStyle = "#22c55e";
    g.fillRect(4, 2, 8, 9);
    g.fillStyle = "#ef4444";
    g.fillRect(5, 5, 2, 2);
    g.fillRect(9, 7, 2, 2);
    propSprites.plant = { canvas: c, shadowRx: 11, shadowRy: 5 };
  }

  // 7. Giant Wishing Tree
  {
    const { canvas: c, g } = makePixCanvas(68, 86, 2);
    g.fillStyle = "#3e2211";
    g.fillRect(28, 66, 12, 14);
    const gifts = [[14, 70, "#dc2626", "#fbbf24"], [42, 71, "#2563eb", "#ffffff"], [28, 73, "#16a34a", "#ef4444"]];
    gifts.forEach(([gx, gy, box, rib]) => {
      g.fillStyle = "#1e2238";
      g.fillRect(gx - 1, gy - 1, 10, 9);
      g.fillStyle = box;
      g.fillRect(gx, gy, 8, 7);
      g.fillStyle = rib;
      g.fillRect(gx + 3, gy, 2, 7);
      g.fillRect(gx, gy + 3, 8, 2);
    });
    const tiers = [
      [6,  50, 56, 18, "#14532d", "#166534"],
      [11, 35, 46, 17, "#166534", "#15803d"],
      [17, 21, 34, 16, "#15803d", "#16a34a"],
      [23, 9,  22, 14, "#16a34a", "#22c55e"]
    ];
    tiers.forEach(([x, y, w, h, d, m]) => {
      g.fillStyle = "#0f291a";
      g.fillRect(x - 1, y - 1, w + 2, h + 2);
      g.fillStyle = d;
      g.fillRect(x, y, w, h);
      g.fillStyle = m;
      g.fillRect(x + 3, y + 2, w - 6, h - 5);
      g.fillStyle = "#f8fafc";
      g.fillRect(x + 2, y, w - 4, 3);
    });
    g.fillStyle = "#f59e0b";
    g.fillRect(31, 1, 6, 8);
    g.fillRect(29, 3, 10, 4);
    g.fillStyle = "#fef08a";
    g.fillRect(32, 2, 4, 6);
    propSprites.wishingTree = { canvas: c, shadowRx: 48, shadowRy: 16 };
  }

  // 8. Street Lamp
  {
    const { canvas: c, g } = makePixCanvas(14, 34, 2);
    g.fillStyle = "#1e293b";
    g.fillRect(5, 8, 4, 24);
    g.fillRect(3, 30, 8, 3);
    g.fillStyle = "#0f172a";
    g.fillRect(2, 2, 10, 7);
    g.fillStyle = "#fef08a";
    g.fillRect(4, 4, 6, 4);
    propSprites.lamp = { canvas: c, shadowRx: 10, shadowRy: 4 };
  }

  // 9. Collectible Mystery Gift Box Sprite
  {
    const { canvas: c, g } = makePixCanvas(18, 18, 2);
    g.fillStyle = "#1e1b4b";
    g.fillRect(2, 4, 14, 13);
    g.fillStyle = "#9333ea";
    g.fillRect(3, 6, 12, 10);
    g.fillStyle = "#a855f7";
    g.fillRect(2, 4, 14, 4);
    g.fillStyle = "#fbbf24";
    g.fillRect(8, 4, 2, 12);
    g.fillRect(3, 10, 12, 2);
    g.fillRect(5, 1, 3, 3);
    g.fillRect(10, 1, 3, 3);
    g.fillStyle = "#fef08a";
    g.fillRect(8, 2, 2, 2);
    propSprites.mysteryGift = c;
  }

  // 10. Scanner Gate Candy-Tech Pillar
  {
    const { canvas: c, g } = makePixCanvas(18, 40, 2);
    g.fillStyle = "#0f172a";
    g.fillRect(3, 2, 12, 36);
    g.fillStyle = "#334155";
    g.fillRect(4, 3, 10, 34);
    for (let y = 6; y < 32; y += 6) {
      g.fillStyle = "#dc2626";
      g.fillRect(5, y, 8, 3);
      g.fillStyle = "#f8fafc";
      g.fillRect(5, y + 3, 8, 3);
    }
    g.fillStyle = "#fbbf24";
    g.fillRect(3, 2, 12, 3);
    propSprites.scannerPillar = { canvas: c, shadowRx: 12, shadowRy: 5 };
  }

  // 11. Wooden Toboggan Sled
  {
    const { canvas: c, g } = makePixCanvas(24, 30, 2);
    // Steel runners
    g.fillStyle = "#94a3b8";
    g.fillRect(3, 3, 2, 25);
    g.fillRect(19, 3, 2, 25);
    // Cedar & red slats
    g.fillStyle = "#451a03";
    g.fillRect(5, 5, 14, 21);
    g.fillStyle = "#d97706";
    g.fillRect(6, 6, 4, 19);
    g.fillRect(14, 6, 4, 19);
    g.fillStyle = "#dc2626";
    g.fillRect(10, 6, 4, 19);
    // Curved front curl
    g.fillStyle = "#fbbf24";
    g.fillRect(4, 3, 16, 3);
    propSprites.toboggan = c;
  }

  // 12. Bowling-Pin Snowman
  {
    const { canvas: c, g } = makePixCanvas(18, 26, 2);
    g.fillStyle = "#1e293b";
    g.fillRect(3, 11, 12, 13);
    g.fillRect(5, 3, 8, 9);
    g.fillStyle = "#ffffff";
    g.fillRect(4, 12, 10, 11);
    g.fillRect(6, 4, 6, 8);
    // Classic red twin bowling-pin stripes!
    g.fillStyle = "#dc2626";
    g.fillRect(5, 11, 8, 2);
    g.fillRect(4, 14, 10, 2);
    // Surprised eyes & carrot nose
    g.fillStyle = "#0f172a";
    g.fillRect(7, 6, 1, 2);
    g.fillRect(10, 6, 1, 2);
    g.fillStyle = "#f97316";
    g.fillRect(8, 8, 3, 2);
    propSprites.bowlingPin = c;
  }

  // 13. Fluffy Crash Snowbank (bottom of Sledding Hill)
  {
    const { canvas: c, g } = makePixCanvas(84, 24, 2);
    g.fillStyle = "#94a3b8";
    g.fillRect(4, 10, 76, 12);
    g.fillStyle = "#e2e8f0";
    g.fillRect(6, 7, 72, 13);
    g.fillStyle = "#ffffff";
    g.fillRect(10, 4, 64, 11);
    g.fillRect(22, 2, 40, 6);
    propSprites.snowbank = { canvas: c, shadowRx: 64, shadowRy: 12 };
  }

  // 14. Candy-Cane Chute Fence Post
  {
    const { canvas: c, g } = makePixCanvas(10, 20, 2);
    g.fillStyle = "#1e293b";
    g.fillRect(2, 2, 6, 17);
    for (let y = 3; y < 18; y += 4) {
      g.fillStyle = y % 8 === 3 ? "#dc2626" : "#ffffff";
      g.fillRect(3, y, 4, 2);
    }
    g.fillStyle = "#f8fafc";
    g.fillRect(2, 1, 6, 3);
    propSprites.candyPost = { canvas: c, shadowRx: 7, shadowRy: 3 };
  }

  // 15. Holiday Espresso Barista Counter
  {
    const { canvas: c, g } = makePixCanvas(54, 30, 2);
    g.fillStyle = "#271206";
    g.fillRect(2, 10, 50, 18);
    g.fillStyle = "#78350f";
    g.fillRect(3, 12, 48, 15);
    g.fillStyle = "#fde68a";
    g.fillRect(2, 9, 50, 4);
    // Brass & crimson Italian espresso machine
    g.fillStyle = "#991b1b";
    g.fillRect(8, 2, 16, 9);
    g.fillStyle = "#fbbf24";
    g.fillRect(9, 1, 14, 2);
    g.fillRect(12, 6, 8, 4);
    // Stacked cups
    g.fillStyle = "#ffffff";
    g.fillRect(30, 5, 4, 4);
    g.fillRect(35, 5, 4, 4);
    g.fillRect(32, 2, 4, 3);
    // Mini danger sign
    g.fillStyle = "#0f172a";
    g.fillRect(42, 3, 8, 7);
    g.fillStyle = "#fbbf24";
    g.fillRect(45, 4, 2, 4);
    propSprites.espressoBar = { canvas: c, shadowRx: 44, shadowRy: 10 };
  }

  // 16. Neon DJ Turntable Booth
  {
    const { canvas: c, g } = makePixCanvas(56, 30, 2);
    g.fillStyle = "#0f172a";
    g.fillRect(2, 8, 52, 20);
    g.fillStyle = "#1e1b4b";
    g.fillRect(4, 10, 48, 16);
    // Neon magenta & cyan front equalizer bars
    const eqCols = ["#f43f5e", "#fbbf24", "#22d3ee", "#a855f7", "#4ade80"];
    for (let i = 0; i < 8; i++) {
      g.fillStyle = eqCols[i % eqCols.length];
      const h = 5 + ((i * 3) % 8);
      g.fillRect(8 + i * 5, 24 - h, 3, h);
    }
    // Dual vinyl turntables on top
    g.fillStyle = "#334155";
    g.fillRect(4, 6, 48, 5);
    g.fillStyle = "#020617";
    g.fillRect(11, 5, 11, 4);
    g.fillRect(34, 5, 11, 4);
    g.fillStyle = "#22d3ee";
    g.fillRect(15, 6, 3, 2);
    g.fillStyle = "#f43f5e";
    g.fillRect(38, 6, 3, 2);
    propSprites.djBooth = { canvas: c, shadowRx: 46, shadowRy: 10 };
  }

  // 17. Brick Gingerbread Oven
  {
    const { canvas: c, g } = makePixCanvas(38, 42, 2);
    // Chimney
    g.fillStyle = "#334155";
    g.fillRect(14, 0, 10, 12);
    // Red brick dome
    g.fillStyle = "#450a0a";
    g.fillRect(3, 10, 32, 30);
    g.fillStyle = "#991b1b";
    g.fillRect(5, 12, 28, 26);
    g.fillStyle = "#b91c1c";
    for (let y = 13; y < 35; y += 5) {
      g.fillRect(6, y, 11, 3);
      g.fillRect(20, y, 12, 3);
    }
    // Glowing hearth mouth
    g.fillStyle = "#1c1917";
    g.fillRect(10, 22, 18, 13);
    g.fillStyle = "#f97316";
    g.fillRect(12, 25, 14, 9);
    g.fillStyle = "#fef08a";
    g.fillRect(15, 28, 8, 5);
    propSprites.cookieOven = { canvas: c, shadowRx: 30, shadowRy: 9 };
  }

  // 18. Train Station Signpost
  {
    const { canvas: c, g } = makePixCanvas(28, 34, 2);
    g.fillStyle = "#1e293b";
    g.fillRect(12, 10, 4, 22);
    g.fillRect(9, 30, 10, 3);
    g.fillStyle = "#14532d";
    g.fillRect(2, 3, 24, 10);
    g.fillStyle = "#fbbf24";
    g.fillRect(2, 3, 24, 2);
    g.fillRect(2, 11, 24, 2);
    g.fillStyle = "#ffffff";
    g.fillRect(6, 7, 16, 2);
    propSprites.stationSign = { canvas: c, shadowRx: 14, shadowRy: 5 };
  }

  // 19. Arctic Ice-Fishing Hole + Stool & Bucket
  {
    const { canvas: c, g } = makePixCanvas(40, 26, 2);
    // Snowy ice rim + dark deep arctic water
    g.fillStyle = "#e0f2fe";
    g.fillRect(3, 8, 22, 14);
    g.fillStyle = "#0c4a6e";
    g.fillRect(5, 10, 18, 10);
    g.fillStyle = "#082f49";
    g.fillRect(7, 12, 14, 6);
    // Red & white bobber float!
    g.fillStyle = "#ef4444";
    g.fillRect(13, 13, 3, 2);
    g.fillStyle = "#ffffff";
    g.fillRect(13, 15, 3, 1);
    // Little wooden fishing stool & red bucket on right
    g.fillStyle = "#78350f";
    g.fillRect(28, 11, 9, 4);
    g.fillRect(29, 15, 2, 6);
    g.fillRect(34, 15, 2, 6);
    g.fillStyle = "#dc2626";
    g.fillRect(25, 17, 5, 6);
    propSprites.fishingHole = { canvas: c, shadowRx: 20, shadowRy: 6 };
  }
}

// Bake cozy winter twilight overlay + warm golden & neon glows ONCE at startup!
function bakeTwilightLightmap() {
  const lg = worldLightCanvas.getContext("2d");
  lg.clearRect(0, 0, WORLD.width, WORLD.height);

  lg.fillStyle = "rgba(15, 25, 54, 0.23)";
  lg.fillRect(0, 0, WORLD.width, WORLD.height);

  function punchLight(cx, cy, innerR, outerR, rgbaCenter, rgbaMid) {
    lg.save();
    lg.globalCompositeOperation = "destination-out";
    const cut = lg.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
    cut.addColorStop(0, "rgba(0, 0, 0, 1)");
    cut.addColorStop(0.65, "rgba(0, 0, 0, 0.6)");
    cut.addColorStop(1, "rgba(0, 0, 0, 0)");
    lg.fillStyle = cut;
    lg.beginPath();
    lg.arc(cx, cy, outerR, 0, Math.PI * 2);
    lg.fill();

    lg.globalCompositeOperation = "source-over";
    const warm = lg.createRadialGradient(cx, cy, 4, cx, cy, outerR * 0.85);
    warm.addColorStop(0, rgbaCenter);
    warm.addColorStop(0.55, rgbaMid);
    warm.addColorStop(1, "rgba(0, 0, 0, 0)");
    lg.fillStyle = warm;
    lg.beginPath();
    lg.arc(cx, cy, outerR * 0.85, 0, Math.PI * 2);
    lg.fill();
    lg.restore();
  }

  function punchWarm(cx, cy, innerR, outerR, goldAlpha = 0.22) {
    punchLight(
      cx,
      cy,
      innerR,
      outerR,
      `rgba(253, 224, 71, ${goldAlpha})`,
      `rgba(251, 146, 60, ${goldAlpha * 0.45})`
    );
  }

  // Warm cutaway rooms (Santa, Post Office, Espresso Lounge, Gingerbread Bakery)
  punchWarm(13.5 * TILE, 9.5 * TILE, 70, 280, 0.12);
  punchWarm(82.5 * TILE, 9.5 * TILE, 70, 280, 0.12);
  punchWarm(28.0 * TILE, 28.5 * TILE, 65, 255, 0.14);
  punchWarm(68.0 * TILE, 45.0 * TILE, 65, 255, 0.14);

  // Brick Cookie Oven extra hearth glow
  punchWarm(72.2 * TILE, 43.2 * TILE, 14, 130, 0.30);

  // DJ Penguin's Disco Lounge vibrant magenta-cyan party glow!
  punchLight(
    28.0 * TILE,
    45.5 * TILE,
    65,
    270,
    "rgba(232, 121, 249, 0.18)",
    "rgba(34, 211, 238, 0.10)"
  );

  // Sledding Hill bright crisp floodlights
  punchLight(
    48.5 * TILE,
    10.5 * TILE,
    50,
    260,
    "rgba(224, 242, 254, 0.15)",
    "rgba(186, 230, 253, 0.06)"
  );

  // Street Lamps
  LAMP_COORDS.forEach(([tx, ty]) => {
    punchWarm(tx * TILE + 16, ty * TILE, 10, 128, 0.24);
  });

  // Giant Wishing Tree & Cozy Bonfire
  punchWarm(48 * TILE + 16, 31.5 * TILE, 28, 215, 0.26);
  punchWarm(48 * TILE + 16, 42 * TILE + 16, 20, 195, 0.33);
}

function buildGatherWorld() {
  floorGrid.fill(T_SNOW);
  solidGrid.fill(0);

  // Solid outer boundary
  for (let x = 0; x < COLS; x++) {
    solidGrid[0 * COLS + x] = 1;
    solidGrid[(ROWS - 1) * COLS + x] = 1;
  }
  for (let y = 0; y < ROWS; y++) {
    solidGrid[y * COLS + 0] = 1;
    solidGrid[y * COLS + (COLS - 1)] = 1;
  }

  // 1. Cobblestone Plazas & Grand Boulevards
  fillRectTiles(39, 27, 19, 19, T_COBBLESTONE, 0); // Central Wishing Square
  fillRectTiles(12, 35, 70, 4, T_COBBLESTONE, 0);  // West-East Grand Boulevard
  fillRectTiles(46, 18, 5, 39, T_COBBLESTONE, 0);  // North-South Central Avenue
  fillRectTiles(41, 18, 15, 2, T_COBBLESTONE, 0);  // Sledding Hill Viewing Plaza

  // Sledding Hill Walk-Up Stairs & Launch Deck (North)
  fillRectTiles(41, 4, 4, 15, T_COBBLESTONE, 0);
  fillRectTiles(44, 3, 9, 3, T_COBBLESTONE, 0);
  fillRectTiles(46, 6, 5, 12, T_SLED_CHUTE, 0);

  // North-West Avenue to Santa's Workshop & Scanner Gate
  fillRectTiles(12, 14, 3, 22, T_COBBLESTONE, 0);

  // North-East Avenue to Post Office & Frozen Lake Shoreline
  fillRectTiles(81, 14, 3, 10, T_COBBLESTONE, 0);
  fillRectTiles(79, 22, 5, 2, T_COBBLESTONE, 0);
  fillRectTiles(79, 22, 3, 27, T_COBBLESTONE, 0);
  fillRectTiles(79, 47, 10, 2, T_COBBLESTONE, 0);

  // Room Doorway Connectors
  fillRectTiles(27, 33, 3, 8, T_COBBLESTONE, 0);
  fillRectTiles(35, 27, 5, 3, T_COBBLESTONE, 0);
  fillRectTiles(35, 44, 5, 3, T_COBBLESTONE, 0);
  fillRectTiles(66, 38, 3, 3, T_COBBLESTONE, 0);
  fillRectTiles(57, 44, 4, 3, T_COBBLESTONE, 0);

  // Inside North-East Festive Gift Park Courtyard
  fillRectTiles(62, 26, 11, 7, T_COBBLESTONE, 0);
  fillRectTiles(58, 28, 5, 3, T_COBBLESTONE, 0);
  fillRectTiles(66, 32, 3, 4, T_COBBLESTONE, 0);

  // 2. Expanded Slippery Frozen Lake (East District: 12×23 tiles!) + Fishing Pier
  fillRectTiles(81, 24, 12, 23, T_ICE, 0);
  fillRectTiles(86, 45, 2, 2, T_WOOD_FLOOR, 0); // Wooden Ice-Fishing Pier

  // 2B. South-East Ice Skating & Snowball Arena (30×22 tiles of open ice!)
  fillRectTiles(79, 49, 3, 7, T_COBBLESTONE, 0);   // Connecting walkway from SE Avenue
  fillRectTiles(82, 54, 14, 2, T_WOOD_FLOOR, 0);   // Wooden spectator & skate-lace deck
  fillRectTiles(82, 56, 30, 22, T_ICE, 0);         // Main open Ice Skating & Snowball Arena
  for (let fx = 82; fx <= 112; fx += 3) {
    animatedLights.push({
      x: fx * TILE + 16,
      y: 55.6 * TILE,
      col: ["#ef4444", "#fbbf24", "#38bdf8", "#4ade80"][fx % 4]
    });
    animatedLights.push({
      x: fx * TILE + 16,
      y: 78.2 * TILE,
      col: ["#38bdf8", "#4ade80", "#ef4444", "#fbbf24"][fx % 4]
    });
  }

  // 3. Perimeter Toy Train Loop (tx = 16..78, ty = 20..52)
  const layTrackTile = (tx, ty) => {
    const prev = floorGrid[ty * COLS + tx];
    setTile(tx, ty, prev === T_COBBLESTONE ? T_TRACK_CROSS : T_TRACK, 0);
  };
  for (let x = 16; x <= 78; x++) {
    layTrackTile(x, 20);
    layTrackTile(x, 52);
  }
  for (let y = 20; y <= 52; y++) {
    layTrackTile(16, y);
    layTrackTile(78, y);
  }
  // Wooden Station Platforms
  fillRectTiles(35, 18, 5, 2, T_WOOD_FLOOR, 0);
  fillRectTiles(46, 53, 5, 2, T_WOOD_FLOOR, 0);

  // 4. Five Open-Roof Gather.town Cutaway Buildings
  // NW: Santa's Workshop
  buildCutawayRoom(5, 4, 17, 11, T_WOOD_FLOOR, [[13, 14]]);
  fillRectTiles(7, 7, 13, 6, T_RUG_RED, 0);

  // NE: Christmas Post Office
  buildCutawayRoom(74, 4, 17, 11, T_WOOD_FLOOR, [[82, 14]]);
  fillRectTiles(76, 7, 13, 6, T_RUG_BLUE, 0);

  // Inside-West North: Hot Cocoa & Espresso Lounge
  buildCutawayRoom(20, 23, 16, 11, T_WOOD_FLOOR, [[28, 33], [35, 28]]);
  fillRectTiles(22, 26, 12, 6, T_RUG_PURPLE, 0);

  // Inside-West South: DJ Penguin's Disco Lounge
  buildCutawayRoom(20, 40, 16, 11, T_WOOD_FLOOR, [[28, 40], [35, 45]]);
  fillRectTiles(22, 44, 12, 5, T_DISCO, 0);

  // Inside-East South: Gingerbread Bakery & Gift Studio
  buildCutawayRoom(60, 40, 16, 11, T_WOOD_FLOOR, [[67, 40], [60, 45]]);
  fillRectTiles(62, 43, 12, 6, T_RUG_CREAM, 0);

  // 5. Render Static World Base Canvas
  const g = worldBaseCanvas.getContext("2d");
  g.imageSmoothingEnabled = false;

  for (let ty = 0; ty < ROWS; ty++) {
    for (let tx = 0; tx < COLS; tx++) {
      const t = floorGrid[ty * COLS + tx];
      const px = tx * TILE;
      const py = ty * TILE;
      const checker = (tx + ty) % 2 === 0;

      if (t === T_SNOW) {
        g.fillStyle = checker ? "#e4f0f7" : "#ddebf4";
        g.fillRect(px, py, TILE, TILE);
        if ((tx * 13 + ty * 7) % 13 === 0) {
          g.fillStyle = "#f8fafc";
          g.fillRect(px + 8, py + 12, 6, 2);
        }
      } else if (t === T_WOOD_FLOOR) {
        g.fillStyle = "#f3dec6";
        g.fillRect(px, py, TILE, TILE);
        g.fillStyle = "#e5cbb0";
        for (let pyOff = 0; pyOff < TILE; pyOff += 8) {
          g.fillRect(px, py + pyOff, TILE, 1);
        }
        g.fillRect(px + ((ty % 2) * 16), py, 1, TILE);
      } else if (t === T_COBBLESTONE) {
        g.fillStyle = checker ? "#9ca9bc" : "#97a5b8";
        g.fillRect(px, py, TILE, TILE);
        g.fillStyle = "#a6b3c6";
        g.fillRect(px + 2, py + 2, 13, 13);
        g.fillRect(px + 17, py + 17, 13, 13);
        g.fillStyle = "#8c9ab0";
        g.fillRect(px, py + TILE - 1, TILE, 1);
        g.fillRect(px + TILE - 1, py, 1, TILE);
      } else if (t === T_SLED_CHUTE) {
        // Glossy groomed downhill toboggan track with subtle speed chevrons!
        g.fillStyle = (tx % 2 === 0) ? "#d8f0ff" : "#cdeafe";
        g.fillRect(px, py, TILE, TILE);
        g.fillStyle = "rgba(255, 255, 255, 0.72)";
        g.fillRect(px + 6, py + 4, 4, 24);
        if (tx === 48 && ty % 2 === 0) {
          g.fillStyle = "rgba(56, 189, 248, 0.45)";
          g.fillRect(px + 8, py + 10, 16, 4);
          g.fillRect(px + 12, py + 14, 8, 4);
        }
      } else if (t === T_TRACK || t === T_TRACK_CROSS) {
        // Base snow or wooden plank level crossing
        if (t === T_TRACK_CROSS) {
          g.fillStyle = "#b88c62";
          g.fillRect(px, py, TILE, TILE);
          g.fillStyle = "#9c7048";
          g.fillRect(px, py + 15, TILE, 2);
        } else {
          g.fillStyle = checker ? "#dce9f2" : "#d5e4ee";
          g.fillRect(px, py, TILE, TILE);
        }
        const horiz = (ty === 20 || ty === 52) && tx > 16 && tx < 78;
        const vert = (tx === 16 || tx === 78) && ty > 20 && ty < 52;
        g.fillStyle = "#6b4226";
        if (horiz) {
          for (let sx = 3; sx < TILE; sx += 8) g.fillRect(px + sx, py + 4, 4, 24);
          g.fillStyle = "#475569";
          g.fillRect(px, py + 8, TILE, 3);
          g.fillRect(px, py + 21, TILE, 3);
          g.fillStyle = "#cbd5e1";
          g.fillRect(px, py + 8, TILE, 1);
          g.fillRect(px, py + 21, TILE, 1);
        } else if (vert) {
          for (let sy = 3; sy < TILE; sy += 8) g.fillRect(px + 4, py + sy, 24, 4);
          g.fillStyle = "#475569";
          g.fillRect(px + 8, py, 3, TILE);
          g.fillRect(px + 21, py, 3, TILE);
          g.fillStyle = "#cbd5e1";
          g.fillRect(px + 8, py, 1, TILE);
          g.fillRect(px + 21, py, 1, TILE);
        } else {
          // Corner rail tie junction
          g.fillRect(px + 5, py + 5, 22, 22);
          g.fillStyle = "#475569";
          g.fillRect(px + 8, py + 8, 16, 16);
        }
      } else if (t === T_DISCO) {
        // Dark club grid base (animated neon colors drawn in renderWorld!)
        g.fillStyle = "#181826";
        g.fillRect(px, py, TILE, TILE);
        g.fillStyle = "#2b2d42";
        g.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      } else if (t === T_RUG_BLUE) {
        g.fillStyle = checker ? "#8b9bb4" : "#93a3bc";
        g.fillRect(px, py, TILE, TILE);
        g.fillStyle = "#a3b2ca";
        g.fillRect(px + 6, py + 6, 20, 20);
      } else if (t === T_RUG_PURPLE) {
        g.fillStyle = (tx % 2 === 0) ? "#818cf8" : "#7984f2";
        g.fillRect(px, py, TILE, TILE);
        g.fillStyle = "rgba(255,255,255,0.10)";
        g.fillRect(px + 4, py, 4, TILE);
      } else if (t === T_RUG_CREAM) {
        g.fillStyle = "#eef2f6";
        g.fillRect(px, py, TILE, TILE);
        g.strokeStyle = "#dfe6ef";
        g.lineWidth = 1;
        g.strokeRect(px + 4, py + 4, TILE - 8, TILE - 8);
      } else if (t === T_RUG_RED) {
        g.fillStyle = checker ? "#b91c1c" : "#c22424";
        g.fillRect(px, py, TILE, TILE);
        g.fillStyle = "rgba(251, 191, 36, 0.20)";
        g.fillRect(px + 12, py + 12, 8, 8);
      } else if (t === T_ICE) {
        g.fillStyle = checker ? "#93dbff" : "#86d3fb";
        g.fillRect(px, py, TILE, TILE);
        if ((tx + ty * 2) % 3 === 0) {
          g.fillStyle = "rgba(255, 255, 255, 0.55)";
          g.fillRect(px + 5, py + 9, 14, 2);
          g.fillRect(px + 12, py + 14, 10, 2);
        }
        g.fillStyle = "#f1f5f9";
        if (floorGrid[(ty - 1) * COLS + tx] !== T_ICE) g.fillRect(px, py, TILE, 5);
        if (floorGrid[(ty + 1) * COLS + tx] !== T_ICE) g.fillRect(px, py + TILE - 5, TILE, 5);
        if (floorGrid[ty * COLS + (tx - 1)] !== T_ICE) g.fillRect(px, py, 5, TILE);
        if (floorGrid[ty * COLS + (tx + 1)] !== T_ICE) g.fillRect(px + TILE - 5, py, 5, TILE);
      } else if (t === T_WALL_TOP) {
        g.fillStyle = "#475569";
        g.fillRect(px, py, TILE, TILE);
        g.fillStyle = "#334155";
        g.fillRect(px, py, TILE, 4);
        g.fillStyle = "#d97706";
        g.fillRect(px, py + TILE - 4, TILE, 4);
      } else if (t === T_WALL_BODY) {
        g.fillStyle = "#64748b";
        g.fillRect(px, py, TILE, TILE);
        g.fillStyle = "#cbd5e1";
        g.fillRect(px, py + TILE - 5, TILE, 5);
        if (tx % 4 === 1) {
          g.fillStyle = "#f8fafc";
          g.fillRect(px + 4, py + 4, 24, 18);
          g.fillStyle = "#38bdf8";
          g.fillRect(px + 6, py + 6, 20, 14);
          g.fillStyle = "#fbbf24";
          g.fillRect(px + 9, py + 8, 5, 5);
        }
      }
    }
  }

  function addProp(propDef, tx, ty, blockTiles = []) {
    const px = tx * TILE + 16;
    const py = ty * TILE + 16;
    ySortedProps.push({
      x: px,
      y: py,
      sprite: propDef.canvas,
      shadowRx: propDef.shadowRx,
      shadowRy: propDef.shadowRy
    });
    blockTiles.forEach(([bx, by]) => setTile(bx, by, floorGrid[by * COLS + bx], 1));
  }

  // Room 1 (NW): Santa's Workshop + Naughty/Nice Scanner Pillars outside
  addProp(propSprites.desk,  9.5,  9.5,  [[9, 9], [10, 9]]);
  addProp(propSprites.desk,  16.5, 9.5,  [[16, 9], [17, 9]]);
  addProp(propSprites.shelf, 7.0,  6.2,  [[7, 6]]);
  addProp(propSprites.shelf, 19.0, 6.2,  [[19, 6]]);
  addProp(propSprites.plant, 6.2,  12.5, [[6, 12]]);
  addProp(propSprites.plant, 20.0, 12.5, [[20, 12]]);

  addProp(propSprites.scannerPillar, 11, 17, [[11, 17]]);
  addProp(propSprites.scannerPillar, 15, 17, [[15, 17]]);

  // Sledding Hill Candy-Cane Chute Rails & Bottom Crash Snowbank
  for (let ry = 6; ry <= 16; ry += 2) {
    addProp(propSprites.candyPost, 45, ry, [[45, ry]]);
    addProp(propSprites.candyPost, 51, ry, [[51, ry]]);
  }
  for (let ry = 7; ry <= 15; ry += 2) {
    setTile(45, ry, floorGrid[ry * COLS + 45], 1);
    setTile(51, ry, floorGrid[ry * COLS + 51], 1);
  }
  addProp(propSprites.snowbank, 48, 17.3, []);

  // Room 2 (NE): Christmas Post Office
  addProp(propSprites.desk,  78.5, 9.5,  [[78, 9], [79, 9]]);
  addProp(propSprites.desk,  85.5, 9.5,  [[85, 9], [86, 9]]);
  addProp(propSprites.shelf, 76.0, 6.2,  [[76, 6]]);
  addProp(propSprites.shelf, 88.0, 6.2,  [[88, 6]]);
  addProp(propSprites.plant, 75.2, 12.5, [[75, 12]]);
  addProp(propSprites.plant, 89.0, 12.5, [[89, 12]]);

  // Room 3 (Inside-West North): Hot Cocoa & Espresso Lounge
  addProp(propSprites.espressoBar, 25.0, 26.3, [[24, 26], [25, 26], [26, 26]]);
  addProp(propSprites.sofaSet,     31.0, 27.5, [[30, 27], [31, 27]]);
  addProp(propSprites.sofaSet,     24.0, 30.8, [[23, 30], [24, 30]]);
  addProp(propSprites.shelf,       33.2, 25.2, [[33, 25]]);
  addProp(propSprites.plant,       21.2, 31.5, [[21, 31]]);

  // Room 4 (Inside-West South): DJ Penguin's Disco Lounge (Booth on West Stage, keeping North Door open!)
  addProp(propSprites.djBooth, 23.5, 43.2, [[22, 43], [23, 43], [24, 43]]);
  addProp(propSprites.plant,   21.2, 48.5, [[21, 48]]);
  addProp(propSprites.plant,   34.0, 48.5, [[34, 48]]);

  // Room 5 (Inside-East South): Gingerbread Bakery & Gift Studio
  addProp(propSprites.cookieOven, 71.8, 42.8, [[71, 42], [72, 42], [72, 43]]);
  addProp(propSprites.desk,       64.0, 44.0, [[63, 44], [64, 44]]);
  addProp(propSprites.sofaSet,    68.0, 48.2, [[67, 48], [68, 48]]);
  addProp(propSprites.shelf,      62.0, 42.2, [[62, 42]]);
  addProp(propSprites.plant,      74.0, 48.5, [[74, 48]]);

  // Train Station Signs & Ice-Fishing Hole
  addProp(propSprites.stationSign, 35.2, 18.2, [[35, 18]]);
  addProp(propSprites.stationSign, 50.8, 54.0, [[51, 54]]);
  addProp(propSprites.fishingHole, 86.0, 43.0, []);

  // Center Giant Wishing Tree + Twinkling Bulbs
  addProp(propSprites.wishingTree, 48, 32, [[47, 32], [48, 32], [49, 32], [48, 31]]);
  for (let i = 0; i < 12; i++) {
    animatedLights.push({
      x: 48 * TILE + 16 + Math.sin(i * 1.9) * (36 - i * 2.4),
      y: 32 * TILE - 18 - i * 10,
      col: ["#ef4444", "#fbbf24", "#38bdf8", "#4ade80"][i % 4]
    });
  }

  // Cozy Bonfire tile
  setTile(48, 42, T_COBBLESTONE, 1);

  // Street Lamps
  LAMP_COORDS.forEach(([lx, ly]) => addProp(propSprites.lamp, lx, ly, [[lx, ly]]));

  // Snowy Pine & Birch Forest Framing Every District (zero overlap with track!)
  const treeCoords = [
    // West & NW Woods
    [2, 3], [3, 9], [2, 15], [3, 21], [2, 27], [3, 33], [2, 40], [3, 47], [2, 54], [3, 61], [5, 66],
    [8, 17], [7, 25], [8, 31], [7, 42], [9, 49], [10, 57], [14, 62],
    // North Slope Woods (flanking Sledding Hill)
    [25, 4], [28, 7], [32, 5], [36, 8], [26, 13], [33, 14],
    [56, 5], [60, 8], [65, 4], [69, 9], [58, 13], [66, 15],
    // Inside-NE Festive Courtyard Trees
    [61, 24], [73, 24], [73, 33], [61, 33],
    // East Woods (around Post Office & Frozen Lake)
    [93, 4], [92, 10], [93, 17], [94, 25], [94, 34], [94, 43], [92, 52], [90, 60], [85, 65],
    [84, 53], [88, 56], [81, 59],
    // South Perimeter Woods (below Bottom Track y=52)
    [20, 57], [26, 61], [32, 58], [38, 63], [43, 59],
    [55, 59], [61, 63], [68, 58], [74, 62], [78, 66]
  ];
  treeCoords.forEach(([tx, ty], i) => {
    const spr = i % 3 === 1 ? propSprites.birchTree : propSprites.pineTree;
    addProp(spr, tx, ty, [[tx, ty]]);
  });

  bakeTwilightLightmap();
}

// ============================================================================
// 5. AUTONOMOUS NPC VILLAGERS (INCLUDING GUARD TINSEL, DJ PINGU & BELLA!)
// ============================================================================
const NPCS = [
  {
    id: "npc_barnaby",
    name: "Barnaby 🎄",
    avatar: "boy_leo",
    x: 45 * TILE + 16,
    y: 33 * TILE + 16,
    waypoints: [[45, 33], [51, 33], [51, 35], [45, 35]],
    wpIndex: 0,
    pauseTimer: 1.5,
    speed: 74,
    dir: 0,
    frame: 0,
    animTimer: 0,
    isMoving: false,
    frozenUntil: 0,
    retaliateAt: 0,
    bubbleText: "",
    bubbleUntil: 0,
    lastGreetAt: 0,
    greetings: [
      "Pin a wish on the Wishing Tree! 🌟",
      "Hop on the Toy Train as it rolls past! 🚂",
      "Have you bowled snowmen on the North Hill yet?! 🛷"
    ]
  },
  {
    id: "npc_tinsel",
    name: "Officer Sam 🚨",
    avatar: "boy_guard",
    x: 9.5 * TILE,
    y: 17.5 * TILE,
    waypoints: [[9, 17], [9, 19], [10, 18]],
    wpIndex: 0,
    pauseTimer: 1.4,
    speed: 75,
    dir: 3,
    frame: 0,
    animTimer: 0,
    isMoving: false,
    frozenUntil: 0,
    retaliateAt: 0,
    bubbleText: "",
    bubbleUntil: 0,
    lastGreetAt: 0,
    greetings: [
      "Walk under the Scanner Arch—if you dare! 🚨",
      "Zero snowball crimes on my watch... right?! 🤨",
      "Santa's AR Workshop is right inside! ✨"
    ]
  },
  {
    id: "npc_nick",
    name: "Brad ✨",
    avatar: "boy_alex",
    x: 11 * TILE + 16,
    y: 11 * TILE + 16,
    waypoints: [[11, 11], [16, 11], [14, 12]],
    wpIndex: 0,
    pauseTimer: 2.0,
    speed: 68,
    dir: 0,
    frame: 0,
    animTimer: 0,
    isMoving: false,
    frozenUntil: 0,
    retaliateAt: 0,
    bubbleText: "",
    bubbleUntil: 0,
    lastGreetAt: 0,
    greetings: [
      "Press E at Santa's desk for 3D AR Magic! ✨",
      "Checking the holiday light setup! 🎄",
      "Happy Holidays! 🌟"
    ]
  },
  {
    id: "npc_clara",
    name: "Alison 💌",
    avatar: "girl_maya",
    x: 80 * TILE + 16,
    y: 11 * TILE + 16,
    waypoints: [[80, 11], [85, 11], [82, 12]],
    wpIndex: 0,
    pauseTimer: 1.8,
    speed: 70,
    dir: 0,
    frame: 0,
    animTimer: 0,
    isMoving: false,
    frozenUntil: 0,
    retaliateAt: 0,
    bubbleText: "",
    bubbleUntil: 0,
    lastGreetAt: 0,
    greetings: [
      "Send a Christmas card from the Post Desk! 💌",
      "Try ice-fishing down at the Frozen Lake! 🎣",
      "A cookie just bolted out of the Bakery oven!! 🏃‍♂️💨"
    ]
  },
  {
    id: "npc_frosty",
    name: "Jinen ☕",
    avatar: "boy_sam",
    x: 29 * TILE + 16,
    y: 29 * TILE + 16,
    waypoints: [[28, 29], [32, 29], [30, 31]],
    wpIndex: 0,
    pauseTimer: 2.2,
    speed: 60,
    dir: 0,
    frame: 0,
    animTimer: 0,
    isMoving: false,
    frozenUntil: 0,
    retaliateAt: 0,
    bubbleText: "",
    bubbleUntil: 0,
    lastGreetAt: 0,
    greetings: [
      "Whatever you do... DON'T drink 3 espressos in a row! ☕⚡",
      "One cup warms the soul, three cups bends time! 😂",
      "Grab a seat in the Espresso Lounge!"
    ]
  },
  {
    id: "npc_pingu",
    name: "🎧 DJ Leo 🪩",
    avatar: "boy_dj",
    x: 23.5 * TILE + 16,
    y: 42.3 * TILE,
    waypoints: [[23, 42], [24, 42]],
    wpIndex: 0,
    pauseTimer: 0.5,
    speed: 48,
    dir: 0,
    frame: 1,
    animTimer: 0,
    isMoving: true,
    alwaysDance: true,
    frozenUntil: 0,
    retaliateAt: 0,
    bubbleText: "",
    bubbleUntil: 0,
    lastGreetAt: 0,
    greetings: [
      "Step on the neon tiles to AUTO-DANCE!! 🕺🪩",
      "Press E on my booth to drop the Arctic Bass! 🎧🎵",
      "Let's party!! 🎶"
    ]
  },
  {
    id: "npc_bella",
    name: "Morgan 🎶",
    avatar: "girl_chloe",
    x: 26 * TILE + 16,
    y: 46 * TILE + 16,
    waypoints: [[24, 45], [31, 45], [31, 47], [24, 47]],
    wpIndex: 0,
    pauseTimer: 0.6,
    speed: 84,
    dir: 0,
    frame: 1,
    animTimer: 0,
    isMoving: true,
    frozenUntil: 0,
    retaliateAt: 0,
    bubbleText: "",
    bubbleUntil: 0,
    lastGreetAt: 0,
    greetings: [
      "Best disco floor in the village!! 🪩💃",
      "Look at those moves!! 🎶✨",
      "DJ Leo never misses a beat! 🎧"
    ]
  },
  {
    id: "npc_glidey",
    name: "Luna ⛸️",
    avatar: "girl_luna",
    x: 85 * TILE + 16,
    y: 31 * TILE + 16,
    waypoints: [[83, 28], [90, 28], [90, 37], [83, 37]],
    wpIndex: 0,
    pauseTimer: 0.25,
    speed: 105,
    dir: 3,
    frame: 0,
    animTimer: 0,
    isMoving: true,
    frozenUntil: 0,
    retaliateAt: 0,
    bubbleText: "",
    bubbleUntil: 0,
    lastGreetAt: 0,
    greetings: [
      "Wheee! Huge ice lake—try spinning & fishing! ⛸️🎣",
      "Careful—don't bump into me on the ice! 😆",
      "Rumor says there's a Golden Narwhal in the fishing hole! 🦄"
    ]
  }
];

// ============================================================================
// 6. DOM REFERENCES
// ============================================================================
const canvas = document.getElementById("village-canvas");
const ctx = canvas.getContext("2d", { alpha: false });
const onlineStatusEl = document.getElementById("online-status");
const minimapPanel = document.getElementById("minimap-panel");
const minimapCanvas = document.getElementById("minimap-canvas");
const minimapCtx = minimapCanvas.getContext("2d");
const playerCoordsEl = document.getElementById("player-coords");

const statsPill = document.getElementById("stats-pill");
const crownScoreWrap = document.getElementById("crown-score-wrap");
const crownCountEl = document.getElementById("crown-count");
const hitsCountEl = document.getElementById("snowball-hits-count");
const effectBanner = document.getElementById("effect-banner");
const effectIconEl = document.getElementById("effect-icon");
const effectNameEl = document.getElementById("effect-name");
const effectTimeEl = document.getElementById("effect-time");
const effectBarFill = document.getElementById("effect-bar-fill");

const hudAvatarCanvas = document.getElementById("hud-avatar-canvas");
const hudPlayerName = document.getElementById("hud-player-name");
const playerBadgeBtn = document.getElementById("player-badge-btn");
const btnToggleBgm = document.getElementById("btn-toggle-bgm");
const bgmAudio = document.getElementById("bgm-audio");
const discoAudio = document.getElementById("disco-audio");
const btnToggleMinimap = document.getElementById("btn-toggle-minimap");

const interactWrap = document.getElementById("interact-prompt-wrap");
const btnInteract = document.getElementById("btn-interact");
const interactIcon = document.getElementById("interact-icon");
const interactLabel = document.getElementById("interact-label");

const btnThrowSnowball = document.getElementById("btn-throw-snowball");
const btnToggleEmotes = document.getElementById("btn-toggle-emotes");
const emotePopover = document.getElementById("emote-popover");

const chatDrawer = document.getElementById("chat-drawer");
const chatMessagesEl = document.getElementById("chat-messages");
const btnToggleDrawer = document.getElementById("btn-toggle-drawer");
const btnCloseChat = document.getElementById("btn-close-chat");
const chatUnreadDot = document.getElementById("chat-unread-dot");
const chatForm = document.getElementById("chat-form");
const chatInput = document.getElementById("chat-input");

const entryModal = document.getElementById("entry-modal");
const entryForm = document.getElementById("entry-form");
const playerNameInput = document.getElementById("player-name-input");
const avatarGrid = document.getElementById("avatar-grid");

const wishingModal = document.getElementById("wishing-modal");
const wishForm = document.getElementById("wish-form");
const wishInput = document.getElementById("wish-input");
const wishesListEl = document.getElementById("wishes-list");
const santaModal = document.getElementById("santa-modal");
const postModal = document.getElementById("post-modal");

const joystickBase = document.getElementById("joystick-base");
const joystickStick = document.getElementById("joystick-stick");

// ============================================================================
// 7. SNOWBALLS, MYSTERY GIFTS, COOKIE SPAWNER & FUNNY INTERACTION HELPERS
// ============================================================================
const snowballs = [];
const splashParticles = [];
const mysteryGifts = [];
const skateTrails = [];
const fxParticles = [];
let nextGiftSpawnAt = 0;

const snowflakes = Array.from({ length: 80 }, () => ({
  x: Math.random() * 1600,
  y: Math.random() * 950,
  s: Math.random() < 0.5 ? 2 : 3,
  vy: 26 + Math.random() * 24,
  vx: (Math.random() - 0.5) * 14
}));

function spawnSparkles(wx, wy, symbols = ["✨", "🎄", "❄️"]) {
  for (let i = 0; i < 7; i++) {
    const a = (Math.PI * 2 * i) / 7;
    fxParticles.push({
      x: wx,
      y: wy - 18,
      vx: Math.cos(a) * 28,
      vy: -38 - Math.random() * 22,
      life: 1.0,
      text: symbols[i % symbols.length]
    });
  }
}

function spawnPixelBurst(wx, wy, colors = ["#ffffff", "#bae6fd", "#e0f2fe"], count = 12) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const spd = 45 + Math.random() * 120;
    splashParticles.push({
      x: wx,
      y: wy,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd - 28,
      size: Math.random() < 0.5 ? 4 : 6,
      color: colors[i % colors.length],
      life: 0.45 + Math.random() * 0.25
    });
  }
}

function bumpStatsPill() {
  if (!statsPill) return;
  statsPill.classList.remove("bump");
  void statsPill.offsetWidth;
  statsPill.classList.add("bump");
  setTimeout(() => statsPill.classList.remove("bump"), 220);
}

function bumpSnowballScore() {
  state.snowballHits++;
  if (hitsCountEl) hitsCountEl.textContent = String(state.snowballHits);
  bumpStatsPill();
}

function throwSnowballFromPlayer(targetWorldX = null, targetWorldY = null) {
  const now = performance.now();
  const p = state.localPlayer;
  if (!state.entered || isAnyModalOpen() || now < p.frozenUntil) return;

  const isRapid = state.activeEffect && state.activeEffect.type === "rapid" && now < state.activeEffect.until;
  const cooldown = isRapid ? 85 : 360;
  if (now - state.lastThrowAt < cooldown) return;
  state.lastThrowAt = now;

  let dx = 0;
  let dy = 0;
  if (targetWorldX !== null && targetWorldY !== null) {
    dx = targetWorldX - p.x;
    dy = targetWorldY - (p.y - 18);
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;
    p.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 2 : 3) : (dy < 0 ? 1 : 0);
  } else {
    if (p.dir === 0) dy = 1;
    else if (p.dir === 1) dy = -1;
    else if (p.dir === 2) dx = -1;
    else dx = 1;
  }

  const speed = 490;
  snowballs.push({
    x: p.x + dx * 16,
    y: p.y - 18 + dy * 12,
    vx: dx * speed,
    vy: dy * speed,
    fromPlayer: true,
    life: 1.2,
    trailTimer: 0
  });
}

function throwSnowballFromNPC(npc, customQuote = null) {
  const p = state.localPlayer;
  const dx = p.x - npc.x;
  const dy = (p.y - 14) - (npc.y - 16);
  const len = Math.hypot(dx, dy) || 1;
  if (len > 480) return;

  const ux = dx / len;
  const uy = dy / len;
  npc.dir = Math.abs(ux) > Math.abs(uy) ? (ux < 0 ? 2 : 3) : (uy < 0 ? 1 : 0);
  npc.bubbleText = customQuote || (Math.random() < 0.5 ? "😈 Snowball payback!! ❄️" : "🎯 Catch THIS! ❄️");
  npc.bubbleUntil = performance.now() + 3000;

  snowballs.push({
    x: npc.x + ux * 16,
    y: npc.y - 16 + uy * 12,
    vx: ux * 405,
    vy: uy * 405,
    fromPlayer: false,
    life: 1.25,
    trailTimer: 0
  });
}

// 1. Naughty-or-Nice Scanner Trigger
function triggerScannerEvaluation(now) {
  const hits = state.snowballHits;
  scannerState.flashUntil = now + 4200;
  scannerState.lastAutoScanAt = now;

  if (hits === 0) {
    scannerState.mode = "nice";
    sayLocalMessage("😇 SCANNER: 99.9% NICE! Certified Holiday Angel!", false);
    spawnSparkles(13.5 * TILE, 17 * TILE, ["😇", "💚", "✨"]);
    spawnPixelBurst(13.5 * TILE, 17 * TILE, ["#4ade80", "#bbf7d0", "#ffffff"], 16);
  } else if (hits <= 2) {
    scannerState.mode = "warn";
    sayLocalMessage(`🤨 SCANNER: Mostly Nice... Santa saw ${hits} snowball${hits > 1 ? "s" : ""}!`, false);
    spawnSparkles(13.5 * TILE, 17 * TILE, ["🤨", "⚠️", "❄️"]);
    spawnPixelBurst(13.5 * TILE, 17 * TILE, ["#fbbf24", "#fde68a", "#ffffff"], 14);
  } else {
    scannerState.mode = "naughty";
    sayLocalMessage(`🚨 WEE-WOO! NAUGHTY LIST!! (${hits} villagers pelted!)`, true);
    spawnSparkles(13.5 * TILE, 17 * TILE, ["🚨", "😈", "❄️"]);
    spawnPixelBurst(13.5 * TILE, 17 * TILE, ["#ef4444", "#fca5a5", "#38bdf8"], 22);

    // Alert Officer Tinsel to chase & pelt the Snowball Bandit!
    scannerState.guardAlertUntil = now + 6800;
    scannerState.guardNextThrowAt = now + 500;
    const guard = NPCS.find((n) => n.id === "npc_tinsel");
    if (guard) {
      guard.bubbleText = "🚨 HALT, SNOWBALL BANDIT!!";
      guard.bubbleUntil = now + 4000;
    }
  }
}

// 2. Runaway Sledding Hill & Snowman Bowling Launch
function startSledRun(now) {
  if (sledState.active) return;
  if (state.ridingTrain) state.ridingTrain = false;

  // Make sure pins are standing for a fresh run!
  if (sledState.pins.some((pin) => pin.knocked)) {
    initBowlingPins();
    sledState.pinsResetAt = 0;
  }

  const p = state.localPlayer;
  p.x = 48 * TILE + 16;
  p.y = 5.8 * TILE;
  p.vx = 0;
  p.vy = 0;
  p.dir = 0;
  sledState.active = true;
  sledState.vy = 220;
  sayLocalMessage("🛷💨 WHEEEEE!! Steer with A/D—AIM FOR THE PINS!!", false);
  spawnSparkles(p.x, p.y, ["🛷", "❄️", "💨"]);
}

// 3. Rideable Toy Train Boarding / Disembarking
function toggleTrainRide(now) {
  if (now - trainState.lastBoardToggleAt < 350) return;
  trainState.lastBoardToggleAt = now;

  const p = state.localPlayer;
  if (state.ridingTrain) {
    state.ridingTrain = false;
    // Place player cleanly onto nearest non-solid tile beside the carriage
    const car = getPointOnTrainTrack(trainState.dist - 58);
    const offsets = [[0, 38], [0, -38], [38, 0], [-38, 0], [0, 0]];
    for (const [ox, oy] of offsets) {
      if (!isBoxBlocked(car.x + ox, car.y + oy)) {
        p.x = car.x + ox;
        p.y = car.y + oy;
        break;
      }
    }
    p.vx = 0;
    p.vy = 0;
    sayLocalMessage("🚂 Hopped off the Village Toy Train!", false);
  } else {
    if (sledState.active) return;
    state.ridingTrain = true;
    p.vx = 0;
    p.vy = 0;
    sayLocalMessage("🚂💨 All aboard!! Press Space to throw snowballs or E to hop off!", false);
    spawnSparkles(p.x, p.y, ["🚂", "🎄", "✨"]);
  }
}

// 5. Runaway Gingerbread Cookie Spawner & Catch Reward
function spawnRunawayCookie(now, manualBake = false) {
  if (cookieState.active) {
    if (manualBake) {
      sayLocalMessage("🍪 A Runaway Cookie is ALREADY loose in the village—catch it!!", false);
    }
    return;
  }
  cookieState.active = true;
  cookieState.x = 69.5 * TILE;
  cookieState.y = 44.5 * TILE;
  cookieState.wpIndex = 0;
  cookieState.bubbleText = "🏃‍♂️💨 You can't catch me, I'm the Gingerbread Man!!";
  cookieState.bubbleUntil = now + 5000;
  cookieState.tauntTimer = 4.0;

  spawnPixelBurst(72 * TILE, 43 * TILE, ["#fbbf24", "#f97316", "#ffffff"], 22);
  spawnSparkles(72 * TILE, 43 * TILE, ["🍪", "💥", "💨"]);
  if (manualBake) {
    sayLocalMessage("🔥💥 BOOM! The Gingerbread Cookie just bolted out the door!!", false);
  }
}

function catchRunawayCookie(now, viaSnowball = false) {
  if (!cookieState.active) return;
  cookieState.active = false;
  cookieState.nextSpawnAt = now + 28000;

  state.hasCrown = true;
  state.cookiesCaught++;
  crownScoreWrap?.classList.remove("hidden");
  if (crownCountEl) crownCountEl.textContent = String(state.cookiesCaught);
  bumpStatsPill();

  spawnPixelBurst(cookieState.x, cookieState.y - 12, ["#fbbf24", "#ef4444", "#4ade80", "#38bdf8", "#f472b6"], 28);
  spawnSparkles(cookieState.x, cookieState.y, ["👑", "🍪", "🎉", "✨"]);
  sayLocalMessage(
    viaSnowball
      ? "🎯👑 SNIPED THE RUNAWAY COOKIE!! Earned the Golden Crown!!"
      : "👑🍪 CAUGHT THE RUNAWAY COOKIE!! All hail the Cookie Monarch!!",
    true
  );
}

// 6. Ridiculous Ice-Fishing Hole Cast
function castIceFishingLine(now) {
  const hx = 86.5 * TILE;
  const hy = 43.5 * TILE;
  spawnPixelBurst(hx, hy, ["#38bdf8", "#bae6fd", "#ffffff"], 18);

  // 14% chance of Legendary Golden Narwhal!
  const isRare = Math.random() < 0.14;
  const pool = ICE_FISHING_CATCHES.filter((c) => c.rare === isRare);
  const pick = pool[Math.floor(Math.random() * pool.length)] || ICE_FISHING_CATCHES[0];

  fxParticles.push({
    x: hx,
    y: hy - 14,
    vx: 0,
    vy: -42,
    life: 1.5,
    text: pick.icon
  });
  if (pick.rare) {
    spawnPixelBurst(hx, hy - 10, ["#fbbf24", "#fef08a", "#f472b6", "#38bdf8"], 26);
    spawnSparkles(hx, hy, ["🦄", "🌟", "👑"]);
  } else {
    spawnSparkles(hx, hy, [pick.icon, "💦", "❄️"]);
  }
  sayLocalMessage(pick.text, pick.rare);
}

// 7. "Too Much Espresso" Barista Counter
function drinkHolidayEspresso(now) {
  state.espressoTimestamps = state.espressoTimestamps.filter((t) => now - t < 26000);
  state.espressoTimestamps.push(now);
  const cups = state.espressoTimestamps.length;

  const bx = 25.5 * TILE;
  const by = 26.8 * TILE;

  if (cups === 1) {
    spawnSparkles(bx, by, ["☕", "🤎", "✨"]);
    sayLocalMessage("☕ Mmm! Cozy peppermint espresso! (Cup 1/3)", false);
  } else if (cups === 2) {
    spawnSparkles(bx, by, ["☕", "😳", "💨"]);
    sayLocalMessage("☕😳 Double shot?! My eyelids are vibrating... (Cup 2/3)", false);
  } else {
    state.espressoTimestamps = [];
    state.activeEffect = {
      type: "jitters",
      icon: "⚡",
      label: "CAFFEINE JITTERS (2.2×!!)",
      duration: 9000,
      until: now + 9000
    };
    spawnPixelBurst(state.localPlayer.x, state.localPlayer.y - 14, ["#fbbf24", "#fef08a", "#38bdf8"], 24);
    spawnSparkles(state.localPlayer.x, state.localPlayer.y, ["☕", "⚡", "👀"]);
    sayLocalMessage("☕⚡ I CAN SEE SOUND!! TOO MUCH ESPRESSO!!", true);
  }
}

// Mystery Gift Box Spawner (Across Expanded Snowy Square & Boulevards)
function spawnMysteryGiftBox() {
  if (mysteryGifts.length >= 4) return;
  for (let tries = 0; tries < 40; tries++) {
    const tx = 18 + Math.floor(Math.random() * 58);
    const ty = 22 + Math.floor(Math.random() * 28);
    if (solidGrid[ty * COLS + tx] === 1) continue;
    const t = floorGrid[ty * COLS + tx];
    if (t !== T_COBBLESTONE && t !== T_SNOW) continue;

    const wx = tx * TILE + 16;
    const wy = ty * TILE + 16;
    if (Math.hypot(wx - state.localPlayer.x, wy - state.localPlayer.y) < 96) continue;
    if (mysteryGifts.some((g) => Math.hypot(g.x - wx, g.y - wy) < 110)) continue;

    mysteryGifts.push({ x: wx, y: wy, phase: Math.random() * Math.PI * 2 });
    spawnPixelBurst(wx, wy - 10, ["#fbbf24", "#c084fc", "#ffffff"], 8);
    break;
  }
}

function triggerRandomGiftEffect(gx, gy, now) {
  spawnPixelBurst(gx, gy - 12, ["#ef4444", "#fbbf24", "#22c55e", "#38bdf8", "#f472b6"], 20);
  spawnSparkles(gx, gy, ["🎁", "✨", "🎉"]);

  const roll = Math.floor(Math.random() * 4);
  if (roll === 0) {
    state.activeEffect = {
      type: "cocoa",
      icon: "☕",
      label: "Hot Cocoa Speed (1.8×)",
      duration: 9000,
      until: now + 9000
    };
    sayLocalMessage("☕ Hot Cocoa Speed Boost!! Zoom!", false);
  } else if (roll === 1) {
    const isGiant = Math.random() < 0.55;
    state.activeEffect = {
      type: "size",
      subVariant: isGiant ? "giant" : "tiny",
      icon: isGiant ? "🦖" : "🐜",
      label: isGiant ? "Giant Mode (1.6×)" : "Tiny Elf Mode (0.6×)",
      duration: 9500,
      until: now + 9500
    };
    sayLocalMessage(isGiant ? "🦖 Woah, I'm HUGE!!" : "🐜 Help! Where did I go?!", false);
  } else if (roll === 2) {
    state.activeEffect = {
      type: "disguise",
      subVariant: "giftbox",
      icon: "🎁",
      label: "Walking Gift Disguise",
      duration: 9500,
      until: now + 9500
    };
    sayLocalMessage("🎁 Shhh... I'm just a walking present!", false);
  } else {
    state.activeEffect = {
      type: "rapid",
      icon: "❄️",
      label: "Snowball Rapid-Fire!",
      duration: 8000,
      until: now + 8000
    };
    sayLocalMessage("❄️ SNOWBALL RAPID-FIRE!! Hold Space!", false);
  }
}

// ============================================================================
// 8. INPUT HANDLING (WASD / ARROWS + SPACEBAR + CLICK THROW + JOYSTICK)
// ============================================================================
const keysDown = new Set();
const joystickInput = { x: 0, y: 0, active: false, pointerId: null };

function isTypingInField() {
  const el = document.activeElement;
  if (!el) return false;
  return el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable;
}

window.addEventListener("keydown", (e) => {
  if (isTypingInField()) return;
  const k = e.key.toLowerCase();
  if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) {
    keysDown.add(k);
    e.preventDefault();
  } else if (e.code === "Space") {
    keysDown.add("space");
    e.preventDefault();
    throwSnowballFromPlayer();
  } else if (k === "e" && state.entered && !isAnyModalOpen()) {
    triggerActiveHotspot();
  } else if (k === "escape") {
    closeAllModals();
  }
});

window.addEventListener("keyup", (e) => {
  keysDown.delete(e.key.toLowerCase());
  if (e.code === "Space") keysDown.delete("space");
});
window.addEventListener("blur", () => keysDown.clear());

btnThrowSnowball.addEventListener("click", (e) => {
  e.stopPropagation();
  throwSnowballFromPlayer();
});

canvas.addEventListener("pointerdown", (e) => {
  if (state.emotesOpen) {
    state.emotesOpen = false;
    emotePopover.classList.add("hidden");
  }
  if (!state.entered || isAnyModalOpen()) return;
  const worldX = e.clientX + (state.camera.x - window.innerWidth / 2);
  const worldY = e.clientY + (state.camera.y - window.innerHeight / 2);

  if (state.activeHotspot && Math.hypot(worldX - state.activeHotspot.x, worldY - state.activeHotspot.y) < 62) {
    triggerActiveHotspot();
    return;
  }
  throwSnowballFromPlayer(worldX, worldY);
});

const JOY_MAX_R = 36;
function updateJoystickFromPointer(clientX, clientY) {
  const rect = joystickBase.getBoundingClientRect();
  let dx = clientX - (rect.left + rect.width / 2);
  let dy = clientY - (rect.top + rect.height / 2);
  const dist = Math.hypot(dx, dy);
  if (dist > JOY_MAX_R) {
    dx = (dx / dist) * JOY_MAX_R;
    dy = (dy / dist) * JOY_MAX_R;
  }
  joystickStick.style.transform = `translate(${dx}px, ${dy}px)`;
  joystickInput.x = dx / JOY_MAX_R;
  joystickInput.y = dy / JOY_MAX_R;
}

joystickBase.addEventListener("pointerdown", (e) => {
  joystickInput.active = true;
  joystickInput.pointerId = e.pointerId;
  joystickBase.setPointerCapture(e.pointerId);
  updateJoystickFromPointer(e.clientX, e.clientY);
});

joystickBase.addEventListener("pointermove", (e) => {
  if (joystickInput.active && e.pointerId === joystickInput.pointerId) {
    updateJoystickFromPointer(e.clientX, e.clientY);
  }
});

function resetJoystick(e) {
  if (e && joystickInput.pointerId !== null && e.pointerId !== joystickInput.pointerId) return;
  joystickInput.active = false;
  joystickInput.pointerId = null;
  joystickInput.x = 0;
  joystickInput.y = 0;
  joystickStick.style.transform = "translate(0px, 0px)";
}
joystickBase.addEventListener("pointerup", resetJoystick);
joystickBase.addEventListener("pointercancel", resetJoystick);

// ============================================================================
// 9. COLLISION, TRAIN, SLED BOWLING, ICE, DISCO & COOKIE UPDATES
// ============================================================================
function isBoxBlocked(cx, cy, halfW = 10, halfH = 8) {
  const minTx = Math.floor((cx - halfW) / TILE);
  const maxTx = Math.floor((cx + halfW) / TILE);
  const minTy = Math.floor((cy - halfH) / TILE);
  const maxTy = Math.floor((cy + halfH) / TILE);

  for (let ty = minTy; ty <= maxTy; ty++) {
    for (let tx = minTx; tx <= maxTx; tx++) {
      if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return true;
      if (solidGrid[ty * COLS + tx] === 1) return true;
    }
  }
  return false;
}

function getPlayerScale(now) {
  const ef = state.activeEffect;
  if (ef && ef.type === "size" && now < ef.until) {
    return ef.subVariant === "giant" ? 1.6 : 0.6;
  }
  return 1.0;
}

function getPlayerAvatarId(now) {
  const ef = state.activeEffect;
  if (ef && ef.type === "disguise" && now < ef.until) {
    return ef.subVariant;
  }
  return state.localPlayer.avatar;
}

function triggerIceDizzySpin(p, now, bounceVx, bounceVy) {
  if (now - p.lastBumpAt < 900) return;
  p.lastBumpAt = now;
  p.vx = bounceVx;
  p.vy = bounceVy;
  p.spinUntil = now + 700;
  p.bubbleText = "Whoaaa! 😵‍💫";
  p.bubbleUntil = now + 2600;
  spawnSparkles(p.x, p.y - 10, ["😵‍💫", "💫", "❄️"]);
}

function updateDistrictSubtitle(p) {
  if (!onlineStatusEl) return;
  if (state.ridingTrain) {
    onlineStatusEl.textContent = "🚂 Village Toy Train • Scenic Loop";
    return;
  }
  if (sledState.active || (p.y < 19 * TILE && p.x > 40 * TILE && p.x < 56 * TILE)) {
    onlineStatusEl.textContent = "🛷 Sledding Hill • Snowman Bowling";
    return;
  }
  if (p.onIce) {
    onlineStatusEl.textContent =
      p.x >= 82 * TILE && p.y >= 54 * TILE
        ? "⛸️ SE Ice Skating & Snowball Arena"
        : "⛸️ Slippery Frozen Lake • Local Mode";
    return;
  }
  if (p.onDisco || (p.x > 20 * TILE && p.x < 36 * TILE && p.y > 40 * TILE && p.y < 51 * TILE)) {
    onlineStatusEl.textContent = "🎧 DJ Leo's Disco Lounge";
    return;
  }
  if (p.x < 22 * TILE && p.y < 19 * TILE) {
    onlineStatusEl.textContent = "🎅 Santa's Workshop • AR Portal";
    return;
  }
  if (p.x > 73 * TILE && p.y < 16 * TILE) {
    onlineStatusEl.textContent = "📮 Christmas Post Office";
    return;
  }
  if (p.x > 20 * TILE && p.x < 36 * TILE && p.y > 23 * TILE && p.y < 34 * TILE) {
    onlineStatusEl.textContent = "☕ Hot Cocoa & Espresso Bar";
    return;
  }
  if (p.x > 60 * TILE && p.x < 76 * TILE && p.y > 40 * TILE && p.y < 51 * TILE) {
    onlineStatusEl.textContent = "🍪 Gingerbread Bakery";
    return;
  }
  onlineStatusEl.textContent = "🎄 Wishing Square • Local Mode";
}

function updateTrainAndAttractions(dt, now) {
  // 1. Update Village Toy Train along the perimeter railway
  const spd = now < trainState.turboUntil ? 430 : trainState.baseSpeed;
  trainState.dist = (trainState.dist + spd * dt) % TRACK_PERIM;

  trainState.smokeTimer += dt;
  if (trainState.smokeTimer > (now < trainState.turboUntil ? 0.08 : 0.22)) {
    trainState.smokeTimer = 0;
    const loco = getPointOnTrainTrack(trainState.dist);
    splashParticles.push({
      x: loco.x + (Math.random() - 0.5) * 6,
      y: loco.y - 26,
      vx: -loco.vx * 18 + (Math.random() - 0.5) * 14,
      vy: -32 - Math.random() * 16,
      size: 6,
      color: "rgba(241, 245, 249, 0.85)",
      life: 0.65
    });
  }

  // 2. Update Knocked Bowling-Pin Snowmen physics & auto-reset
  for (const pin of sledState.pins) {
    if (pin.knocked) {
      pin.x += pin.vx * dt;
      pin.y += pin.vy * dt;
      pin.vx *= Math.exp(-3.2 * dt);
      pin.vy *= Math.exp(-3.2 * dt);
      pin.rot += pin.vRot * dt;
      pin.vRot *= Math.exp(-2.5 * dt);
    }
  }
  if (sledState.pinsResetAt > 0 && now >= sledState.pinsResetAt && !sledState.active) {
    sledState.pinsResetAt = 0;
    initBowlingPins();
    spawnSparkles(48.5 * TILE, 15 * TILE, ["⛄", "✨", "🎳"]);
  }

  // 3. Update Runaway Gingerbread Cookie
  if (state.entered && !cookieState.active && cookieState.nextSpawnAt > 0 && now >= cookieState.nextSpawnAt) {
    spawnRunawayCookie(now, false);
  }
  if (cookieState.active) {
    const [wtx, wty] = COOKIE_WAYPOINTS[cookieState.wpIndex];
    const tx = wtx * TILE;
    const ty = wty * TILE;
    const dx = tx - cookieState.x;
    const dy = ty - cookieState.y;
    const d = Math.hypot(dx, dy);

    if (d < 12) {
      cookieState.wpIndex = (cookieState.wpIndex + 1) % COOKIE_WAYPOINTS.length;
    } else {
      cookieState.x += (dx / d) * cookieState.speed * dt;
      cookieState.y += (dy / d) * cookieState.speed * dt;
      cookieState.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 2 : 3) : (dy < 0 ? 1 : 0);
    }

    cookieState.animTimer += dt;
    if (cookieState.animTimer > 0.08) {
      cookieState.animTimer = 0;
      cookieState.frame = cookieState.frame === 1 ? 2 : 1;
    }

    // Golden cookie crumb trail
    cookieState.crumbTimer += dt;
    if (cookieState.crumbTimer > 0.07) {
      cookieState.crumbTimer = 0;
      splashParticles.push({
        x: cookieState.x + (Math.random() - 0.5) * 8,
        y: cookieState.y - 2,
        vx: (Math.random() - 0.5) * 18,
        vy: -12,
        size: 4,
        color: Math.random() < 0.5 ? "#fbbf24" : "#d97706",
        life: 0.45
      });
    }

    cookieState.tauntTimer -= dt;
    if (cookieState.tauntTimer <= 0) {
      cookieState.tauntTimer = 4.8;
      const taunts = [
        "🏃‍♂️💨 You can't catch me!!",
        "🍪💨 Fresh out the oven, baby!!",
        "😜 Too slow!! Catch me for a Crown! 👑"
      ];
      cookieState.bubbleText = taunts[Math.floor(Math.random() * taunts.length)];
      cookieState.bubbleUntil = now + 3600;
    }

    if (state.entered && Math.hypot(state.localPlayer.x - cookieState.x, state.localPlayer.y - cookieState.y) < 32) {
      catchRunawayCookie(now, false);
    }
  }
}

export function updatePlayer(dt, now) {
  const p = state.localPlayer;
  if (!state.entered || isAnyModalOpen()) {
    p.isMoving = false;
    p.frame = 0;
    return;
  }

  // Active Power-Up / Espresso Jitters Timer Banner
  if (state.activeEffect) {
    const rem = state.activeEffect.until - now;
    if (rem <= 0) {
      state.activeEffect = null;
      effectBanner.classList.add("hidden");
    } else {
      effectBanner.classList.remove("hidden");
      effectIconEl.textContent = state.activeEffect.icon;
      effectNameEl.textContent = state.activeEffect.label;
      effectTimeEl.textContent = `${(rem / 1000).toFixed(1)}s`;
      effectBarFill.style.width = `${Math.max(0, (rem / state.activeEffect.duration) * 100)}%`;

      if (state.activeEffect.type === "rapid" && keysDown.has("space")) {
        throwSnowballFromPlayer();
      }
    }
  }

  // Mystery Gift Box Spawner Timer
  if (now >= nextGiftSpawnAt) {
    const count = mysteryGifts.length === 0 ? 2 : 1;
    for (let i = 0; i < count; i++) spawnMysteryGiftBox();
    nextGiftSpawnAt = now + 18000 + Math.random() * 8000;
  }

  let ix = 0;
  let iy = 0;
  if (keysDown.has("w") || keysDown.has("arrowup")) iy -= 1;
  if (keysDown.has("s") || keysDown.has("arrowdown")) iy += 1;
  if (keysDown.has("a") || keysDown.has("arrowleft")) ix -= 1;
  if (keysDown.has("d") || keysDown.has("arrowright")) ix += 1;
  if (joystickInput.active) {
    ix += joystickInput.x;
    iy += joystickInput.y;
  }

  // MODE A: RIDING THE VILLAGE TOY TRAIN!
  if (state.ridingTrain) {
    const car = getPointOnTrainTrack(trainState.dist - 58);
    p.x = car.x;
    p.y = car.y - 2;
    p.dir = car.dir;
    p.frame = 0;
    p.isMoving = false;
    p.onIce = false;
    p.onDisco = false;
  }
  // MODE B: ROCKETING DOWN SLEDDING BOWLING HILL!
  else if (sledState.active) {
    sledState.vy = Math.min(540, sledState.vy + 460 * dt);
    p.x = Math.max(46.3 * TILE, Math.min(50.7 * TILE, p.x + ix * 210 * dt));
    p.y += sledState.vy * dt;
    p.dir = 0;
    p.frame = 0;
    p.isMoving = true;

    // Snow spray behind toboggan runners!
    if (Math.random() < dt * 28) {
      splashParticles.push({
        x: p.x + (Math.random() - 0.5) * 18,
        y: p.y + 4,
        vx: (Math.random() - 0.5) * 65,
        vy: -40 - Math.random() * 35,
        size: 5,
        color: "#ffffff",
        life: 0.35
      });
    }

    // Check bowling-pin snowman impacts!
    for (const pin of sledState.pins) {
      if (!pin.knocked && Math.hypot(p.x - pin.x, p.y - pin.y) < 33) {
        pin.knocked = true;
        const side = (pin.x - p.x) + (Math.random() - 0.5) * 18;
        pin.vx = side * 9.5;
        pin.vy = 220 + Math.random() * 140;
        pin.vRot = (side >= 0 ? 1 : -1) * (9 + Math.random() * 6);
        spawnPixelBurst(pin.x, pin.y - 10, ["#ffffff", "#ef4444", "#bae6fd"], 12);
      }
    }

    // Crash into fluffy bottom snowbank!
    if (p.y >= 17.3 * TILE) {
      sledState.active = false;
      p.y = 18.2 * TILE;
      p.vx = 0;
      p.vy = 0;
      const knockedCount = sledState.pins.filter((pin) => pin.knocked).length;
      sledState.pinsResetAt = now + 4500;

      spawnPixelBurst(48.5 * TILE, 17.3 * TILE, ["#ffffff", "#e0f2fe", "#fbbf24"], 28);
      if (knockedCount === 6) {
        spawnSparkles(p.x, p.y, ["🎳", "🏆", "🎉", "❄️"]);
        sayLocalMessage("🎳💥 STRIKE!! 6/6 Snowmen sent to orbit!! 🏆", true);
      } else if (knockedCount >= 4) {
        spawnSparkles(p.x, p.y, ["🎳", "✨", "❄️"]);
        sayLocalMessage(`🎳 Nice crash! Knocked ${knockedCount}/6 Snowmen!`, false);
      } else {
        sayLocalMessage(`🛷 Knocked ${knockedCount}/6 Snowmen—steer with A/D for a Strike!`, false);
      }
    }
  }
  // MODE C: STANDARD WALKING / ICE SKATING / DISCO DANCING!
  else if (now < p.frozenUntil) {
    p.isMoving = false;
    p.vx = 0;
    p.vy = 0;
    p.frame = 0;
  } else {
    const curTx = Math.max(0, Math.min(COLS - 1, Math.floor(p.x / TILE)));
    const curTy = Math.max(0, Math.min(ROWS - 1, Math.floor(p.y / TILE)));
    const curTile = floorGrid[curTy * COLS + curTx];
    const onIce = curTile === T_ICE;
    const onDisco = curTile === T_DISCO;
    p.onIce = onIce;
    if (onDisco !== p.onDisco) {
      p.onDisco = onDisco;
      syncZoneAudio();
    }

    // Auto-dance musical notes when standing on DJ Penguin's Disco Floor!
    if (onDisco && Math.random() < dt * 3.8) {
      const notes = ["🎵", "🪩", "💃", "🎶", "✨"];
      fxParticles.push({
        x: p.x + (Math.random() - 0.5) * 20,
        y: p.y - 34,
        vx: (Math.random() - 0.5) * 18,
        vy: -32 - Math.random() * 14,
        life: 0.9,
        text: notes[Math.floor(Math.random() * notes.length)]
      });
    }

    // Automatic Naughty-or-Nice Scanner Beam Trigger when walking through arch (x=12..14, y=17)
    if (
      now - scannerState.lastAutoScanAt > 6500 &&
      p.x >= 12 * TILE &&
      p.x <= 15 * TILE &&
      p.y >= 16.7 * TILE &&
      p.y <= 18.2 * TILE
    ) {
      triggerScannerEvaluation(now);
    }

    const isCocoa = state.activeEffect && state.activeEffect.type === "cocoa" && now < state.activeEffect.until;
    const isJitters = state.activeEffect && state.activeEffect.type === "jitters" && now < state.activeEffect.until;
    const speedMult = isJitters ? 2.2 : isCocoa ? 1.8 : 1.0;
    const targetMaxSpeed = p.speed * speedMult;
    const mag = Math.hypot(ix, iy);

    if (onIce) {
      const iceAccel = 460 * speedMult;
      if (mag > 0.05) {
        p.vx += (ix / mag) * iceAccel * dt;
        p.vy += (iy / mag) * iceAccel * dt;
      }
      const drag = Math.exp(-1.12 * dt);
      p.vx *= drag;
      p.vy *= drag;

      const curSpd = Math.hypot(p.vx, p.vy);
      const maxIceSpd = targetMaxSpeed * 1.28;
      if (curSpd > maxIceSpd) {
        p.vx = (p.vx / curSpd) * maxIceSpd;
        p.vy = (p.vy / curSpd) * maxIceSpd;
      }
    } else {
      if (mag > 0.05) {
        const norm = Math.min(1, mag);
        p.vx = (ix / mag) * targetMaxSpeed * norm;
        p.vy = (iy / mag) * targetMaxSpeed * norm;
      } else {
        p.vx = 0;
        p.vy = 0;
      }
    }

    const prevX = p.x;
    const prevY = p.y;
    const moveSpd = Math.hypot(p.vx, p.vy);

    if (moveSpd > 6) {
      const nx = p.x + p.vx * dt;
      if (!isBoxBlocked(nx, p.y)) {
        p.x = nx;
      } else if (onIce && Math.abs(p.vx) > 85) {
        triggerIceDizzySpin(p, now, -p.vx * 0.65, p.vy * 0.65);
      } else {
        p.vx = 0;
      }

      const ny = p.y + p.vy * dt;
      if (!isBoxBlocked(p.x, ny)) {
        p.y = ny;
      } else if (onIce && Math.abs(p.vy) > 85) {
        triggerIceDizzySpin(p, now, p.vx * 0.65, -p.vy * 0.65);
      } else {
        p.vy = 0;
      }

      if (onIce) {
        skateTrails.push({ x1: prevX - 4, y1: prevY + 2, x2: p.x - 4, y2: p.y + 2, life: 1.0 });
        skateTrails.push({ x1: prevX + 4, y1: prevY + 2, x2: p.x + 4, y2: p.y + 2, life: 1.0 });
        if (skateTrails.length > 160) skateTrails.splice(0, 2);

        for (const npc of NPCS) {
          const dx = p.x - npc.x;
          const dy = p.y - npc.y;
          const d = Math.hypot(dx, dy);
          if (d < 24 && moveSpd > 75) {
            triggerIceDizzySpin(p, now, (dx / (d || 1)) * 165, (dy / (d || 1)) * 165);
            npc.bubbleText = "Whoa! Watch your skates! ⛸️😂";
            npc.bubbleUntil = now + 2800;
            break;
          }
        }

        const nextTx = Math.max(0, Math.min(COLS - 1, Math.floor((p.x + p.vx * 0.06) / TILE)));
        const nextTy = Math.max(0, Math.min(ROWS - 1, Math.floor((p.y + p.vy * 0.06) / TILE)));
        const nextTile = floorGrid[nextTy * COLS + nextTx];
        if (nextTile !== T_ICE && nextTile !== T_WOOD_FLOOR && moveSpd > 195) {
          triggerIceDizzySpin(p, now, p.vx * 0.45, p.vy * 0.45);
        }
      }

      if (speedMult > 1.2 && Math.random() < dt * (isJitters ? 24 : 14)) {
        splashParticles.push({
          x: p.x + (Math.random() - 0.5) * 10,
          y: p.y - 8,
          vx: -p.vx * 0.12 + (Math.random() - 0.5) * 18,
          vy: -26 - Math.random() * 18,
          size: 5,
          color: isJitters && Math.random() < 0.55 ? "#fbbf24" : "rgba(255, 248, 235, 0.88)",
          life: 0.52
        });
      }

      if (now < p.spinUntil) {
        p.dir = Math.floor((now / 70) % 4);
      } else if (mag > 0.05) {
        p.dir = Math.abs(ix) > Math.abs(iy) ? (ix < 0 ? 2 : 3) : (iy < 0 ? 1 : 0);
      }

      p.animTimer += dt;
      const stepInterval = onIce ? 0.24 : (0.14 / speedMult);
      if (p.animTimer > stepInterval) {
        p.animTimer = 0;
        p.frame = p.frame === 1 ? 2 : 1;
      }
      p.isMoving = true;
    } else {
      if (now < p.spinUntil) {
        p.dir = Math.floor((now / 70) % 4);
      }
      p.isMoving = false;
      p.frame = 0;
    }
  }

  // Pick up Mystery Gift Boxes on walk-over (or train-over!)
  for (let i = mysteryGifts.length - 1; i >= 0; i--) {
    const g = mysteryGifts[i];
    if (Math.hypot(p.x - g.x, p.y - g.y) < 30) {
      mysteryGifts.splice(i, 1);
      triggerRandomGiftEffect(g.x, g.y, now);
    }
  }

  // Smooth Camera Follow
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const halfW = Math.min(vw / 2, WORLD.width / 2);
  const halfH = Math.min(vh / 2, WORLD.height / 2);
  const tx = Math.max(halfW, Math.min(WORLD.width - halfW, p.x));
  const ty = Math.max(halfH, Math.min(WORLD.height - halfH, p.y));
  const s = 1 - Math.pow(0.0008, dt);
  state.camera.x += (tx - state.camera.x) * s;
  state.camera.y += (ty - state.camera.y) * s;

  // Dynamic Proximity Hotspot Check (Includes Moving Toy Train!)
  let nearest = null;
  let bestD = Infinity;

  if (state.ridingTrain) {
    nearest = {
      id: "toy_train",
      icon: "🚂",
      prompt: "Hop Off Toy Train",
      x: p.x,
      y: p.y
    };
  } else if (!sledState.active) {
    const loco = getPointOnTrainTrack(trainState.dist);
    const car1 = getPointOnTrainTrack(trainState.dist - 58);
    const dTrain = Math.min(Math.hypot(p.x - loco.x, p.y - loco.y), Math.hypot(p.x - car1.x, p.y - car1.y));
    if (dTrain < 96) {
      nearest = {
        id: "toy_train",
        icon: "🚂",
        prompt: "Hop Aboard Toy Train",
        x: car1.x,
        y: car1.y
      };
      bestD = dTrain;
    }

    for (const lm of LANDMARKS) {
      const d = Math.hypot(p.x - lm.interactX, p.y - lm.interactY);
      if (d <= lm.radius && d < bestD) {
        nearest = lm;
        bestD = d;
      }
    }

    // Proximity player chat hotspot when close to another villager
    if (!nearest && state.remotePlayers.size > 0) {
      let closestPlayer = null;
      let closestDist = 140;
      state.remotePlayers.forEach((rp) => {
        const d = Math.hypot(p.x - rp.x, p.y - rp.y);
        if (d <= closestDist) {
          closestDist = d;
          closestPlayer = rp;
        }
      });
      if (closestPlayer) {
        nearest = {
          id: "nearby_player",
          icon: "💬",
          prompt: `Chat with ${closestPlayer.name}`,
          targetName: closestPlayer.name,
          x: closestPlayer.x,
          y: closestPlayer.y,
        };
      }
    }
  }

  const prevId = state.activeHotspot ? state.activeHotspot.id + state.activeHotspot.prompt : "";
  const nextId = nearest ? nearest.id + nearest.prompt : "";
  state.activeHotspot = nearest;
  if (prevId !== nextId) {
    if (nearest) {
      interactIcon.textContent = nearest.icon;
      interactLabel.textContent = nearest.prompt;
      interactWrap.classList.remove("hidden");
    } else {
      interactWrap.classList.add("hidden");
    }
  }

  playerCoordsEl.textContent = `${Math.floor(p.x / TILE)}, ${Math.floor(p.y / TILE)}`;
  updateDistrictSubtitle(p);
  syncState(now);
}

function updateNPCs(dt, now) {
  const p = state.localPlayer;
  for (const npc of NPCS) {
    if (now < npc.frozenUntil) {
      npc.isMoving = false;
      npc.frame = 0;
      continue;
    }

    // Officer Tinsel Naughty-List Security Pursuit!
    if (npc.id === "npc_tinsel" && now < scannerState.guardAlertUntil) {
      const dx = p.x - npc.x;
      const dy = p.y - npc.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d > 68) {
        const nx = npc.x + (dx / d) * 155 * dt;
        const ny = npc.y + (dy / d) * 155 * dt;
        if (!isBoxBlocked(nx, npc.y)) npc.x = nx;
        if (!isBoxBlocked(npc.x, ny)) npc.y = ny;
        npc.isMoving = true;
        npc.animTimer += dt;
        if (npc.animTimer > 0.11) {
          npc.animTimer = 0;
          npc.frame = npc.frame === 1 ? 2 : 1;
        }
      }
      npc.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 2 : 3) : (dy < 0 ? 1 : 0);
      if (now >= scannerState.guardNextThrowAt) {
        scannerState.guardNextThrowAt = now + 1350;
        throwSnowballFromNPC(npc, "🚨 FREEZE, NAUGHTY LISTER!! ❄️");
      }
      continue;
    }

    if (npc.retaliateAt > 0 && now >= npc.retaliateAt) {
      npc.retaliateAt = 0;
      if (Math.random() < 0.78) {
        throwSnowballFromNPC(npc);
      }
    }

    const dist = Math.hypot(p.x - npc.x, p.y - npc.y);
    if (state.entered && dist < 115 && now - npc.lastGreetAt > 10500 && now >= npc.bubbleUntil) {
      const dx = p.x - npc.x;
      const dy = p.y - npc.y;
      npc.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 2 : 3) : (dy < 0 ? 1 : 0);
      npc.bubbleText = npc.greetings[Math.floor(Math.random() * npc.greetings.length)];
      npc.bubbleUntil = now + 4500;
      npc.lastGreetAt = now;
    }

    if (npc.pauseTimer > 0) {
      npc.pauseTimer -= dt;
      npc.isMoving = false;
      npc.frame = 0;
      continue;
    }

    const [wtx, wty] = npc.waypoints[npc.wpIndex];
    const tx = wtx * TILE + 16;
    const ty = wty * TILE + 16;
    const dx = tx - npc.x;
    const dy = ty - npc.y;
    const d = Math.hypot(dx, dy);

    if (d < 5) {
      npc.wpIndex = (npc.wpIndex + 1) % npc.waypoints.length;
      npc.pauseTimer = (npc.id === "npc_glidey" || npc.id === "npc_pingu") ? 0.15 : (1.5 + Math.random() * 1.8);
      npc.frame = 0;
      npc.isMoving = false;
    } else {
      npc.x += (dx / d) * npc.speed * dt;
      npc.y += (dy / d) * npc.speed * dt;
      npc.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 2 : 3) : (dy < 0 ? 1 : 0);
      npc.animTimer += dt;
      if (npc.animTimer > 0.16) {
        npc.animTimer = 0;
        npc.frame = npc.frame === 1 ? 2 : 1;
      }
      npc.isMoving = true;
    }
  }
}

function updateSnowballsAndParticles(dt, now) {
  const p = state.localPlayer;

  for (let i = snowballs.length - 1; i >= 0; i--) {
    const sb = snowballs[i];
    sb.x += sb.vx * dt;
    sb.y += sb.vy * dt;
    sb.life -= dt;

    sb.trailTimer += dt;
    if (sb.trailTimer > 0.025) {
      sb.trailTimer = 0;
      splashParticles.push({
        x: sb.x + (Math.random() - 0.5) * 4,
        y: sb.y + (Math.random() - 0.5) * 4,
        vx: 0,
        vy: 8,
        size: 4,
        color: "rgba(224, 242, 254, 0.8)",
        life: 0.22
      });
    }

    let hit = false;
    if (sb.life <= 0 || isBoxBlocked(sb.x, sb.y + 10, 4, 4)) {
      hit = true;
    } else if (sb.fromPlayer) {
      // Sniping the Runaway Gingerbread Cookie with a snowball!
      if (cookieState.active && Math.hypot(sb.x - cookieState.x, sb.y - (cookieState.y - 16)) < 24) {
        hit = true;
        catchRunawayCookie(now, true);
      }

      // Sniping a Bowling-Pin Snowman!
      if (!hit) {
        for (const pin of sledState.pins) {
          if (!pin.knocked && Math.hypot(sb.x - pin.x, sb.y - (pin.y - 12)) < 20) {
            hit = true;
            pin.knocked = true;
            pin.vx = sb.vx * 0.4;
            pin.vy = sb.vy * 0.4;
            pin.vRot = 10;
            sledState.pinsResetAt = now + 4500;
            break;
          }
        }
      }

      // Freezing any NPC!
      if (!hit) {
        for (const npc of NPCS) {
          if (Math.hypot(sb.x - npc.x, sb.y - (npc.y - 18)) < 22) {
            hit = true;
            npc.frozenUntil = now + 3000;
            npc.retaliateAt = now + 3400;
            npc.bubbleText = FUNNY_FREEZE_QUOTES[Math.floor(Math.random() * FUNNY_FREEZE_QUOTES.length)];
            npc.bubbleUntil = now + 3500;
            bumpSnowballScore();
            break;
          }
        }
      }
    } else {
      if (
        state.entered &&
        !sledState.active &&
        now >= p.frozenUntil &&
        Math.hypot(sb.x - p.x, sb.y - (p.y - 18)) < 20
      ) {
        hit = true;
        p.frozenUntil = now + 2000;
        p.bubbleText = "🥶 Brrr! Freezing!!";
        p.bubbleUntil = now + 2600;
      }
    }

    if (hit) {
      spawnPixelBurst(sb.x, sb.y, ["#ffffff", "#bae6fd", "#7dd3fc"], 12);
      snowballs.splice(i, 1);
    }
  }

  for (let i = splashParticles.length - 1; i >= 0; i--) {
    const sp = splashParticles[i];
    sp.x += sp.vx * dt;
    sp.y += sp.vy * dt;
    sp.vy += 90 * dt;
    sp.life -= dt;
    if (sp.life <= 0) splashParticles.splice(i, 1);
  }

  for (let i = skateTrails.length - 1; i >= 0; i--) {
    skateTrails[i].life -= dt * 0.42;
    if (skateTrails[i].life <= 0) skateTrails.splice(i, 1);
  }

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  for (const s of snowflakes) {
    s.y += s.vy * dt;
    s.x += s.vx * dt;
    if (s.y > vh) { s.y = -4; s.x = Math.random() * vw; }
    if (s.x > vw) s.x = 0;
    if (s.x < 0) s.x = vw;
  }

  for (let i = fxParticles.length - 1; i >= 0; i--) {
    const f = fxParticles[i];
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    f.life -= dt * 0.9;
    if (f.life <= 0) fxParticles.splice(i, 1);
  }
}

export function syncState(now) {
  if (now - state.lastSyncAt < 100) return;
  state.lastSyncAt = now;
}

// ============================================================================
// 10. RENDER HELPERS (SHADOWS, DISCO, TRAIN, SCANNER ARCH, OVERHEAD PILLS)
// ============================================================================
function drawSoftShadow(c, x, y, rx, ry, alpha = 0.26) {
  c.fillStyle = `rgba(15, 23, 42, ${alpha})`;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
}

function drawFrozenIceCube(c, cx, cy, scale = 1) {
  const w = Math.round(38 * scale);
  const h = Math.round(50 * scale);
  const x = Math.round(cx - w / 2);
  const y = Math.round(cy - h + 6);

  c.fillStyle = "rgba(56, 189, 248, 0.48)";
  c.fillRect(x, y, w, h);
  c.strokeStyle = "rgba(186, 230, 253, 0.92)";
  c.lineWidth = 2;
  c.strokeRect(x + 1, y + 1, w - 2, h - 2);
  c.fillStyle = "rgba(255, 255, 255, 0.68)";
  c.fillRect(x + 5, y + 5, 6, 16);
  c.fillRect(x + 13, y + 8, 3, 10);
}

// Animated Rainbow Disco Floor inside DJ Penguin's Lounge (tx=22..33, ty=44..48)
function drawAnimatedDiscoFloor(c, now, camLeft, camTop, vw, vh) {
  const x0 = 22 * TILE;
  const y0 = 44 * TILE;
  if (x0 + 12 * TILE < camLeft || x0 > camLeft + vw || y0 + 5 * TILE < camTop || y0 > camTop + vh) {
    return;
  }
  const beat = Math.floor(now / 235);
  for (let ty = 44; ty <= 48; ty++) {
    for (let tx = 22; tx <= 33; tx++) {
      const idx = (tx * 3 + ty * 5 + beat) % DISCO_PALETTE.length;
      c.fillStyle = DISCO_PALETTE[idx];
      c.fillRect(tx * TILE + 2, ty * TILE + 2, TILE - 4, TILE - 4);
      if ((tx + ty + beat) % 3 === 0) {
        c.fillStyle = "rgba(255, 255, 255, 0.42)";
        c.fillRect(tx * TILE + 6, ty * TILE + 6, TILE - 12, TILE - 12);
      }
    }
  }
}

// Pixel Steam Toy Train Carriages
function drawTrainCar(c, carInfo, kind, now) {
  const x = Math.round(carInfo.x);
  const y = Math.round(carInfo.y);
  const horiz = carInfo.dir === 2 || carInfo.dir === 3;
  const w = horiz ? 50 : 34;
  const h = horiz ? 30 : 46;

  drawSoftShadow(c, x, y + 6, w * 0.52, 9, 0.32);

  const bx = Math.round(x - w / 2);
  const by = Math.round(y - h + 6);

  // Iron chassis & golden wheels
  c.fillStyle = "#0f172a";
  c.fillRect(bx - 1, by - 1, w + 2, h + 2);
  c.fillStyle = "#fbbf24";
  const wheelBounce = Math.floor(now / 90) % 2;
  if (horiz) {
    c.fillRect(bx + 6, by + h - 3 + wheelBounce, 8, 5);
    c.fillRect(bx + w - 14, by + h - 3 - wheelBounce, 8, 5);
  } else {
    c.fillRect(bx - 2, by + 8, 3, 9);
    c.fillRect(bx + w - 1, by + 8, 3, 9);
    c.fillRect(bx - 2, by + h - 16, 3, 9);
    c.fillRect(bx + w - 1, by + h - 16, 3, 9);
  }

  if (kind === "loco") {
    c.fillStyle = "#b91c1c";
    c.fillRect(bx + 1, by + 2, w - 2, h - 4);
    c.fillStyle = "#dc2626";
    c.fillRect(bx + 3, by + 4, w - 6, 10);
    // Gold trim & dark smokestack
    c.fillStyle = "#fbbf24";
    c.fillRect(bx + 1, by + 1, w - 2, 3);
    c.fillStyle = "#1e293b";
    const stackX = carInfo.dir === 3 ? bx + w - 14 : carInfo.dir === 2 ? bx + 6 : x - 4;
    c.fillRect(stackX, by - 8, 8, 10);
    c.fillStyle = "#fef08a";
    c.fillRect(x - 4, by + 8, 8, 6);
  } else if (kind === "passenger") {
    // Open-roof Emerald Passenger Carriage!
    c.fillStyle = "#15803d";
    c.fillRect(bx + 1, by + 4, w - 2, h - 6);
    c.fillStyle = "#451a03";
    c.fillRect(bx + 5, by + 7, w - 10, h - 14);
    c.fillStyle = "#fbbf24";
    c.fillRect(bx + 1, by + 4, w - 2, 3);
  } else {
    // Royal Gift Caboose piled with colorful presents!
    c.fillStyle = "#1d4ed8";
    c.fillRect(bx + 1, by + 4, w - 2, h - 6);
    c.fillStyle = "#fbbf24";
    c.fillRect(bx + 1, by + 4, w - 2, 3);
    c.fillStyle = "#ef4444";
    c.fillRect(x - 11, by - 2, 10, 10);
    c.fillStyle = "#a855f7";
    c.fillRect(x + 1, by - 4, 10, 12);
    c.fillStyle = "#fef08a";
    c.fillRect(x - 7, by - 2, 2, 10);
    c.fillRect(x + 5, by - 4, 2, 12);
  }
}

// Overhead Naughty-or-Nice Scanner Arch Bar (drawn in foreground so player walks under it!)
function drawScannerArchOverhead(c, now) {
  const leftX = 11 * TILE + 8;
  const width = 4 * TILE + 16;
  const topY = 17 * TILE - 64;

  // Scan ground laser ring when active!
  if (now < scannerState.flashUntil) {
    const col =
      scannerState.mode === "nice"
        ? "rgba(74, 222, 128, 0.38)"
        : scannerState.mode === "warn"
          ? "rgba(251, 191, 36, 0.38)"
          : "rgba(239, 68, 68, 0.45)";
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(13.5 * TILE, 17.5 * TILE, 42 + Math.sin(now * 0.02) * 5, 16, 0, 0, Math.PI * 2);
    c.fill();
  }

  c.fillStyle = "#0f172a";
  c.fillRect(leftX, topY, width, 20);
  c.fillStyle = "#1e293b";
  c.fillRect(leftX + 2, topY + 2, width - 4, 16);

  let ledColor = "#38bdf8";
  if (now < scannerState.flashUntil) {
    const blink = Math.floor(now / 130) % 2 === 0;
    if (scannerState.mode === "nice") ledColor = blink ? "#4ade80" : "#22c55e";
    else if (scannerState.mode === "warn") ledColor = blink ? "#fde047" : "#f59e0b";
    else if (scannerState.mode === "naughty") ledColor = blink ? "#ef4444" : "#991b1b";
  } else {
    ledColor = Math.floor(now / 500) % 2 === 0 ? "#4ade80" : "#ef4444";
  }

  c.fillStyle = ledColor;
  c.fillRect(leftX + 8, topY + 6, width - 16, 8);
}

function drawGatherOverheadUI(c, entity, isLocal, now, scale = 1) {
  const x = Math.round(entity.x);
  const y = Math.round(entity.y);
  const topY = Math.round(y - 58 * scale - 4);

  c.save();
  c.font = "600 11.5px system-ui, -apple-system, sans-serif";
  const crownPrefix = isLocal && state.hasCrown ? "👑 " : "";
  const label = crownPrefix + entity.name;
  const dotSpace = isLocal ? 13 : 0;
  const textW = c.measureText(label).width;
  const pillW = textW + dotSpace + 18;
  const pillH = 22;
  const px = x - pillW / 2;
  const py = topY - pillH;

  c.fillStyle = "rgba(18, 22, 34, 0.90)";
  c.strokeStyle = isLocal && state.hasCrown ? "rgba(251, 191, 36, 0.85)" : "transparent";
  c.lineWidth = 1.4;
  c.beginPath();
  c.roundRect(px, py, pillW, pillH, 11);
  c.fill();
  if (isLocal && state.hasCrown) c.stroke();

  c.beginPath();
  c.moveTo(x - 4, topY);
  c.lineTo(x + 4, topY);
  c.lineTo(x, topY + 4);
  c.closePath();
  c.fill();

  if (isLocal) {
    c.fillStyle = "#22c55e";
    c.beginPath();
    c.arc(px + 11, py + pillH / 2, 4, 0, Math.PI * 2);
    c.fill();
  }

  c.fillStyle = isLocal && state.hasCrown ? "#fef08a" : "#ffffff";
  c.textAlign = "left";
  c.textBaseline = "middle";
  c.fillText(label, px + 9 + dotSpace, py + pillH / 2 + 0.5);

  if (entity.bubbleText && now < entity.bubbleUntil) {
    const bx = x + Math.round(22 * scale);
    const by = y - Math.round(34 * scale);
    c.fillStyle = "#ffffff";
    c.strokeStyle = "#1e293b";
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(bx, by, 9, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = "#1e293b";
    for (let d = -4; d <= 4; d += 4) {
      c.fillRect(bx + d - 1, by - 1, 2, 2);
    }

    c.font = "700 12px system-ui, -apple-system, sans-serif";
    const msg = entity.bubbleText;
    const mw = Math.min(285, c.measureText(msg).width + 22);
    const my = py - 30;
    c.fillStyle = "#ffffff";
    c.strokeStyle = "#94a3b8";
    c.lineWidth = 1.5;
    c.beginPath();
    c.roundRect(x - mw / 2, my, mw, 25, 10);
    c.fill();
    c.stroke();

    c.fillStyle = "#0f172a";
    c.textAlign = "center";
    c.fillText(msg, x, my + 13, mw - 14);
  }

  c.restore();
}

function drawForegroundZoneLabels(c, camLeft, camTop, vw, vh) {
  c.save();
  c.font = "600 11px system-ui, -apple-system, sans-serif";
  c.textAlign = "center";
  c.textBaseline = "middle";

  for (const z of ZONE_LABELS) {
    const zx = z.tx * TILE;
    const zy = z.ty * TILE;
    if (zx < camLeft - 140 || zx > camLeft + vw + 140 || zy < camTop - 40 || zy > camTop + vh + 40) continue;

    const w = c.measureText(z.text).width + 18;
    c.fillStyle = "rgba(255, 255, 255, 0.72)";
    c.strokeStyle = "rgba(148, 163, 184, 0.35)";
    c.lineWidth = 1;
    c.beginPath();
    c.roundRect(zx - w / 2, zy - 10, w, 20, 10);
    c.fill();
    c.stroke();

    c.fillStyle = "#334155";
    c.fillText(z.text, zx, zy + 0.5);
  }
  c.restore();
}

function drawPixelBonfire(c, now) {
  const bx = 48 * TILE + 16;
  const by = 42 * TILE + 16;

  drawSoftShadow(c, bx, by + 6, 22, 9, 0.30);

  c.fillStyle = "#475569";
  c.fillRect(bx - 16, by - 8, 32, 18);
  c.fillStyle = "#78350f";
  c.fillRect(bx - 12, by - 4, 24, 10);

  const f = Math.floor(now / 110) % 3;
  c.fillStyle = "#ea580c";
  c.fillRect(bx - 10, by - 18 - f * 2, 20, 16 + f * 2);
  c.fillStyle = "#f59e0b";
  c.fillRect(bx - 6, by - 22 + f * 2, 12, 16);
  c.fillStyle = "#fef08a";
  c.fillRect(bx - 3, by - 14 - f, 6, 10);
}

// ============================================================================
// 11. MAIN WORLD RENDERER (TILEMAP + DISCO + Y-SORTED WORLD + TWILIGHT + UI)
// ============================================================================
const drawables = [];

export function renderWorld(now) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  if (!state.entered) {
    state.camera.x = WORLD.spawnX + Math.cos(now * 0.0003) * 180;
    state.camera.y = WORLD.spawnY + Math.sin(now * 0.0003) * 110;
  }

  const camLeft = Math.round(state.camera.x - vw / 2);
  const camTop = Math.round(state.camera.y - vh / 2);

  ctx.fillStyle = "#cfe2f3";
  ctx.fillRect(0, 0, vw, vh);

  const sx = Math.max(0, camLeft);
  const sy = Math.max(0, camTop);
  const sw = Math.min(WORLD.width - sx, vw - (sx - camLeft));
  const sh = Math.min(WORLD.height - sy, vh - (sy - camTop));

  // 1. Pre-baked Gather.town tilemap blit
  if (sw > 0 && sh > 0) {
    ctx.drawImage(worldBaseCanvas, sx, sy, sw, sh, sx - camLeft, sy - camTop, sw, sh);
  }

  ctx.save();
  ctx.translate(-camLeft, -camTop);

  // 2. Animated Multi-Color Disco Dance Floor + Skate Trails + Parked Hilltop Toboggan
  drawAnimatedDiscoFloor(ctx, now, camLeft, camTop, vw, vh);

  if (!sledState.active) {
    const sledSpr = propSprites.toboggan;
    drawSoftShadow(ctx, 48.5 * TILE, 5.4 * TILE, 18, 7, 0.25);
    ctx.drawImage(sledSpr, Math.round(48.5 * TILE - sledSpr.width / 2), Math.round(5.4 * TILE - sledSpr.height / 2));
  }

  if (skateTrails.length > 0) {
    ctx.lineWidth = 2;
    for (let i = 0; i < skateTrails.length; i++) {
      const tr = skateTrails[i];
      ctx.strokeStyle = `rgba(255, 255, 255, ${tr.life * 0.55})`;
      ctx.beginPath();
      ctx.moveTo(tr.x1, tr.y1);
      ctx.lineTo(tr.x2, tr.y2);
      ctx.stroke();
    }
  }

  // 3. Active Landmark / Train Proximity Ring
  if (state.activeHotspot) {
    const hs = state.activeHotspot;
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(hs.x, hs.y, 26 + Math.sin(now * 0.007) * 3, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 4. Y-Sorted Props, Train Cars, Bowling Pins, Cookie, Gifts, NPCs & Local Player
  drawables.length = 0;

  for (let i = 0; i < ySortedProps.length; i++) {
    const p = ySortedProps[i];
    if (p.x < camLeft - 120 || p.x > camLeft + vw + 120 || p.y < camTop - 150 || p.y > camTop + vh + 140) {
      continue;
    }
    drawables.push({ y: p.y, kind: 0, ref: p });
  }

  for (let i = 0; i < mysteryGifts.length; i++) {
    drawables.push({ y: mysteryGifts[i].y, kind: 4, ref: mysteryGifts[i] });
  }

  for (let i = 0; i < sledState.pins.length; i++) {
    drawables.push({ y: sledState.pins[i].y, kind: 5, ref: sledState.pins[i] });
  }

  // Village Toy Train (Locomotive + Passenger Car + Gift Caboose)
  const locoPos = getPointOnTrainTrack(trainState.dist);
  const car1Pos = getPointOnTrainTrack(trainState.dist - 58);
  const car2Pos = getPointOnTrainTrack(trainState.dist - 112);
  drawables.push({ y: locoPos.y, kind: 6, sub: "loco", ref: locoPos });
  drawables.push({ y: car1Pos.y, kind: 6, sub: "passenger", ref: car1Pos });
  drawables.push({ y: car2Pos.y, kind: 6, sub: "caboose", ref: car2Pos });

  if (cookieState.active) {
    drawables.push({ y: cookieState.y, kind: 7, ref: cookieState });
  }

  drawables.push({ y: 42 * TILE + 18, kind: 3, ref: null });

  for (let i = 0; i < NPCS.length; i++) {
    drawables.push({ y: NPCS[i].y, kind: 1, ref: NPCS[i] });
  }

  state.remotePlayers.forEach((rp) => {
    drawables.push({ y: rp.y, kind: 1, ref: rp });
  });

  if (state.entered) {
    // Draw player slightly in front of passenger carriage floor when riding!
    const pySort = state.ridingTrain ? car1Pos.y + 1 : state.localPlayer.y;
    drawables.push({ y: pySort, kind: 2, ref: state.localPlayer });
  }

  drawables.sort((a, b) => a.y - b.y);

  const playerScale = getPlayerScale(now);
  const playerAvatar = getPlayerAvatarId(now);
  const hasJitters =
    state.activeEffect && state.activeEffect.type === "jitters" && now < state.activeEffect.until;

  for (let i = 0; i < drawables.length; i++) {
    const d = drawables[i];
    if (d.kind === 0) {
      const prop = d.ref;
      if (prop.shadowRx > 0) {
        drawSoftShadow(ctx, prop.x, prop.y + 4, prop.shadowRx, prop.shadowRy, 0.24);
      }
      ctx.drawImage(prop.sprite, Math.round(prop.x - prop.sprite.width / 2), Math.round(prop.y - prop.sprite.height + 12));
    } else if (d.kind === 3) {
      drawPixelBonfire(ctx, now);
    } else if (d.kind === 4) {
      const g = d.ref;
      const bounce = Math.abs(Math.sin(now * 0.005 + g.phase)) * 7;
      const pulse = 18 + Math.sin(now * 0.007 + g.phase) * 3;
      ctx.fillStyle = "rgba(251, 191, 36, 0.28)";
      ctx.beginPath();
      ctx.arc(g.x, g.y, pulse, 0, Math.PI * 2);
      ctx.fill();

      drawSoftShadow(ctx, g.x, g.y + 3, 13 - bounce * 0.4, 5.5, 0.30);
      const spr = propSprites.mysteryGift;
      ctx.drawImage(spr, Math.round(g.x - spr.width / 2), Math.round(g.y - spr.height + 4 - bounce));
    } else if (d.kind === 5) {
      // Bowling-Pin Snowman (standing or spinning in midair!)
      const pin = d.ref;
      const spr = propSprites.bowlingPin;
      drawSoftShadow(ctx, pin.x, pin.y + 2, 11, 5, 0.26);
      ctx.save();
      ctx.translate(Math.round(pin.x), Math.round(pin.y - 16));
      if (pin.knocked) ctx.rotate(pin.rot);
      ctx.drawImage(spr, -spr.width / 2, -spr.height / 2);
      ctx.restore();
    } else if (d.kind === 6) {
      drawTrainCar(ctx, d.ref, d.sub, now);
    } else if (d.kind === 7) {
      // Hyper-fast Runaway Gingerbread Cookie!
      const ck = d.ref;
      const hop = Math.abs(Math.sin(now * 0.022)) * 7;
      drawSoftShadow(ctx, ck.x, ck.y + 2, 12, 5, 0.28);
      const frames = spriteAtlas.get("runaway_cookie");
      const img = frames[ck.dir || 0][ck.frame || 1];
      ctx.drawImage(img, Math.round(ck.x - img.width / 2), Math.round(ck.y - img.height + 4 - hop));
    } else {
      const ent = d.ref;
      const isLocal = d.kind === 2;
      const sc = isLocal ? playerScale : 1.0;
      const avKey = isLocal ? playerAvatar : ent.avatar;
      const isFrozen = now < (ent.frozenUntil || 0);

      // Check if NPC or Player is dancing on DJ Penguin's Disco Floor!
      const entTx = Math.max(0, Math.min(COLS - 1, Math.floor(ent.x / TILE)));
      const entTy = Math.max(0, Math.min(ROWS - 1, Math.floor(ent.y / TILE)));
      const entOnDisco = floorGrid[entTy * COLS + entTx] === T_DISCO || Boolean(ent.alwaysDance);
      const isDancing = !isFrozen && !state.ridingTrain && entOnDisco;

      const shiverX = isFrozen
        ? Math.sin(now * 0.065) * 2.5
        : isLocal && hasJitters
          ? Math.sin(now * 0.095) * 3.2
          : isDancing
            ? Math.sin(now * 0.018) * 3.0
            : 0;
      const danceHop = isDancing ? Math.abs(Math.sin(now * 0.016)) * 7 : 0;
      const rideLift = isLocal && state.ridingTrain ? 8 : 0;

      // Draw toboggan underneath local player while sledding!
      if (isLocal && sledState.active) {
        const sledSpr = propSprites.toboggan;
        drawSoftShadow(ctx, ent.x, ent.y + 6, 19, 8, 0.30);
        ctx.drawImage(sledSpr, Math.round(ent.x - sledSpr.width / 2), Math.round(ent.y - sledSpr.height + 12));
      } else if (!isLocal || !state.ridingTrain) {
        drawSoftShadow(ctx, ent.x, ent.y + 2, 13 * sc, 5.5 * sc, 0.30);
      }

      const frames = spriteAtlas.get(avKey) || spriteAtlas.get("boy_alex");
      const frameIdx = isDancing ? (Math.floor(now / 115) % 2 + 1) : (ent.frame || 0);
      const drawDir = isDancing && Math.floor(now / 940) % 4 === 3 ? (Math.floor(now / 110) % 4) : (ent.dir || 0);
      const img = frames[drawDir][frameIdx];
      const dw = Math.round(img.width * sc);
      const dh = Math.round(img.height * sc);

      ctx.drawImage(
        img,
        Math.round(ent.x - dw / 2 + shiverX),
        Math.round(ent.y - dh + 4 - danceHop - rideLift),
        dw,
        dh
      );

      if (isFrozen) {
        drawFrozenIceCube(ctx, ent.x + shiverX, ent.y - rideLift, sc);
      }
    }
  }

  // 5. Overhead Scanner Arch Beam + Flying Snowballs + Pixel Particles
  drawScannerArchOverhead(ctx, now);

  for (let i = 0; i < snowballs.length; i++) {
    const sb = snowballs[i];
    drawSoftShadow(ctx, sb.x, sb.y + 16, 6, 3, 0.22);
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(Math.round(sb.x - 6), Math.round(sb.y - 6), 12, 12);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(Math.round(sb.x - 4), Math.round(sb.y - 5), 8, 9);
  }

  for (let i = 0; i < splashParticles.length; i++) {
    const sp = splashParticles[i];
    ctx.fillStyle = sp.color;
    ctx.fillRect(sp.x | 0, sp.y | 0, sp.size, sp.size);
  }

  ctx.restore();

  // 6. Cozy Winter Twilight & Warm Golden / Disco Lightmap Overlay
  if (sw > 0 && sh > 0) {
    ctx.drawImage(worldLightCanvas, sx, sy, sw, sh, sx - camLeft, sy - camTop, sw, sh);
  }

  // 7. Crisp Foreground Pass (Tree Bulbs + Zone Labels + Overhead Name Pills & Bubbles!)
  ctx.save();
  ctx.translate(-camLeft, -camTop);

  for (let i = 0; i < animatedLights.length; i++) {
    const l = animatedLights[i];
    if (((Math.floor(now / 350) + i) % 2) === 0) {
      ctx.fillStyle = l.col;
      ctx.fillRect(Math.round(l.x), Math.round(l.y), 4, 4);
    }
  }

  drawForegroundZoneLabels(ctx, camLeft, camTop, vw, vh);

  for (let i = 0; i < NPCS.length; i++) {
    const n = NPCS[i];
    if (n.x < camLeft - 140 || n.x > camLeft + vw + 140 || n.y < camTop - 100 || n.y > camTop + vh + 100) continue;
    drawGatherOverheadUI(ctx, n, false, now, 1.0);
  }
  if (cookieState.active) {
    drawGatherOverheadUI(
      ctx,
      {
        name: "🍪 Runaway Cookie",
        x: cookieState.x,
        y: cookieState.y,
        bubbleText: cookieState.bubbleText,
        bubbleUntil: cookieState.bubbleUntil
      },
      false,
      now,
      1.0
    );
  }
  state.remotePlayers.forEach((rp) => drawGatherOverheadUI(ctx, rp, false, now, 1.0));
  if (state.entered) {
    drawGatherOverheadUI(ctx, state.localPlayer, true, now, playerScale);
  }

  if (fxParticles.length > 0) {
    ctx.font = "15px system-ui, sans-serif";
    ctx.textAlign = "center";
    for (const f of fxParticles) {
      ctx.globalAlpha = Math.max(0, f.life);
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  ctx.restore();

  // 8. Screen-Space Snowfall
  ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
  for (let i = 0; i < snowflakes.length; i++) {
    const s = snowflakes[i];
    ctx.fillRect(s.x | 0, s.y | 0, s.s, s.s);
  }

  if (state.minimapVisible) renderMiniMap(now);
}

function renderMiniMap(now) {
  minimapCtx.imageSmoothingEnabled = false;
  minimapCtx.drawImage(worldBaseCanvas, 0, 0, minimapCanvas.width, minimapCanvas.height);

  const sx = minimapCanvas.width / WORLD.width;
  const sy = minimapCanvas.height / WORLD.height;

  // Disco Lounge glow dot on Mini-Map
  minimapCtx.fillStyle = DISCO_PALETTE[Math.floor(now / 260) % DISCO_PALETTE.length];
  minimapCtx.fillRect(22 * TILE * sx, 44 * TILE * sy, 12 * TILE * sx, 5 * TILE * sy);

  // Mystery Gift Boxes
  minimapCtx.fillStyle = "#e879f9";
  mysteryGifts.forEach((g) => minimapCtx.fillRect(g.x * sx - 2.5, g.y * sy - 2.5, 5, 5));

  // Moving Toy Train on Mini-Map!
  const loco = getPointOnTrainTrack(trainState.dist);
  minimapCtx.fillStyle = "#fbbf24";
  minimapCtx.fillRect(loco.x * sx - 3.5, loco.y * sy - 3.5, 7, 7);

  // Runaway Cookie flashing beacon on Mini-Map!
  if (cookieState.active && Math.floor(now / 200) % 2 === 0) {
    minimapCtx.fillStyle = "#f97316";
    minimapCtx.beginPath();
    minimapCtx.arc(cookieState.x * sx, cookieState.y * sy, 4, 0, Math.PI * 2);
    minimapCtx.fill();
  }

  // NPCs
  minimapCtx.fillStyle = "#22c55e";
  NPCS.forEach((n) => minimapCtx.fillRect(n.x * sx - 2, n.y * sy - 2, 4, 4));

  // Local Player
  if (state.entered) {
    minimapCtx.fillStyle = "#ef4444";
    minimapCtx.strokeStyle = "#ffffff";
    minimapCtx.lineWidth = 1.5;
    minimapCtx.beginPath();
    minimapCtx.arc(state.localPlayer.x * sx, state.localPlayer.y * sy, 4, 0, Math.PI * 2);
    minimapCtx.fill();
    minimapCtx.stroke();
  }
}

// ============================================================================
// 12. MODALS, HOTSPOT DISPATCH, WISHING WALL (`localStorage`) & CHAT BAR
// ============================================================================
function isAnyModalOpen() {
  return (
    !entryModal.classList.contains("hidden") ||
    !wishingModal.classList.contains("hidden") ||
    !santaModal.classList.contains("hidden") ||
    !postModal.classList.contains("hidden")
  );
}

function closeAllModals() {
  if (state.entered) entryModal.classList.add("hidden");
  wishingModal.classList.add("hidden");
  santaModal.classList.add("hidden");
  postModal.classList.add("hidden");
}

document.querySelectorAll(".modal-close-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const id = btn.dataset.close;
    if (id) document.getElementById(id)?.classList.add("hidden");
  });
});

[wishingModal, santaModal, postModal].forEach((backdrop) => {
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) backdrop.classList.add("hidden");
  });
});

function triggerActiveHotspot() {
  const hs = state.activeHotspot;
  if (!hs) return;
  const now = performance.now();

  if (hs.id === "wishing_tree") {
    renderWishesWall();
    wishingModal.classList.remove("hidden");
  } else if (hs.id === "santa_cabin") {
    santaModal.classList.remove("hidden");
  } else if (hs.id === "post_office") {
    postModal.classList.remove("hidden");
  } else if (hs.id === "bonfire") {
    sayLocalMessage("Warming up by the bonfire! 🔥", false);
    spawnSparkles(48 * TILE + 16, 42 * TILE, ["🔥", "✨", "💛"]);
  } else if (hs.id === "scanner_gate") {
    triggerScannerEvaluation(now);
  } else if (hs.id === "sled_launch") {
    startSledRun(now);
  } else if (hs.id === "toy_train") {
    toggleTrainRide(now);
  } else if (hs.id === "station_north" || hs.id === "station_south") {
    trainState.turboUntil = now + 4500;
    sayLocalMessage("🚂💨 CHOO-CHOO!! Summoned Express Toy Train—stand by to board!", false);
    spawnSparkles(hs.x, hs.y, ["🚂", "💨", "🔔"]);
  } else if (hs.id === "espresso_bar") {
    drinkHolidayEspresso(now);
  } else if (hs.id === "dj_booth") {
    const pingu = NPCS.find((n) => n.id === "npc_pingu");
    if (pingu) {
      pingu.bubbleText = "🎧 DROP THE ARCTIC BASS!! EVERYBODY DANCE!! 🪩";
      pingu.bubbleUntil = now + 4500;
    }
    spawnPixelBurst(28 * TILE, 45 * TILE, DISCO_PALETTE, 28);
    spawnSparkles(28 * TILE, 43 * TILE, ["🪩", "🎵", "💃", "✨"]);
    sayLocalMessage("🪩🎶 BASS DROP!! Everybody onto the disco tiles!!", false);
  } else if (hs.id === "cookie_oven") {
    spawnRunawayCookie(now, true);
  } else if (hs.id === "ice_fishing") {
    castIceFishingLine(now);
  } else if (hs.id === "skating_arena") {
    sayLocalMessage("⛸️❄️ SNOWBALL ARENA RUSH! Slide & press Space to throw!", true);
    spawnPixelBurst(97 * TILE, 67 * TILE, ["#38bdf8", "#ffffff", "#fbbf24"], 30);
    spawnSparkles(hs.x, hs.y, ["⛸️", "❄️", "🎯"]);
  } else if (hs.id === "nearby_player") {
    if (chatInput) {
      chatInput.placeholder = `Chat with ${hs.targetName}...`;
      chatInput.focus();
    }
    if (!state.chatOpen && chatDrawer) {
      state.chatOpen = true;
      chatDrawer.classList.remove("hidden");
      chatUnreadDot?.classList.add("hidden");
    }
  }
}

btnInteract.addEventListener("click", triggerActiveHotspot);

function loadWishes() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.wishes);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  localStorage.setItem(STORAGE_KEYS.wishes, JSON.stringify(DEFAULT_WISHES));
  return [...DEFAULT_WISHES];
}

function renderWishesWall() {
  const wishes = loadWishes();
  wishesListEl.innerHTML = "";
  wishes.forEach((w) => {
    const card = document.createElement("div");
    card.className = "wish-item";
    const meta = document.createElement("div");
    meta.className = "wish-meta";
    const author = document.createElement("span");
    author.className = "wish-author";
    author.textContent = `${w.avatar || "🎄"} ${w.author}`;
    const date = document.createElement("span");
    date.className = "wish-date";
    date.textContent = w.date || "Just now";
    meta.append(author, date);

    const body = document.createElement("div");
    body.className = "wish-body";
    body.textContent = w.text;
    card.append(meta, body);
    wishesListEl.appendChild(card);
  });
}

wishForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = wishInput.value.trim();
  if (!text) return;
  const meta = AVATARS.find((a) => a.id === state.localPlayer.avatar) || AVATARS[0];
  const dateStr = new Date().toLocaleDateString(undefined, { month: "short", day: "numeric" });
  const wishes = loadWishes();
  wishes.unshift({ author: state.localPlayer.name, avatar: meta.emoji, date: dateStr, text });
  localStorage.setItem(STORAGE_KEYS.wishes, JSON.stringify(wishes.slice(0, 50)));
  wishInput.value = "";
  renderWishesWall();
  sayLocalMessage("Pinned a wish! 🌟", true);
  spawnSparkles(state.localPlayer.x, state.localPlayer.y, ["🌟", "🎄", "✨"]);
});

function loadChatLog() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.chat);
    if (raw) return JSON.parse(raw);
  } catch {}
  return [
    {
      author: "🎅 Santa",
      text: "Welcome to the expanded Christmas Village! Ride the Toy Train 🚂, bowl snowmen on North Hill 🛷, dance at DJ Pingu's Disco 🪩, or chase the Runaway Cookie 🍪!",
      time: "Now"
    }
  ];
}

let chatHistory = loadChatLog();

function renderChatHistory() {
  chatMessagesEl.innerHTML = "";
  chatHistory.forEach((m) => {
    const row = document.createElement("div");
    row.className = "chat-msg";
    const author = document.createElement("span");
    author.className = "msg-author";
    author.textContent = m.author + ":";
    const time = document.createElement("span");
    time.className = "msg-time";
    time.textContent = m.time || "";
    row.append(time, author, document.createTextNode(" " + m.text));
    chatMessagesEl.appendChild(row);
  });
  chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
}

function sayLocalMessage(text, saveToHistory = true) {
  const p = state.localPlayer;
  p.bubbleText = text;
  p.bubbleUntil = performance.now() + 5000;

  if (saveToHistory) {
    const meta = AVATARS.find((a) => a.id === p.avatar) || AVATARS[0];
    const timeStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    chatHistory.push({ author: `${meta.emoji} ${p.name}`, text, time: timeStr });
    chatHistory = chatHistory.slice(-40);
    try { localStorage.setItem(STORAGE_KEYS.chat, JSON.stringify(chatHistory)); } catch {}
    renderChatHistory();
    if (!state.chatOpen) chatUnreadDot.classList.remove("hidden");
    villageMp.sendChat(`${meta.emoji} ${p.name}`, text);
  }
  villageMp.syncLocal(p, true);
}

chatForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const msg = chatInput.value.trim();
  if (!msg) return;
  sayLocalMessage(msg, true);
  chatInput.value = "";
  chatInput.blur();
});

btnToggleEmotes.addEventListener("click", (e) => {
  e.stopPropagation();
  state.emotesOpen = !state.emotesOpen;
  emotePopover.classList.toggle("hidden", !state.emotesOpen);
});

document.querySelectorAll(".emote-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    if (!state.entered) return;
    const emote = btn.dataset.emote || "🎄";
    sayLocalMessage(emote, emote.length > 4);
    spawnSparkles(state.localPlayer.x, state.localPlayer.y, [emote.slice(0, 2), "✨"]);
    state.emotesOpen = false;
    emotePopover.classList.add("hidden");
  });
});

btnToggleDrawer.addEventListener("click", () => {
  state.chatOpen = !state.chatOpen;
  chatDrawer.classList.toggle("hidden", !state.chatOpen);
  if (state.chatOpen) {
    chatUnreadDot.classList.add("hidden");
    renderChatHistory();
  }
});

btnCloseChat.addEventListener("click", () => {
  state.chatOpen = false;
  chatDrawer.classList.add("hidden");
});

btnToggleMinimap?.addEventListener("click", () => {
  state.minimapVisible = !state.minimapVisible;
  minimapPanel?.classList.toggle("hidden", !state.minimapVisible);
  btnToggleMinimap.classList.toggle("active", state.minimapVisible);
});

// ============================================================================
// 13. ENTRY PICKER & INITIALIZATION
// ============================================================================
function updateHudBadgeAvatar(avatarId) {
  if (!hudAvatarCanvas) return;
  const hc = hudAvatarCanvas.getContext("2d");
  hc.imageSmoothingEnabled = false;
  hc.clearRect(0, 0, hudAvatarCanvas.width, hudAvatarCanvas.height);
  const spr = spriteAtlas.get(avatarId)?.[0]?.[0];
  if (spr) {
    // Crop cleanly onto the face/shoulders in the 24x24 circular badge
    hc.drawImage(spr, 6, 4, 32, 32, 0, 0, 24, 24);
  }
}

function buildAvatarPicker() {
  avatarGrid.innerHTML = "";
  AVATARS.forEach((av) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "avatar-option" + (av.id === state.selectedAvatar ? " selected" : "");
    btn.setAttribute("role", "radio");
    btn.setAttribute("aria-checked", String(av.id === state.selectedAvatar));

    const prevCanvas = document.createElement("canvas");
    prevCanvas.width = 44;
    prevCanvas.height = 60;
    const pc = prevCanvas.getContext("2d");
    pc.imageSmoothingEnabled = false;
    const spr = spriteAtlas.get(av.id)?.[0]?.[0];
    if (spr) pc.drawImage(spr, 0, 0, 44, 60);

    const lbl = document.createElement("span");
    lbl.textContent = `${av.label} (${av.gender === "girl" ? "Girl" : "Boy"})`;
    btn.append(prevCanvas, lbl);

    btn.addEventListener("click", () => {
      state.selectedAvatar = av.id;
      buildAvatarPicker();
    });
    avatarGrid.appendChild(btn);
  });
}

function loadSavedProfile() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.profile) || "null");
    if (saved) {
      if (saved.name) playerNameInput.value = saved.name;
      if (saved.avatar && AVATARS.some((a) => a.id === saved.avatar)) {
        state.selectedAvatar = saved.avatar;
      }
    }
  } catch {}
}

const villageMp = new VillageMultiplayer();
let mpJoined = false;

function handleVillagePlayersSnapshot(playersMap, localUid) {
  const now = performance.now();
  const seen = new Set();

  for (const [uid, data] of Object.entries(playersMap || {})) {
    if (!uid || uid === localUid || !data) continue;
    seen.add(uid);

    const existing = state.remotePlayers.get(uid);
    if (existing) {
      existing.name = data.name || existing.name;
      existing.avatar = data.avatar || existing.avatar;
      existing.targetX = Number.isFinite(data.x) ? data.x : existing.x;
      existing.targetY = Number.isFinite(data.y) ? data.y : existing.y;
      existing.dir = data.dir ?? existing.dir;
      existing.frame = data.frame ?? existing.frame;
      existing.isMoving = Boolean(data.isMoving);
      existing.onDisco = Boolean(data.onDisco);
      if (data.bubbleActive && data.bubbleText) {
        if (existing.bubbleText !== data.bubbleText) {
          existing.bubbleText = data.bubbleText;
          existing.bubbleUntil = now + 5000;
        }
      }
    } else {
      state.remotePlayers.set(uid, {
        id: uid,
        name: data.name || "Villager",
        avatar: data.avatar || "boy_alex",
        x: Number.isFinite(data.x) ? data.x : WORLD.spawnX,
        y: Number.isFinite(data.y) ? data.y : WORLD.spawnY,
        targetX: Number.isFinite(data.x) ? data.x : WORLD.spawnX,
        targetY: Number.isFinite(data.y) ? data.y : WORLD.spawnY,
        dir: data.dir || 0,
        frame: data.frame || 0,
        isMoving: Boolean(data.isMoving),
        onDisco: Boolean(data.onDisco),
        bubbleText: data.bubbleActive ? (data.bubbleText || "") : "",
        bubbleUntil: data.bubbleActive ? now + 5000 : 0,
      });
    }
  }

  for (const existingUid of Array.from(state.remotePlayers.keys())) {
    if (!seen.has(existingUid)) {
      state.remotePlayers.delete(existingUid);
    }
  }
}

window.addEventListener("beforeunload", () => {
  villageMp.leave();
});

entryForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const cleanName = (playerNameInput.value || "").trim().slice(0, 18) || "You";
  state.localPlayer.name = cleanName;
  state.localPlayer.avatar = state.selectedAvatar;

  updateHudBadgeAvatar(state.selectedAvatar);
  if (hudPlayerName) hudPlayerName.textContent = cleanName;

  try {
    localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify({ name: cleanName, avatar: state.selectedAvatar }));
  } catch {}

  const first = !state.entered;
  state.entered = true;
  entryModal.classList.add("hidden");
  startBackgroundMusic();

  if (!mpJoined) {
    mpJoined = true;
    villageMp
      .join(state.localPlayer, {
        onPlayersSnapshot: handleVillagePlayersSnapshot,
        onChatSnapshot: (list) => {
          if (list.length > 0) {
            chatHistory = list.slice(-40);
            renderChatHistory();
          }
        },
      })
      .catch((err) => {
        mpJoined = false;
        console.warn("[Village RTDB] Multiplayer join failed:", err.message);
      });
  } else {
    villageMp.syncLocal(state.localPlayer, true);
  }

  if (first) {
    const now = performance.now();
    nextGiftSpawnAt = now + 3000;
    cookieState.nextSpawnAt = now + 6000; // First Runaway Cookie bolts out soon after entry!
    sayLocalMessage("Merry Christmas! Explore all 7 new village zones! 🚂🛷🪩", false);
    spawnSparkles(state.localPlayer.x, state.localPlayer.y, ["🎄", "✨"]);
  }
});

// ============================================================================
// 14. LOOPING BACKGROUND MUSIC + LOCAL DANCE FLOOR MUSIC CONTROLLER
// ============================================================================
const BGM_STORAGE_KEY = "xmas_village_bgm_muted_v1";
let bgmMuted = false;
try {
  bgmMuted = localStorage.getItem(BGM_STORAGE_KEY) === "1";
} catch {}

function syncBgmUi() {
  if (!btnToggleBgm) return;
  btnToggleBgm.textContent = bgmMuted ? "🔇" : "🔊";
  btnToggleBgm.classList.toggle("active", !bgmMuted);
  btnToggleBgm.title = bgmMuted ? "Unmute Music" : "Mute Music";
}

function syncZoneAudio() {
  if (!state.entered || bgmMuted) {
    bgmAudio?.pause();
    discoAudio?.pause();
    return;
  }

  // Only plays the dance-floor track on THIS player's device when standing on the Disco floor
  if (state.localPlayer.onDisco && discoAudio) {
    bgmAudio?.pause();
    discoAudio.volume = 0.48;
    discoAudio.loop = true;
    if (discoAudio.paused) {
      discoAudio.play().catch(() => {});
    }
  } else if (bgmAudio) {
    discoAudio?.pause();
    bgmAudio.volume = 0.36;
    bgmAudio.loop = true;
    if (bgmAudio.paused) {
      bgmAudio.play().catch(() => {});
    }
  }
}

let discoAudioUnlocked = false;
function startBackgroundMusic() {
  if (discoAudio && !discoAudioUnlocked && !bgmMuted && !state.localPlayer.onDisco) {
    discoAudioUnlocked = true;
    // Prime discoAudio on user gesture so mobile browsers allow playback when stepping onto the dance floor
    discoAudio.volume = 0;
    discoAudio.play().then(() => {
      if (!state.localPlayer.onDisco) {
        discoAudio.pause();
        discoAudio.currentTime = 0;
      }
      discoAudio.volume = 0.48;
    }).catch(() => {
      discoAudioUnlocked = false;
    });

    if (bgmAudio && bgmAudio.paused) {
      bgmAudio.volume = 0.36;
      bgmAudio.loop = true;
      bgmAudio.play().catch(() => {});
    }
    return;
  }
  syncZoneAudio();
}

if (btnToggleBgm) {
  syncBgmUi();
  btnToggleBgm.addEventListener("click", () => {
    bgmMuted = !bgmMuted;
    try {
      localStorage.setItem(BGM_STORAGE_KEY, bgmMuted ? "1" : "0");
    } catch {}
    syncZoneAudio();
    syncBgmUi();
  });
}

playerBadgeBtn?.addEventListener("click", () => {
  playerNameInput.value = state.localPlayer.name;
  state.selectedAvatar = state.localPlayer.avatar;
  buildAvatarPicker();
  entryModal.classList.remove("hidden");
});

function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;
}

window.addEventListener("resize", resizeCanvas);

bakeCharacterSprites();
bakePropSprites();
buildGatherWorld();
loadSavedProfile();
buildAvatarPicker();
renderChatHistory();
resizeCanvas();

let prevTime = performance.now();
function gameLoop(now) {
  const dt = Math.min((now - prevTime) / 1000, 0.05);
  prevTime = now;

  updateTrainAndAttractions(dt, now);
  updatePlayer(dt, now);
  if (state.entered) {
    villageMp.syncLocal(state.localPlayer);
    const lerp = Math.min(1, dt * 12);
    let nearbyNames = [];
    state.remotePlayers.forEach((rp) => {
      rp.x += (rp.targetX - rp.x) * lerp;
      rp.y += (rp.targetY - rp.y) * lerp;
      if (Math.hypot(state.localPlayer.x - rp.x, state.localPlayer.y - rp.y) <= 140) {
        nearbyNames.push(rp.name);
      }
    });
    if (chatInput && document.activeElement !== chatInput) {
      chatInput.placeholder =
        nearbyNames.length > 0
          ? `💬 Near ${nearbyNames[0]} — say hi...`
          : "Say something...";
    }
  }
  updateNPCs(dt, now);
  updateSnowballsAndParticles(dt, now);
  renderWorld(now);

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
