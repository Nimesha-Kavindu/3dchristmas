// ============================================================================
// CHRISTMAS VILLAGE — Standalone 2D Gather.town-Style Winter Experience
// Modular local-first architecture (ready for Firebase Realtime Database sync)
// ============================================================================

const WORLD = {
  width: 2000,
  height: 1400,
  spawnX: 1000,
  spawnY: 735
};

const STORAGE_KEYS = {
  profile: "xmas_village_profile_v1",
  wishes: "xmas_village_wishes_v1",
  chat: "xmas_village_chat_v1"
};

const AVATARS = [
  { id: "santa",       label: "Santa",       emoji: "🎅", primary: "#dc2626", trim: "#ffffff" },
  { id: "elf",         label: "Elf",         emoji: "🧝", primary: "#16a34a", trim: "#fbbf24" },
  { id: "snowman",     label: "Snowman",     emoji: "⛄", primary: "#f8fafc", trim: "#ef4444" },
  { id: "reindeer",    label: "Reindeer",    emoji: "🦌", primary: "#92400e", trim: "#ef4444" },
  { id: "gingerbread", label: "Gingerbread", emoji: "🍪", primary: "#b45309", trim: "#ffffff" }
];

const DEFAULT_WISHES = [
  {
    author: "Holly",
    avatar: "🧝",
    date: "Dec 24",
    text: "Wishing everyone warm cocoa, peaceful nights, and a magical New Year! ✨"
  },
  {
    author: "Nick",
    avatar: "🎅",
    date: "Dec 24",
    text: "May joy and kindness fill every home around the world this Christmas! 🎄"
  },
  {
    author: "Noel",
    avatar: "⛄",
    date: "Dec 23",
    text: "Hoping for snowy mornings, laughter with family, and extra gingerbread cookies! 🍪"
  },
  {
    author: "Clara",
    avatar: "🦌",
    date: "Dec 23",
    text: "Sending love and bright stars to friends near and far. Merry Christmas! 🌟"
  },
  {
    author: "Pip",
    avatar: "🍪",
    date: "Dec 22",
    text: "Don't forget to check out Santa's AR Magic from his cabin in the northwest! 🎁"
  }
];

// ============================================================================
// 1. CENTRAL GAME & MULTIPLAYER-READY STATE
// ============================================================================
const state = {
  entered: false,
  selectedAvatar: "santa",
  localPlayer: {
    id: "local_" + Math.random().toString(36).slice(2, 9),
    name: "Traveler",
    avatar: "santa",
    x: WORLD.spawnX,
    y: WORLD.spawnY,
    vx: 0,
    vy: 0,
    speed: 225,
    radius: 16,
    facing: 1, // 1 = right, -1 = left
    walkPhase: 0,
    isMoving: false,
    bubbleText: "",
    bubbleUntil: 0
  },
  // Ready for Firebase Realtime Database (`players/{uid}` snapshots)
  remotePlayers: new Map(),
  camera: {
    x: WORLD.spawnX,
    y: WORLD.spawnY - 40
  },
  activeHotspot: null,
  minimapVisible: true,
  chatOpen: false,
  lastSyncAt: 0
};

// ============================================================================
// 2. WORLD GEOMETRY: CABINS, LANDMARKS, TREES, LAMPS, FENCES & COLLIDERS
// ============================================================================
const CABINS = [
  {
    id: "santa_cabin",
    title: "Santa's Workshop",
    x: 500,
    y: 330,
    w: 220,
    h: 135,
    roofColor: "#991b1b",
    wallColor: "#78350f",
    trimColor: "#fbbf24"
  },
  {
    id: "post_office",
    title: "North Pole Post",
    x: 1500,
    y: 330,
    w: 220,
    h: 135,
    roofColor: "#1e3a8a",
    wallColor: "#7c2d12",
    trimColor: "#f8fafc"
  },
  {
    id: "cocoa_inn",
    title: "Hot Cocoa Lodge",
    x: 470,
    y: 1030,
    w: 190,
    h: 120,
    roofColor: "#14532d",
    wallColor: "#713f12",
    trimColor: "#fde68a"
  },
  {
    id: "sweet_bakery",
    title: "Gingerbread Bakery",
    x: 1530,
    y: 1030,
    w: 190,
    h: 120,
    roofColor: "#7f1d1d",
    wallColor: "#78350f",
    trimColor: "#fbcfe8"
  }
];

const LANDMARKS = [
  {
    id: "wishing_tree",
    name: "Giant Wishing Tree",
    prompt: "Open Wishing Wall",
    icon: "🎄",
    x: 1000,
    y: 575,
    interactX: 1000,
    interactY: 625,
    radius: 115
  },
  {
    id: "santa_cabin",
    name: "Santa's Cabin",
    prompt: "Visit Santa's Cabin",
    icon: "🎅",
    x: 500,
    y: 410,
    interactX: 500,
    interactY: 438,
    radius: 95
  },
  {
    id: "post_office",
    name: "Christmas Post Office",
    prompt: "Enter Post Office",
    icon: "📮",
    x: 1500,
    y: 410,
    interactX: 1500,
    interactY: 438,
    radius: 95
  },
  {
    id: "bonfire",
    name: "Cozy Town Bonfire",
    prompt: "Warm Up by the Fire",
    icon: "🔥",
    x: 1000,
    y: 875,
    interactX: 1000,
    interactY: 875,
    radius: 95
  }
];

const STREET_LAMPS = [
  { x: 805, y: 560 }, { x: 1195, y: 560 },
  { x: 805, y: 860 }, { x: 1195, y: 860 },
  { x: 640, y: 465 }, { x: 1360, y: 465 },
  { x: 630, y: 955 }, { x: 1370, y: 955 },
  { x: 1000, y: 360 }, { x: 1000, y: 1090 }
];

const FENCES = [
  { x: 260, y: 465, w: 140, h: 16 },
  { x: 660, y: 465, w: 110, h: 16 },
  { x: 1290, y: 465, w: 110, h: 16 },
  { x: 1660, y: 465, w: 140, h: 16 },
  { x: 830, y: 1150, w: 130, h: 16 },
  { x: 1040, y: 1150, w: 130, h: 16 }
];

const DECO_SNOWMEN = [
  { x: 745, y: 690 },
  { x: 1265, y: 690 },
  { x: 355, y: 820 }
];

// Deterministic pine tree layout around the snowy perimeter & groves
const PINE_TREES = [];
(function populatePineTrees() {
  const spots = [
    // Northern forest border
    [140, 150, 1.2], [250, 190, 1.0], [360, 140, 1.25], [670, 175, 1.1],
    [810, 145, 1.2], [940, 185, 0.95], [1075, 165, 1.15], [1210, 145, 1.2],
    [1340, 180, 1.0], [1660, 150, 1.25], [1790, 185, 1.1], [1900, 155, 1.2],
    // Western & Eastern woods
    [130, 340, 1.15], [210, 490, 0.95], [140, 650, 1.25], [235, 780, 1.05],
    [145, 950, 1.2], [220, 1140, 1.1], [150, 1275, 1.25],
    [1860, 330, 1.2], [1780, 480, 1.0], [1875, 640, 1.2], [1820, 850, 1.1],
    [1880, 1020, 1.25], [1800, 1200, 1.1], [1890, 1300, 1.2],
    // Inner cozy groves
    [680, 600, 0.92], [1320, 600, 0.92], [690, 830, 0.95], [1310, 830, 0.95],
    [340, 1230, 1.15], [640, 1240, 1.1], [780, 1280, 1.2],
    [1220, 1280, 1.2], [1370, 1240, 1.1], [1680, 1245, 1.15]
  ];
  spots.forEach(([x, y, scale], idx) => {
    PINE_TREES.push({ x, y, scale, seed: idx * 17 + 5 });
  });
})();

// Build unified collision lists (AABBs + Circles)
const BOX_COLLIDERS = [];
const CIRCLE_COLLIDERS = [];

(function buildColliders() {
  CABINS.forEach((c) => {
    // Solid footprint covers upper/middle cabin body while leaving front doorstep approachable
    BOX_COLLIDERS.push({
      x: c.x - c.w / 2 + 8,
      y: c.y - c.h / 2 + 12,
      w: c.w - 16,
      h: c.h - 14
    });
  });

  FENCES.forEach((f) => {
    BOX_COLLIDERS.push({ x: f.x, y: f.y - f.h / 2, w: f.w, h: f.h });
  });

  // Giant Wishing Tree trunk & gift base
  CIRCLE_COLLIDERS.push({ x: 1000, y: 575, r: 42 });
  // Cozy Bonfire stone ring
  CIRCLE_COLLIDERS.push({ x: 1000, y: 875, r: 34 });

  PINE_TREES.forEach((t) => {
    CIRCLE_COLLIDERS.push({ x: t.x, y: t.y, r: 22 * t.scale });
  });

  STREET_LAMPS.forEach((l) => {
    CIRCLE_COLLIDERS.push({ x: l.x, y: l.y, r: 10 });
  });

  DECO_SNOWMEN.forEach((s) => {
    CIRCLE_COLLIDERS.push({ x: s.x, y: s.y, r: 16 });
  });
})();

// ============================================================================
// 3. FRIENDLY AUTONOMOUS LOCAL NPCs
// ============================================================================
const NPCS = [
  {
    id: "npc_barnaby",
    name: "Barnaby (Elf)",
    avatar: "elf",
    x: 915,
    y: 635,
    waypoints: [[915, 635], [1085, 635], [1065, 535], [935, 535]],
    wpIndex: 0,
    pauseTimer: 1.5,
    speed: 68,
    facing: 1,
    walkPhase: 0,
    isMoving: false,
    bubbleText: "",
    bubbleUntil: 0,
    lastGreetAt: 0,
    greetings: [
      "Pin a wish on the Giant Tree! 🌟",
      "Every ornament holds a Christmas wish!",
      "Merry Christmas, friend! 🎄"
    ]
  },
  {
    id: "npc_frosty",
    name: "Frosty",
    avatar: "snowman",
    x: 925,
    y: 910,
    waypoints: [[925, 910], [885, 845], [935, 810]],
    wpIndex: 0,
    pauseTimer: 2.2,
    speed: 52,
    facing: 1,
    walkPhase: 0,
    isMoving: false,
    bubbleText: "",
    bubbleUntil: 0,
    lastGreetAt: 0,
    greetings: [
      "Careful—don't stand TOO close to the fire! ⛄😂",
      "Nothing beats a snowy evening in the square!",
      "Stay cozy and warm! ❄️"
    ]
  },
  {
    id: "npc_rudolph",
    name: "Rudolph",
    avatar: "reindeer",
    x: 590,
    y: 470,
    waypoints: [[590, 470], [420, 475], [505, 520]],
    wpIndex: 0,
    pauseTimer: 1.0,
    speed: 82,
    facing: -1,
    walkPhase: 0,
    isMoving: false,
    bubbleText: "",
    bubbleUntil: 0,
    lastGreetAt: 0,
    greetings: [
      "Step inside Santa's Cabin to try 3D AR Magic! ✨",
      "My nose is extra bright tonight! 🔴",
      "Ready for Christmas Eve flight! 🛷"
    ]
  },
  {
    id: "npc_pip",
    name: "Pip",
    avatar: "gingerbread",
    x: 1430,
    y: 475,
    waypoints: [[1430, 475], [1575, 475], [1500, 525]],
    wpIndex: 0,
    pauseTimer: 1.8,
    speed: 74,
    facing: 1,
    walkPhase: 0,
    isMoving: false,
    bubbleText: "",
    bubbleUntil: 0,
    lastGreetAt: 0,
    greetings: [
      "Send a holiday card at the Post Office! 💌",
      "Freshly baked and full of holiday cheer! 🍪",
      "Happy Holidays to you! 🎁"
    ]
  }
];

// ============================================================================
// 4. DOM REFERENCES
// ============================================================================
const canvas = document.getElementById("village-canvas");
const ctx = canvas.getContext("2d");
const minimapPanel = document.getElementById("minimap-panel");
const minimapCanvas = document.getElementById("minimap-canvas");
const minimapCtx = minimapCanvas.getContext("2d");
const playerCoordsEl = document.getElementById("player-coords");

const hudAvatarIcon = document.getElementById("hud-avatar-icon");
const hudPlayerName = document.getElementById("hud-player-name");
const playerBadgeBtn = document.getElementById("player-badge-btn");
const btnToggleMinimap = document.getElementById("btn-toggle-minimap");

const interactWrap = document.getElementById("interact-prompt-wrap");
const btnInteract = document.getElementById("btn-interact");
const interactIcon = document.getElementById("interact-icon");
const interactLabel = document.getElementById("interact-label");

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
// 5. OFFSCREEN GROUND BUFFER (PRE-RENDERED SNOW, PLAZA, PATHS & POND)
// ============================================================================
const groundBuffer = document.createElement("canvas");
groundBuffer.width = WORLD.width;
groundBuffer.height = WORLD.height;

function buildStaticGroundBuffer() {
  const g = groundBuffer.getContext("2d");

  // Soft winter twilight snow base
  const bgGrad = g.createRadialGradient(1000, 700, 120, 1000, 700, 1250);
  bgGrad.addColorStop(0, "#dbeafe");
  bgGrad.addColorStop(0.55, "#bfdbfe");
  bgGrad.addColorStop(1, "#93c5fd");
  g.fillStyle = bgGrad;
  g.fillRect(0, 0, WORLD.width, WORLD.height);

  // Subtle organic snowdrifts
  g.fillStyle = "rgba(255, 255, 255, 0.42)";
  for (let i = 0; i < 45; i++) {
    const sx = ((i * 293) % 1880) + 60;
    const sy = ((i * 197) % 1280) + 60;
    const rx = 70 + (i % 5) * 26;
    const ry = 28 + (i % 4) * 12;
    g.beginPath();
    g.ellipse(sx, sy, rx, ry, 0, 0, Math.PI * 2);
    g.fill();
  }

  // Frozen Skating Pond (East side)
  g.save();
  g.translate(1620, 735);
  g.fillStyle = "#7dd3fc";
  g.strokeStyle = "#e0f2fe";
  g.lineWidth = 10;
  g.beginPath();
  g.ellipse(0, 0, 135, 88, -0.12, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  // Ice shine streaks
  g.strokeStyle = "rgba(255, 255, 255, 0.58)";
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(-65, -20);
  g.lineTo(45, -42);
  g.moveTo(-40, 28);
  g.lineTo(65, 8);
  g.stroke();
  g.restore();

  // Helper: Draw wooden plank path between two points
  function drawWoodenPath(x1, y1, x2, y2, width = 66) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx);

    g.save();
    g.translate(x1, y1);
    g.rotate(angle);

    // Warm path border in snow
    g.fillStyle = "#78350f";
    g.fillRect(0, -width / 2, dist, width);

    // Individual wooden planks
    const step = 18;
    for (let px = 2; px < dist - 4; px += step) {
      g.fillStyle = (Math.floor(px / step) % 2 === 0) ? "#92400e" : "#a16207";
      g.fillRect(px, -width / 2 + 4, step - 3, width - 8);
    }

    // Snowy edges along path
    g.fillStyle = "rgba(248, 250, 252, 0.65)";
    g.fillRect(0, -width / 2 - 3, dist, 5);
    g.fillRect(0, width / 2 - 2, dist, 5);
    g.restore();
  }

  // Paths radiating from Center Plaza to all 4 Cabins + Pond
  drawWoodenPath(1000, 720, 500, 425, 64);   // To Santa's Cabin
  drawWoodenPath(1000, 720, 1500, 425, 64);  // To Post Office
  drawWoodenPath(1000, 760, 470, 1020, 58);  // To Cocoa Lodge
  drawWoodenPath(1000, 760, 1530, 1020, 58); // To Bakery
  drawWoodenPath(1000, 735, 1480, 735, 52);  // To Skating Pond
  drawWoodenPath(1000, 420, 1000, 1140, 62); // North-South Main Avenue

  // Central Cobblestone Town Square
  const cx = 1000;
  const cy = 735;
  const rPlaza = 235;

  const stoneGrad = g.createRadialGradient(cx, cy, 30, cx, cy, rPlaza);
  stoneGrad.addColorStop(0, "#64748b");
  stoneGrad.addColorStop(0.85, "#475569");
  stoneGrad.addColorStop(1, "#334155");
  g.fillStyle = stoneGrad;
  g.beginPath();
  g.arc(cx, cy, rPlaza, 0, Math.PI * 2);
  g.fill();

  // Concentric cobblestone rings
  g.strokeStyle = "rgba(226, 232, 240, 0.24)";
  g.lineWidth = 2;
  for (let r = 45; r < rPlaza; r += 28) {
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.stroke();
  }

  // Snow-dusted outer stone rim
  g.strokeStyle = "#f1f5f9";
  g.lineWidth = 8;
  g.beginPath();
  g.arc(cx, cy, rPlaza + 2, 0, Math.PI * 2);
  g.stroke();
}

// ============================================================================
// 6. CUSTOM 2D AVATAR & PROP SPRITE RENDERERS
// ============================================================================
function drawCharacterSprite(c, avatarId, x, y, scale = 1, walkPhase = 0, isMoving = false, facing = 1) {
  const bob = isMoving ? Math.abs(Math.sin(walkPhase)) * 5 : Math.sin(performance.now() * 0.003 + x) * 1.4;
  const tilt = isMoving ? Math.sin(walkPhase) * 0.09 : 0;

  c.save();
  c.translate(x, y);
  c.scale(scale, scale);

  // Soft ground shadow
  c.fillStyle = "rgba(15, 23, 42, 0.30)";
  c.beginPath();
  c.ellipse(0, 3, 15, 7, 0, 0, Math.PI * 2);
  c.fill();

  c.translate(0, -bob);
  c.rotate(tilt);
  c.scale(facing, 1);

  if (avatarId === "santa") {
    // Coat
    c.fillStyle = "#dc2626";
    c.beginPath();
    c.arc(0, -14, 14, 0, Math.PI * 2);
    c.fill();
    // White fur trim & belt
    c.fillStyle = "#ffffff";
    c.fillRect(-13, -6, 26, 4);
    c.fillRect(-3, -24, 6, 18);
    c.fillStyle = "#1e293b";
    c.fillRect(-13, -14, 26, 4);
    c.fillStyle = "#fbbf24";
    c.fillRect(-3, -15, 6, 6);
    // Head
    c.fillStyle = "#fed7aa";
    c.beginPath();
    c.arc(0, -30, 11, 0, Math.PI * 2);
    c.fill();
    // Fluffy Beard
    c.fillStyle = "#ffffff";
    c.beginPath();
    c.arc(0, -25, 10, 0, Math.PI);
    c.fill();
    // Eyes & Rosy Nose
    c.fillStyle = "#0f172a";
    c.fillRect(-4, -33, 2.5, 2.5);
    c.fillRect(3, -33, 2.5, 2.5);
    c.fillStyle = "#ef4444";
    c.beginPath();
    c.arc(1, -29, 2.4, 0, Math.PI * 2);
    c.fill();
    // Santa Hat
    c.fillStyle = "#dc2626";
    c.beginPath();
    c.moveTo(-12, -35);
    c.lineTo(12, -35);
    c.lineTo(-4, -50);
    c.closePath();
    c.fill();
    c.fillStyle = "#ffffff";
    c.fillRect(-12, -37, 24, 5);
    c.beginPath();
    c.arc(-4, -50, 4, 0, Math.PI * 2);
    c.fill();
  } else if (avatarId === "elf") {
    // Green tunic
    c.fillStyle = "#16a34a";
    c.beginPath();
    c.arc(0, -13, 13, 0, Math.PI * 2);
    c.fill();
    // Gold collar & belt
    c.fillStyle = "#fbbf24";
    c.fillRect(-12, -13, 24, 3.5);
    // Pointed Ears & Head
    c.fillStyle = "#fed7aa";
    c.beginPath();
    c.moveTo(-15, -30);
    c.lineTo(-9, -34);
    c.lineTo(-9, -26);
    c.moveTo(15, -30);
    c.lineTo(9, -34);
    c.lineTo(9, -26);
    c.fill();
    c.beginPath();
    c.arc(0, -29, 10.5, 0, Math.PI * 2);
    c.fill();
    // Eyes & smile
    c.fillStyle = "#0f172a";
    c.fillRect(-4, -31, 2.5, 2.5);
    c.fillRect(3, -31, 2.5, 2.5);
    c.fillStyle = "#f43f5e";
    c.beginPath();
    c.arc(-6, -27, 2, 0, Math.PI * 2);
    c.arc(6, -27, 2, 0, Math.PI * 2);
    c.fill();
    // Elf Hat + Jingle Bell
    c.fillStyle = "#15803d";
    c.beginPath();
    c.moveTo(-11, -35);
    c.lineTo(11, -35);
    c.lineTo(5, -51);
    c.closePath();
    c.fill();
    c.fillStyle = "#dc2626";
    c.fillRect(-11, -37, 22, 4);
    c.fillStyle = "#fbbf24";
    c.beginPath();
    c.arc(5, -51, 3.8, 0, Math.PI * 2);
    c.fill();
  } else if (avatarId === "snowman") {
    // 2 snow spheres
    c.fillStyle = "#f8fafc";
    c.strokeStyle = "#cbd5e1";
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(0, -13, 13.5, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.beginPath();
    c.arc(0, -31, 10.5, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    // Red Scarf
    c.fillStyle = "#ef4444";
    c.fillRect(-10, -23, 20, 4.5);
    c.fillRect(3, -21, 4.5, 10);
    // Coal buttons & eyes
    c.fillStyle = "#0f172a";
    c.beginPath();
    c.arc(0, -14, 1.8, 0, Math.PI * 2);
    c.arc(0, -8, 1.8, 0, Math.PI * 2);
    c.fill();
    c.fillRect(-4, -34, 2.5, 2.5);
    c.fillRect(3, -34, 2.5, 2.5);
    // Carrot Nose
    c.fillStyle = "#f97316";
    c.beginPath();
    c.moveTo(1, -31);
    c.lineTo(11, -29.5);
    c.lineTo(1, -28);
    c.closePath();
    c.fill();
    // Top Hat
    c.fillStyle = "#1e293b";
    c.fillRect(-11, -41, 22, 3);
    c.fillRect(-7.5, -51, 15, 10);
    c.fillStyle = "#dc2626";
    c.fillRect(-7.5, -43.5, 15, 2.5);
  } else if (avatarId === "reindeer") {
    // Brown body + cream belly
    c.fillStyle = "#92400e";
    c.beginPath();
    c.arc(0, -13, 13, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#fde68a";
    c.beginPath();
    c.arc(0, -11, 7.5, 0, Math.PI * 2);
    c.fill();
    // Red Bell Collar
    c.fillStyle = "#dc2626";
    c.fillRect(-10, -22, 20, 3.5);
    c.fillStyle = "#fbbf24";
    c.beginPath();
    c.arc(0, -20, 3, 0, Math.PI * 2);
    c.fill();
    // Antlers
    c.strokeStyle = "#d97706";
    c.lineWidth = 2.6;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(-5, -38); c.lineTo(-11, -49); c.moveTo(-8, -44); c.lineTo(-13, -43);
    c.moveTo(5, -38);  c.lineTo(11, -49);  c.moveTo(8, -44);  c.lineTo(13, -43);
    c.stroke();
    // Head & Glowing Red Nose
    c.fillStyle = "#a16207";
    c.beginPath();
    c.arc(0, -30, 10.5, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#0f172a";
    c.fillRect(-4, -32, 2.5, 2.5);
    c.fillRect(3, -32, 2.5, 2.5);
    c.fillStyle = "#ef4444";
    c.shadowColor = "#ef4444";
    c.shadowBlur = 8;
    c.beginPath();
    c.arc(2, -27.5, 3.5, 0, Math.PI * 2);
    c.fill();
    c.shadowBlur = 0;
  } else {
    // Gingerbread
    c.fillStyle = "#b45309";
    c.beginPath();
    c.arc(0, -13, 13, 0, Math.PI * 2);
    c.arc(0, -30, 11, 0, Math.PI * 2);
    c.fill();
    // White Icing Trim & Buttons
    c.strokeStyle = "#ffffff";
    c.lineWidth = 2.2;
    c.beginPath();
    c.arc(0, -30, 9, -2.3, -0.8);
    c.stroke();
    c.fillStyle = "#22c55e";
    c.beginPath();
    c.arc(0, -15, 2.4, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#ef4444";
    c.beginPath();
    c.arc(0, -9, 2.4, 0, Math.PI * 2);
    c.fill();
    // Eyes & Icing Smile
    c.fillStyle = "#ffffff";
    c.beginPath();
    c.arc(-3.5, -32, 2, 0, Math.PI * 2);
    c.arc(3.5, -32, 2, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.arc(0, -28, 4.5, 0.2, Math.PI - 0.2);
    c.stroke();
  }

  c.restore();
}

function drawNameTagAndBubble(c, entity, isLocal, now) {
  const { x, y, name } = entity;

  // Name Tag underneath character
  c.save();
  c.font = "700 11px system-ui, -apple-system, sans-serif";
  const textW = c.measureText(name).width;
  const padX = 8;
  const boxW = textW + padX * 2;
  const boxH = 19;

  c.fillStyle = isLocal ? "rgba(15, 23, 42, 0.86)" : "rgba(15, 23, 42, 0.68)";
  c.strokeStyle = isLocal ? "rgba(251, 191, 36, 0.75)" : "rgba(255, 255, 255, 0.22)";
  c.lineWidth = 1.2;
  c.beginPath();
  c.roundRect(x - boxW / 2, y + 8, boxW, boxH, 9);
  c.fill();
  c.stroke();

  c.fillStyle = isLocal ? "#fde68a" : "#f1f5f9";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(name, x, y + 17.5);

  // Floating Speech Bubble above character (5 seconds)
  if (entity.bubbleText && now < entity.bubbleUntil) {
    const remaining = entity.bubbleUntil - now;
    const alpha = remaining < 500 ? remaining / 500 : 1;
    c.globalAlpha = alpha;

    c.font = "600 12px system-ui, -apple-system, sans-serif";
    const msg = entity.bubbleText;
    const msgW = Math.min(220, c.measureText(msg).width + 20);
    const bubbleY = y - 68;

    c.fillStyle = "rgba(255, 255, 255, 0.96)";
    c.strokeStyle = "#fbbf24";
    c.lineWidth = 1.6;
    c.beginPath();
    c.roundRect(x - msgW / 2, bubbleY - 26, msgW, 26, 11);
    c.fill();
    c.stroke();

    // Pointer triangle
    c.beginPath();
    c.moveTo(x - 5, bubbleY);
    c.lineTo(x + 5, bubbleY);
    c.lineTo(x, bubbleY + 6);
    c.closePath();
    c.fill();

    c.fillStyle = "#0f172a";
    c.fillText(msg, x, bubbleY - 13, msgW - 14);
  }
  c.restore();
}

// ============================================================================
// 7. WORLD OBJECT RENDERERS (PINE TREES, WISHING TREE, CABINS, BONFIRE, LAMPS)
// ============================================================================
function drawPineTree(c, tree, time) {
  const { x, y, scale, seed } = tree;
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);

  // Shadow
  c.fillStyle = "rgba(15, 23, 42, 0.24)";
  c.beginPath();
  c.ellipse(0, 4, 28, 11, 0, 0, Math.PI * 2);
  c.fill();

  // Trunk
  c.fillStyle = "#5c2d16";
  c.fillRect(-6, -12, 12, 16);

  // 3 snowy pine tiers
  const tiers = [
    { baseY: -8,  topY: -44, w: 34, color: "#14532d" },
    { baseY: -28, topY: -64, w: 27, color: "#166534" },
    { baseY: -48, topY: -82, w: 19, color: "#15803d" }
  ];
  tiers.forEach((t) => {
    c.fillStyle = t.color;
    c.beginPath();
    c.moveTo(-t.w, t.baseY);
    c.lineTo(t.w, t.baseY);
    c.lineTo(0, t.topY);
    c.closePath();
    c.fill();

    // Snow cap on bough tips
    c.fillStyle = "#f1f5f9";
    c.beginPath();
    c.moveTo(-t.w * 0.92, t.baseY);
    c.quadraticCurveTo(0, t.baseY - 7, t.w * 0.92, t.baseY);
    c.lineTo(t.w * 0.72, t.baseY - 5);
    c.quadraticCurveTo(0, t.baseY - 10, -t.w * 0.72, t.baseY - 5);
    c.closePath();
    c.fill();
  });

  // Twinkling fairy lights
  const bulbColors = ["#fbbf24", "#ef4444", "#38bdf8", "#4ade80"];
  for (let i = 0; i < 6; i++) {
    const blink = 0.55 + 0.45 * Math.sin(time * 0.004 + seed + i * 1.4);
    c.globalAlpha = blink;
    c.fillStyle = bulbColors[(i + seed) % bulbColors.length];
    const bx = Math.sin(i * 2.1 + seed) * (18 - i * 2.2);
    const by = -16 - i * 10;
    c.beginPath();
    c.arc(bx, by, 2.5, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

function drawGiantWishingTree(c, time, isNear) {
  const x = 1000;
  const y = 575;
  c.save();
  c.translate(x, y);

  // Proximity golden highlight ring on ground
  if (isNear) {
    const pulse = 1 + Math.sin(time * 0.006) * 0.06;
    c.strokeStyle = "rgba(251, 191, 36, 0.85)";
    c.lineWidth = 3.5;
    c.beginPath();
    c.ellipse(0, 12, 72 * pulse, 34 * pulse, 0, 0, Math.PI * 2);
    c.stroke();
  }

  // Warm ambient ground halo
  const halo = c.createRadialGradient(0, 6, 10, 0, 6, 95);
  halo.addColorStop(0, "rgba(251, 191, 36, 0.28)");
  halo.addColorStop(1, "rgba(251, 191, 36, 0)");
  c.fillStyle = halo;
  c.beginPath();
  c.arc(0, 6, 95, 0, Math.PI * 2);
  c.fill();

  // Trunk
  c.fillStyle = "#5c2d16";
  c.fillRect(-12, -20, 24, 28);

  // Gift boxes around the trunk
  const gifts = [
    [-26, 2, 16, 13, "#dc2626", "#fbbf24"],
    [14, 4, 15, 12, "#2563eb", "#f8fafc"],
    [-6, 8, 14, 11, "#16a34a", "#ef4444"]
  ];
  gifts.forEach(([gx, gy, gw, gh, col, rib]) => {
    c.fillStyle = col;
    c.fillRect(gx, gy - gh, gw, gh);
    c.fillStyle = rib;
    c.fillRect(gx + gw / 2 - 1.5, gy - gh, 3, gh);
    c.fillRect(gx, gy - gh / 2 - 1.5, gw, 3);
  });

  // Grand 4-tier evergreen canopy
  const tiers = [
    { baseY: -12, topY: -75,  w: 68, col: "#14532d" },
    { baseY: -50, topY: -112, w: 54, col: "#166534" },
    { baseY: -88, topY: -146, w: 40, col: "#15803d" },
    { baseY: -122, topY: -176, w: 26, col: "#16a34a" }
  ];
  tiers.forEach((t) => {
    c.fillStyle = t.col;
    c.beginPath();
    c.moveTo(-t.w, t.baseY);
    c.lineTo(t.w, t.baseY);
    c.lineTo(0, t.topY);
    c.closePath();
    c.fill();
  });

  // Golden tinsel garland spirals & pinned wish tags
  c.strokeStyle = "rgba(251, 191, 36, 0.78)";
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(-52, -26); c.quadraticCurveTo(0, -14, 46, -38);
  c.moveTo(-40, -68); c.quadraticCurveTo(0, -56, 35, -80);
  c.moveTo(-26, -108); c.quadraticCurveTo(0, -98, 22, -118);
  c.stroke();

  // Glowing ornaments & wish notes
  const orbs = [
    [-36, -28, "#ef4444"], [28, -32, "#38bdf8"], [0, -48, "#fbbf24"],
    [-25, -72, "#f472b6"], [22, -78, "#4ade80"], [-12, -112, "#fbbf24"],
    [14, -124, "#ef4444"], [0, -146, "#38bdf8"]
  ];
  orbs.forEach(([ox, oy, col], idx) => {
    const glow = 0.65 + 0.35 * Math.sin(time * 0.005 + idx);
    c.globalAlpha = glow;
    c.fillStyle = col;
    c.beginPath();
    c.arc(ox, oy, 4.2, 0, Math.PI * 2);
    c.fill();
  });
  c.globalAlpha = 1;

  // Radiant Bethlehem Star Topper
  c.save();
  c.translate(0, -182);
  c.shadowColor = "#fbbf24";
  c.shadowBlur = 18;
  c.fillStyle = "#fde047";
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 15 : 6.5;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    if (i === 0) c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  c.closePath();
  c.fill();
  c.restore();

  c.restore();
}

function drawCabin(c, cabin, time, isNear) {
  const { x, y, w, h, roofColor, wallColor, trimColor, title, id } = cabin;
  c.save();
  c.translate(x, y);

  // Ground shadow
  c.fillStyle = "rgba(15, 23, 42, 0.32)";
  c.beginPath();
  c.ellipse(0, h / 2 + 8, w * 0.54, 24, 0, 0, Math.PI * 2);
  c.fill();

  // Warm window light spill on snow in front
  const spill = c.createRadialGradient(0, h / 2 + 24, 6, 0, h / 2 + 24, 78);
  spill.addColorStop(0, "rgba(251, 191, 36, 0.28)");
  spill.addColorStop(1, "rgba(251, 191, 36, 0)");
  c.fillStyle = spill;
  c.beginPath();
  c.arc(0, h / 2 + 24, 78, 0, Math.PI * 2);
  c.fill();

  if (isNear) {
    c.strokeStyle = "rgba(251, 191, 36, 0.85)";
    c.lineWidth = 3;
    c.beginPath();
    c.ellipse(0, h / 2 + 26, 42, 18, 0, 0, Math.PI * 2);
    c.stroke();
  }

  // Chimney + gentle smoke puffs
  c.fillStyle = "#475569";
  c.fillRect(w * 0.24, -h / 2 - 42, 24, 34);
  c.fillStyle = "#f8fafc";
  c.fillRect(w * 0.24 - 2, -h / 2 - 45, 28, 6);
  for (let p = 0; p < 3; p++) {
    const phase = ((time * 0.0006 + p * 0.33) % 1);
    c.fillStyle = `rgba(226, 232, 240, ${(1 - phase) * 0.45})`;
    c.beginPath();
    c.arc(w * 0.24 + 12 + Math.sin(phase * 5) * 8, -h / 2 - 48 - phase * 36, 6 + phase * 9, 0, Math.PI * 2);
    c.fill();
  }

  // Log Cabin Walls
  c.fillStyle = wallColor;
  c.fillRect(-w / 2, -h / 2, w, h);
  c.strokeStyle = "rgba(0, 0, 0, 0.22)";
  c.lineWidth = 2;
  for (let ly = -h / 2 + 14; ly < h / 2; ly += 14) {
    c.beginPath();
    c.moveTo(-w / 2, ly);
    c.lineTo(w / 2, ly);
    c.stroke();
  }

  // Arched Wooden Door + Holiday Wreath
  c.fillStyle = "#451a03";
  c.beginPath();
  c.roundRect(-20, h / 2 - 52, 40, 52, [16, 16, 0, 0]);
  c.fill();
  c.strokeStyle = trimColor;
  c.lineWidth = 2.5;
  c.stroke();

  // Wreath on door
  c.strokeStyle = "#16a34a";
  c.lineWidth = 5;
  c.beginPath();
  c.arc(0, h / 2 - 30, 8, 0, Math.PI * 2);
  c.stroke();
  c.fillStyle = "#dc2626";
  c.beginPath();
  c.arc(0, h / 2 - 38, 3, 0, Math.PI * 2);
  c.fill();

  // Warm Glowing Windows (Left & Right)
  [-w * 0.30, w * 0.30].forEach((wx) => {
    c.fillStyle = "#fef08a";
    c.shadowColor = "#fbbf24";
    c.shadowBlur = 12;
    c.fillRect(wx - 18, h / 2 - 44, 36, 28);
    c.shadowBlur = 0;
    c.strokeStyle = "#451a03";
    c.lineWidth = 3;
    c.strokeRect(wx - 18, h / 2 - 44, 36, 28);
    c.beginPath();
    c.moveTo(wx, h / 2 - 44); c.lineTo(wx, h / 2 - 16);
    c.moveTo(wx - 18, h / 2 - 30); c.lineTo(wx + 18, h / 2 - 30);
    c.stroke();
  });

  // Snow-covered Pitched Roof
  c.fillStyle = roofColor;
  c.beginPath();
  c.moveTo(-w / 2 - 16, -h / 2 + 8);
  c.lineTo(w / 2 + 16, -h / 2 + 8);
  c.lineTo(0, -h / 2 - 52);
  c.closePath();
  c.fill();

  // Thick snowy roof trim
  c.strokeStyle = "#f8fafc";
  c.lineWidth = 7;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(-w / 2 - 16, -h / 2 + 8);
  c.lineTo(0, -h / 2 - 52);
  c.lineTo(w / 2 + 16, -h / 2 + 8);
  c.stroke();

  // Eave string lights
  const lightCols = ["#ef4444", "#fbbf24", "#22c55e", "#38bdf8"];
  let idx = 0;
  for (let lx = -w / 2 - 8; lx <= w / 2 + 8; lx += 18) {
    c.fillStyle = lightCols[(idx++) % lightCols.length];
    c.beginPath();
    c.arc(lx, -h / 2 + 11, 3, 0, Math.PI * 2);
    c.fill();
  }

  // Postbox prop outside Post Office
  if (id === "post_office") {
    c.fillStyle = "#dc2626";
    c.beginPath();
    c.roundRect(46, h / 2 - 16, 20, 28, [8, 8, 2, 2]);
    c.fill();
    c.fillStyle = "#f8fafc";
    c.fillRect(50, h / 2 - 10, 12, 4);
  }

  // Cabin Signboard
  c.font = "800 11px system-ui, sans-serif";
  const signW = c.measureText(title).width + 18;
  c.fillStyle = "rgba(15, 23, 42, 0.84)";
  c.strokeStyle = "rgba(251, 191, 36, 0.6)";
  c.lineWidth = 1.2;
  c.beginPath();
  c.roundRect(-signW / 2, -h / 2 - 22, signW, 20, 7);
  c.fill();
  c.stroke();
  c.fillStyle = "#fde68a";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(title, 0, -h / 2 - 12);

  c.restore();
}

function drawBonfire(c, time, isNear) {
  const x = 1000;
  const y = 875;
  c.save();
  c.translate(x, y);

  // Flickering warm firelight pool
  const flicker = 115 + Math.sin(time * 0.015) * 10;
  const glow = c.createRadialGradient(0, 0, 8, 0, 0, flicker);
  glow.addColorStop(0, "rgba(251, 146, 60, 0.48)");
  glow.addColorStop(0.5, "rgba(245, 158, 11, 0.18)");
  glow.addColorStop(1, "rgba(245, 158, 11, 0)");
  c.fillStyle = glow;
  c.beginPath();
  c.arc(0, 0, flicker, 0, Math.PI * 2);
  c.fill();

  if (isNear) {
    c.strokeStyle = "rgba(251, 191, 36, 0.85)";
    c.lineWidth = 2.8;
    c.beginPath();
    c.ellipse(0, 4, 48, 22, 0, 0, Math.PI * 2);
    c.stroke();
  }

  // Cozy wooden log benches left & right
  c.fillStyle = "#78350f";
  c.beginPath();
  c.roundRect(-68, -18, 14, 38, 5);
  c.roundRect(54, -18, 14, 38, 5);
  c.fill();

  // Stone ring & crossed logs
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5;
    c.fillStyle = i % 2 === 0 ? "#64748b" : "#94a3b8";
    c.beginPath();
    c.arc(Math.cos(a) * 24, Math.sin(a) * 12 + 4, 6, 0, Math.PI * 2);
    c.fill();
  }
  c.strokeStyle = "#451a03";
  c.lineWidth = 7;
  c.beginPath();
  c.moveTo(-16, 6); c.lineTo(16, -2);
  c.moveTo(-14, -3); c.lineTo(15, 7);
  c.stroke();

  // Crackling layered flames
  const tongues = [
    { col: "#ea580c", w: 18, h: 34, speed: 0.012 },
    { col: "#f59e0b", w: 13, h: 26, speed: 0.016 },
    { col: "#fef08a", w: 7,  h: 16, speed: 0.021 }
  ];
  tongues.forEach((f, idx) => {
    const sway = Math.sin(time * f.speed + idx) * 4;
    const stretch = Math.cos(time * f.speed * 1.3) * 4;
    c.fillStyle = f.col;
    c.beginPath();
    c.moveTo(-f.w, 2);
    c.quadraticCurveTo(sway, -f.h - stretch, f.w, 2);
    c.closePath();
    c.fill();
  });

  c.restore();
}

function drawStreetLamp(c, lamp) {
  c.save();
  c.translate(lamp.x, lamp.y);

  // Golden snow glow
  const g = c.createRadialGradient(0, -10, 4, 0, 0, 56);
  g.addColorStop(0, "rgba(253, 224, 71, 0.34)");
  g.addColorStop(1, "rgba(253, 224, 71, 0)");
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, 0, 56, 0, Math.PI * 2);
  c.fill();

  // Iron post
  c.fillStyle = "#1e293b";
  c.fillRect(-3, -48, 6, 50);
  c.beginPath();
  c.ellipse(0, 2, 8, 4, 0, 0, Math.PI * 2);
  c.fill();

  // Warm lantern head
  c.fillStyle = "#fef08a";
  c.shadowColor = "#fbbf24";
  c.shadowBlur = 10;
  c.beginPath();
  c.arc(0, -52, 7, 0, Math.PI * 2);
  c.fill();
  c.shadowBlur = 0;

  c.fillStyle = "#0f172a";
  c.beginPath();
  c.moveTo(-9, -56);
  c.lineTo(9, -56);
  c.lineTo(0, -64);
  c.closePath();
  c.fill();
  c.restore();
}

function drawFence(c, f) {
  c.save();
  c.fillStyle = "#78350f";
  c.fillRect(f.x, f.y - 12, f.w, 5);
  c.fillRect(f.x, f.y - 4, f.w, 5);
  for (let px = f.x + 4; px < f.x + f.w - 4; px += 18) {
    c.fillStyle = "#92400e";
    c.fillRect(px, f.y - 18, 7, 22);
    c.fillStyle = "#f8fafc";
    c.fillRect(px - 1, f.y - 20, 9, 3);
  }
  c.restore();
}

// ============================================================================
// 8. SNOWFALL & FLOATING SPARKLE / EMOTE PARTICLES
// ============================================================================
const snowflakes = Array.from({ length: 110 }, () => ({
  x: Math.random() * 1600,
  y: Math.random() * 1000,
  r: Math.random() * 2.3 + 1.0,
  vy: Math.random() * 28 + 20,
  vx: (Math.random() - 0.5) * 16
}));

const fxParticles = [];

function spawnWarmthSparkles(wx, wy, symbols = ["✨", "💛", "🔥", "❄️"]) {
  for (let i = 0; i < 9; i++) {
    const a = (Math.PI * 2 * i) / 9 + Math.random() * 0.4;
    fxParticles.push({
      x: wx + (Math.random() - 0.5) * 24,
      y: wy - 20,
      vx: Math.cos(a) * (18 + Math.random() * 22),
      vy: -36 - Math.random() * 30,
      life: 1.0,
      text: symbols[i % symbols.length]
    });
  }
}

// ============================================================================
// 9. INPUT HANDLING (KEYBOARD WASD/ARROWS + TOUCH VIRTUAL JOYSTICK)
// ============================================================================
const keysDown = new Set();
const joystickInput = { x: 0, y: 0, active: false, pointerId: null };

function isTypingInField() {
  const el = document.activeElement;
  if (!el) return false;
  const tag = el.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || el.isContentEditable;
}

window.addEventListener("keydown", (e) => {
  if (isTypingInField()) return;
  const k = e.key.toLowerCase();
  if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) {
    keysDown.add(k);
    e.preventDefault();
  } else if (k === "e" && state.entered && !isAnyModalOpen()) {
    triggerActiveHotspot();
  } else if (k === "escape") {
    closeAllModals();
  }
});

window.addEventListener("keyup", (e) => {
  keysDown.delete(e.key.toLowerCase());
});

window.addEventListener("blur", () => keysDown.clear());

// Virtual Joystick Pointer Handling
const JOY_MAX_R = 36;

function updateJoystickFromPointer(clientX, clientY) {
  const rect = joystickBase.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  let dx = clientX - cx;
  let dy = clientY - cy;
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
  if (!joystickInput.active || e.pointerId !== joystickInput.pointerId) return;
  updateJoystickFromPointer(e.clientX, e.clientY);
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
// 10. COLLISION DETECTION & MODULAR UPDATE FUNCTIONS
// ============================================================================
function collidesAt(nx, ny, radius) {
  if (nx < 42 || nx > WORLD.width - 42 || ny < 55 || ny > WORLD.height - 42) {
    return true;
  }
  for (const b of BOX_COLLIDERS) {
    const closestX = Math.max(b.x, Math.min(nx, b.x + b.w));
    const closestY = Math.max(b.y, Math.min(ny, b.y + b.h));
    const dx = nx - closestX;
    const dy = ny - closestY;
    if (dx * dx + dy * dy < radius * radius) return true;
  }
  for (const c of CIRCLE_COLLIDERS) {
    const dx = nx - c.x;
    const dy = ny - c.y;
    const minDist = radius + c.r;
    if (dx * dx + dy * dy < minDist * minDist) return true;
  }
  return false;
}

export function updatePlayer(dt, now) {
  const p = state.localPlayer;

  if (!state.entered || isAnyModalOpen()) {
    p.isMoving = false;
    return;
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

  const mag = Math.hypot(ix, iy);
  if (mag > 0.04) {
    const norm = Math.min(1, mag);
    const vx = (ix / mag) * p.speed * norm;
    const vy = (iy / mag) * p.speed * norm;

    // Axis-separated collision check for smooth wall/tree sliding
    const candX = p.x + vx * dt;
    if (!collidesAt(candX, p.y, p.radius)) p.x = candX;

    const candY = p.y + vy * dt;
    if (!collidesAt(p.x, candY, p.radius)) p.y = candY;

    if (Math.abs(vx) > 4) p.facing = vx >= 0 ? 1 : -1;
    p.walkPhase += dt * 11;
    p.isMoving = true;
  } else {
    p.isMoving = false;
  }

  // Smooth camera follow clamped to world bounds
  const viewW = window.innerWidth;
  const viewH = window.innerHeight;
  const halfW = Math.min(viewW / 2, WORLD.width / 2);
  const halfH = Math.min(viewH / 2, WORLD.height / 2);

  const targetCamX = Math.max(halfW, Math.min(WORLD.width - halfW, p.x));
  const targetCamY = Math.max(halfH, Math.min(WORLD.height - halfH, p.y));
  const smooth = 1 - Math.pow(0.0015, dt);
  state.camera.x += (targetCamX - state.camera.x) * smooth;
  state.camera.y += (targetCamY - state.camera.y) * smooth;

  // Proximity check for the 4 Interactive Landmarks
  let nearest = null;
  let bestDist = Infinity;
  for (const lm of LANDMARKS) {
    const d = Math.hypot(p.x - lm.interactX, p.y - lm.interactY);
    if (d <= lm.radius && d < bestDist) {
      nearest = lm;
      bestDist = d;
    }
  }

  if (nearest !== state.activeHotspot) {
    state.activeHotspot = nearest;
    if (nearest) {
      interactIcon.textContent = nearest.icon;
      interactLabel.textContent = nearest.prompt;
      interactWrap.classList.remove("hidden");
    } else {
      interactWrap.classList.add("hidden");
    }
  }

  // Subtle passive warmth embers when standing right beside the Cozy Bonfire
  if (nearest && nearest.id === "bonfire" && Math.random() < dt * 2.2) {
    fxParticles.push({
      x: 1000 + (Math.random() - 0.5) * 34,
      y: 865,
      vx: (Math.random() - 0.5) * 14,
      vy: -32 - Math.random() * 20,
      life: 0.9,
      text: "✨"
    });
  }

  playerCoordsEl.textContent = `${Math.round(p.x)}, ${Math.round(p.y)}`;
  syncState(now);
}

function updateNPCs(dt, now) {
  const p = state.localPlayer;

  for (const npc of NPCS) {
    // Greet player when walking close
    const distToPlayer = Math.hypot(p.x - npc.x, p.y - npc.y);
    if (state.entered && distToPlayer < 125 && now - npc.lastGreetAt > 11000) {
      npc.facing = p.x >= npc.x ? 1 : -1;
      const line = npc.greetings[Math.floor(Math.random() * npc.greetings.length)];
      npc.bubbleText = line;
      npc.bubbleUntil = now + 4800;
      npc.lastGreetAt = now;
    }

    if (npc.pauseTimer > 0) {
      npc.pauseTimer -= dt;
      npc.isMoving = false;
      continue;
    }

    const [tx, ty] = npc.waypoints[npc.wpIndex];
    const dx = tx - npc.x;
    const dy = ty - npc.y;
    const d = Math.hypot(dx, dy);

    if (d < 6) {
      npc.wpIndex = (npc.wpIndex + 1) % npc.waypoints.length;
      npc.pauseTimer = 1.8 + Math.random() * 2.2;
      npc.isMoving = false;
    } else {
      npc.x += (dx / d) * npc.speed * dt;
      npc.y += (dy / d) * npc.speed * dt;
      if (Math.abs(dx) > 1) npc.facing = dx >= 0 ? 1 : -1;
      npc.walkPhase += dt * 8.5;
      npc.isMoving = true;
    }
  }
}

function updateParticles(dt) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  for (const s of snowflakes) {
    s.y += s.vy * dt;
    s.x += s.vx * dt;
    if (s.y > vh + 8) { s.y = -8; s.x = Math.random() * vw; }
    if (s.x > vw + 8) s.x = -8;
    if (s.x < -8) s.x = vw + 8;
  }

  for (let i = fxParticles.length - 1; i >= 0; i--) {
    const f = fxParticles[i];
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    f.life -= dt * 0.85;
    if (f.life <= 0) fxParticles.splice(i, 1);
  }
}

// ============================================================================
// 11. FIREBASE REALTIME DATABASE SYNC STUB (PLUG-AND-PLAY READY)
// ============================================================================
export function syncState(now) {
  // Throttle network sync to ~10 Hz when Firebase is connected later
  if (now - state.lastSyncAt < 100) return;
  state.lastSyncAt = now;

  // Example future Firebase hook:
  // if (window.firebasePlayerRef) {
  //   const { id, name, avatar, x, y, facing, isMoving, bubbleText, bubbleUntil } = state.localPlayer;
  //   set(window.firebasePlayerRef, { id, name, avatar, x: Math.round(x), y: Math.round(y), facing, isMoving, bubbleText, bubbleUntil });
  // }
}

// ============================================================================
// 12. RENDER WORLD & MINI-MAP
// ============================================================================
export function renderWorld(now) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  // Gentle camera orbit while Entry Modal is open
  if (!state.entered) {
    state.camera.x = 1000 + Math.cos(now * 0.00025) * 140;
    state.camera.y = 700 + Math.sin(now * 0.00025) * 80;
  }

  const camLeft = state.camera.x - vw / 2;
  const camTop = state.camera.y - vh / 2;

  ctx.clearRect(0, 0, vw, vh);
  ctx.save();
  ctx.translate(-camLeft, -camTop);

  // 1. Static pre-rendered snow, paths, plaza & pond
  ctx.drawImage(groundBuffer, 0, 0);

  // 2. Depth-sorted world props + NPCs + remote players + local player
  const renderQueue = [];

  CABINS.forEach((cab) => {
    const near = state.activeHotspot && state.activeHotspot.id === cab.id;
    renderQueue.push({ y: cab.y + cab.h / 2, draw: () => drawCabin(ctx, cab, now, near) });
  });

  renderQueue.push({
    y: 580,
    draw: () => drawGiantWishingTree(ctx, now, state.activeHotspot?.id === "wishing_tree")
  });

  renderQueue.push({
    y: 880,
    draw: () => drawBonfire(ctx, now, state.activeHotspot?.id === "bonfire")
  });

  PINE_TREES.forEach((t) => {
    renderQueue.push({ y: t.y, draw: () => drawPineTree(ctx, t, now) });
  });

  STREET_LAMPS.forEach((l) => {
    renderQueue.push({ y: l.y, draw: () => drawStreetLamp(ctx, l) });
  });

  FENCES.forEach((f) => {
    renderQueue.push({ y: f.y, draw: () => drawFence(ctx, f) });
  });

  DECO_SNOWMEN.forEach((s) => {
    renderQueue.push({
      y: s.y,
      draw: () => drawCharacterSprite(ctx, "snowman", s.x, s.y, 1.05, 0, false, 1)
    });
  });

  NPCS.forEach((npc) => {
    renderQueue.push({
      y: npc.y,
      draw: () => {
        drawCharacterSprite(ctx, npc.avatar, npc.x, npc.y, 1.0, npc.walkPhase, npc.isMoving, npc.facing);
        drawNameTagAndBubble(ctx, npc, false, now);
      }
    });
  });

  state.remotePlayers.forEach((rp) => {
    renderQueue.push({
      y: rp.y,
      draw: () => {
        drawCharacterSprite(ctx, rp.avatar || "elf", rp.x, rp.y, 1.0, rp.walkPhase || 0, rp.isMoving, rp.facing || 1);
        drawNameTagAndBubble(ctx, rp, false, now);
      }
    });
  });

  if (state.entered) {
    const lp = state.localPlayer;
    renderQueue.push({
      y: lp.y,
      draw: () => {
        drawCharacterSprite(ctx, lp.avatar, lp.x, lp.y, 1.06, lp.walkPhase, lp.isMoving, lp.facing);
        drawNameTagAndBubble(ctx, lp, true, now);
      }
    });
  }

  renderQueue.sort((a, b) => a.y - b.y);
  for (const item of renderQueue) item.draw();

  // 3. Floating emote / warmth sparkles in world space
  ctx.font = "16px system-ui, sans-serif";
  ctx.textAlign = "center";
  for (const f of fxParticles) {
    ctx.globalAlpha = Math.max(0, f.life);
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // 4. Screen-space gentle snowfall + cozy evening vignette
  ctx.fillStyle = "rgba(255, 255, 255, 0.82)";
  ctx.beginPath();
  for (const s of snowflakes) {
    ctx.moveTo(s.x, s.y);
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
  }
  ctx.fill();

  if (state.minimapVisible) {
    renderMiniMap();
  }
}

function renderMiniMap() {
  const mw = minimapCanvas.width;
  const mh = minimapCanvas.height;
  const sx = mw / WORLD.width;
  const sy = mh / WORLD.height;

  minimapCtx.fillStyle = "#1e293b";
  minimapCtx.fillRect(0, 0, mw, mh);

  // Plaza & paths hint
  minimapCtx.fillStyle = "#475569";
  minimapCtx.beginPath();
  minimapCtx.arc(1000 * sx, 735 * sy, 235 * sx, 0, Math.PI * 2);
  minimapCtx.fill();

  // Pond
  minimapCtx.fillStyle = "#38bdf8";
  minimapCtx.beginPath();
  minimapCtx.ellipse(1620 * sx, 735 * sy, 135 * sx, 88 * sy, 0, 0, Math.PI * 2);
  minimapCtx.fill();

  // Cabins
  CABINS.forEach((c) => {
    minimapCtx.fillStyle = c.roofColor;
    minimapCtx.fillRect((c.x - c.w / 2) * sx, (c.y - c.h / 2) * sy, c.w * sx, c.h * sy);
  });

  // Wishing Tree & Bonfire beacons
  minimapCtx.fillStyle = "#22c55e";
  minimapCtx.beginPath();
  minimapCtx.arc(1000 * sx, 575 * sy, 5, 0, Math.PI * 2);
  minimapCtx.fill();

  minimapCtx.fillStyle = "#f97316";
  minimapCtx.beginPath();
  minimapCtx.arc(1000 * sx, 875 * sy, 4, 0, Math.PI * 2);
  minimapCtx.fill();

  // NPCs
  minimapCtx.fillStyle = "#94a3b8";
  NPCS.forEach((n) => {
    minimapCtx.fillRect(n.x * sx - 1.5, n.y * sy - 1.5, 3, 3);
  });

  // Local Player beacon
  if (state.entered) {
    minimapCtx.fillStyle = "#fbbf24";
    minimapCtx.beginPath();
    minimapCtx.arc(state.localPlayer.x * sx, state.localPlayer.y * sy, 4.2, 0, Math.PI * 2);
    minimapCtx.fill();
  }
}

// ============================================================================
// 13. MODALS, WISHING WALL (`localStorage`) & CHAT SYSTEM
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

  if (hs.id === "wishing_tree") {
    renderWishesWall();
    wishingModal.classList.remove("hidden");
  } else if (hs.id === "santa_cabin") {
    santaModal.classList.remove("hidden");
  } else if (hs.id === "post_office") {
    postModal.classList.remove("hidden");
  } else if (hs.id === "bonfire") {
    sayLocalMessage("Warming up by the Christmas bonfire! 🔥✨", false);
    spawnWarmthSparkles(1000, 860, ["🔥", "✨", "💛", "🧡"]);
  }
}

btnInteract.addEventListener("click", triggerActiveHotspot);

// Tap directly on an interactive landmark on canvas
canvas.addEventListener("pointerdown", (e) => {
  if (!state.entered || isAnyModalOpen()) return;
  const worldX = e.clientX + (state.camera.x - window.innerWidth / 2);
  const worldY = e.clientY + (state.camera.y - window.innerHeight / 2);
  if (state.activeHotspot) {
    const d = Math.hypot(worldX - state.activeHotspot.x, worldY - state.activeHotspot.y);
    if (d < 95) triggerActiveHotspot();
  }
});

// Wishing Wall persistence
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

  const avatarMeta = AVATARS.find((a) => a.id === state.localPlayer.avatar) || AVATARS[0];
  const nowStr = new Date().toLocaleDateString(undefined, { month: "short", day: "numeric" });
  const wishes = loadWishes();
  wishes.unshift({
    author: state.localPlayer.name,
    avatar: avatarMeta.emoji,
    date: nowStr,
    text
  });
  localStorage.setItem(STORAGE_KEYS.wishes, JSON.stringify(wishes.slice(0, 50)));
  wishInput.value = "";
  renderWishesWall();

  sayLocalMessage(`Pinned a wish: "${text.slice(0, 42)}${text.length > 42 ? "…" : ""}" 🌟`, true);
  spawnWarmthSparkles(state.localPlayer.x, state.localPlayer.y - 24, ["🌟", "🎄", "✨"]);
});

// Chat & Speech Bubbles
function loadChatLog() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.chat);
    if (raw) return JSON.parse(raw);
  } catch {}
  return [
    { author: "🎅 Santa", text: "Welcome to Christmas Village! Walk near landmarks and press E.", time: "Now" }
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
    const text = document.createTextNode(" " + m.text);
    row.append(time, author, text);
    chatMessagesEl.appendChild(row);
  });
  chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
}

function sayLocalMessage(text, saveToHistory = true) {
  const p = state.localPlayer;
  p.bubbleText = text;
  p.bubbleUntil = performance.now() + 5000;

  if (saveToHistory) {
    const avatarMeta = AVATARS.find((a) => a.id === p.avatar) || AVATARS[0];
    const timeStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    chatHistory.push({
      author: `${avatarMeta.emoji} ${p.name}`,
      text,
      time: timeStr
    });
    chatHistory = chatHistory.slice(-40);
    try { localStorage.setItem(STORAGE_KEYS.chat, JSON.stringify(chatHistory)); } catch {}
    renderChatHistory();
    if (!state.chatOpen) chatUnreadDot.classList.remove("hidden");
  }
}

chatForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const msg = chatInput.value.trim();
  if (!msg) return;
  sayLocalMessage(msg, true);
  chatInput.value = "";
  chatInput.blur();
});

document.querySelectorAll(".emote-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    if (!state.entered) return;
    const emote = btn.dataset.emote || "🎄";
    sayLocalMessage(emote, emote.length > 4);
    spawnWarmthSparkles(state.localPlayer.x, state.localPlayer.y - 26, [emote.slice(0, 2), "✨", "❄️"]);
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

btnToggleMinimap.addEventListener("click", () => {
  state.minimapVisible = !state.minimapVisible;
  minimapPanel.classList.toggle("hidden", !state.minimapVisible);
  btnToggleMinimap.classList.toggle("active", state.minimapVisible);
});

// ============================================================================
// 14. ENTRY SCREEN SETUP & AVATAR PICKER
// ============================================================================
function buildAvatarPicker() {
  avatarGrid.innerHTML = "";
  AVATARS.forEach((av) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "avatar-option" + (av.id === state.selectedAvatar ? " selected" : "");
    btn.setAttribute("role", "radio");
    btn.setAttribute("aria-checked", String(av.id === state.selectedAvatar));

    const prevCanvas = document.createElement("canvas");
    prevCanvas.width = 64;
    prevCanvas.height = 64;
    const pc = prevCanvas.getContext("2d");
    drawCharacterSprite(pc, av.id, 32, 56, 0.98, 0, false, 1);

    const lbl = document.createElement("span");
    lbl.textContent = av.label;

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

entryForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const cleanName = (playerNameInput.value || "").trim().slice(0, 18) || "Traveler";
  state.localPlayer.name = cleanName;
  state.localPlayer.avatar = state.selectedAvatar;

  const meta = AVATARS.find((a) => a.id === state.selectedAvatar) || AVATARS[0];
  hudAvatarIcon.textContent = meta.emoji;
  hudPlayerName.textContent = cleanName;

  try {
    localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify({
      name: cleanName,
      avatar: state.selectedAvatar
    }));
  } catch {}

  const firstEntry = !state.entered;
  state.entered = true;
  entryModal.classList.add("hidden");

  if (firstEntry) {
    sayLocalMessage(`Hello Village! 🎄`, false);
    spawnWarmthSparkles(state.localPlayer.x, state.localPlayer.y - 24, ["🎄", "✨", "❄️"]);
  }
});

playerBadgeBtn.addEventListener("click", () => {
  playerNameInput.value = state.localPlayer.name;
  state.selectedAvatar = state.localPlayer.avatar;
  buildAvatarPicker();
  entryModal.classList.remove("hidden");
});

// ============================================================================
// 15. CANVAS RESIZE & MAIN 60FPS GAME LOOP
// ============================================================================
function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener("resize", resizeCanvas);

buildStaticGroundBuffer();
loadSavedProfile();
buildAvatarPicker();
renderChatHistory();
resizeCanvas();

let prevTime = performance.now();

function gameLoop(now) {
  const dt = Math.min((now - prevTime) / 1000, 0.05);
  prevTime = now;

  updatePlayer(dt, now);
  updateNPCs(dt, now);
  updateParticles(dt);
  renderWorld(now);

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
