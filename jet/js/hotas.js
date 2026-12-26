// Build 80: locked HOTAS sprites + spring-smoothed gimbal, stretching sleeves, scene lighting.

const THR_HTML = `
<div class="hotas-thr-rig" aria-hidden="true">
  <img class="hotas-layer hotas-base thr-base" src="assets/hotas_left_base.png?v=88a" alt="" draggable="false" />
  <img class="hotas-layer hotas-sleeve thr-sleeve" src="assets/hotas_left_sleeve.png?v=88a" alt="" draggable="false" />
  <img class="hotas-layer hotas-full thr-mover" src="assets/hotas_left_mover.png?v=88a" alt="" draggable="false" />
</div>`;

const STK_HTML = `
<div class="hotas-stk-rig" aria-hidden="true">
  <img class="hotas-layer hotas-base stk-base" src="assets/hotas_right_base.png?v=86a" alt="" draggable="false" />
  <img class="hotas-layer hotas-sleeve stk-sleeve" src="assets/hotas_right_sleeve.png?v=86a" alt="" draggable="false" />
  <img class="hotas-layer hotas-full stk-mover-fallback" src="assets/hotas_right_mover.png?v=86a" alt="" draggable="false" />
  <img class="hotas-layer hotas-full stk-mover" src="assets/hotas_right_mover.png?v=86a" alt="" draggable="false" />
</div>`;

const LOCKED_HOTAS = [
  "assets/hotas_left.png",
  "assets/hotas_right.png",
  "assets/hotas_right_gun.png",
  "assets/hotas_right_missile.png",
  "assets/hotas_right_bomb.png",
];

const RIGHT_SRC = {
  rest: "assets/hotas_right_mover.png?v=86a",
  gun: "assets/hotas_right_gun_mover.png?v=86a",
  missile: "assets/hotas_right_missile_mover.png?v=86a",
  bomb: "assets/hotas_right_bomb_mover.png?v=86a",
};

const SPRITES = new Map();
function preloadSprite(src) {
  if (SPRITES.has(src)) return SPRITES.get(src);
  const im = new Image();
  im.decoding = "async";
  im.src = src;
  if (im.decode) im.decode().catch(() => {});
  SPRITES.set(src, im);
  return im;
}
function spriteReady(src) {
  const im = preloadSprite(src);
  return !!(im.complete && im.naturalWidth > 0);
}
for (const src of [...LOCKED_HOTAS, ...Object.values(RIGHT_SRC), "assets/hotas_right_base.png", "assets/hotas_right_sleeve.png", "assets/hotas_left_base.png", "assets/hotas_left_sleeve.png", "assets/hotas_left_mover.png"]) preloadSprite(src);

let rightPose = "rest";
const spring = { t: 0.35, p: 0, r: 0, tv: 0, pv: 0, rv: 0 };
let lastPaint = 0;

function sealCorner(side) {
  const id = side === "left" ? "hotas-seal-l" : "hotas-seal-r";
  let el = document.getElementById(id);
  if (!el) {
    el = document.createElement("i");
    el.id = id;
    el.className = "hotas-seal " + (side === "left" ? "hotas-seal-l" : "hotas-seal-r");
    el.setAttribute("aria-hidden", "true");
    document.body.appendChild(el);
  }
}

function finite(v, fallback = 0) { return Number.isFinite(v) ? v : fallback; }

function springTo(cur, vel, target, dt, omega = 18) {
  cur = finite(cur); vel = finite(vel); target = finite(target); dt = Math.min(0.033, Math.max(0.008, finite(dt, 0.016)));
  const x = cur - target;
  const acc = -2 * omega * vel - omega * omega * x;
  vel += acc * dt;
  cur += vel * dt;
  if (!Number.isFinite(cur) || !Number.isFinite(vel) || Math.abs(cur) > 4 || Math.abs(vel) > 40) {
    cur = target; vel = 0;
  }
  return [finite(cur), finite(vel)];
}

export function mountThrottle(root) {
  if (!root) return;
  root.querySelectorAll(".hotas-img, .hotas-thr-rig, .hotas-svg, .hotas-layer").forEach((n) => n.remove());
  root.insertAdjacentHTML("afterbegin", THR_HTML);
  sealCorner("left");
}

export function mountStickRig(root) {
  if (!root) return;
  if (!root.querySelector(".stk-mover")) root.innerHTML = STK_HTML;
  sealCorner("right");
  rightPose = "rest";
  for (const src of Object.values(RIGHT_SRC)) preloadSprite(src);
  preloadSprite("assets/hotas_right_base.png");
}

export function paintHotas({ throttle = 0.35, pitch = 0, roll = 0, invertPitch = false, gun = false, missile = false, bomb = false, light = null } = {}) {
  const now = performance.now();
  const dt = Math.min(0.05, Math.max(0.008, (now - (lastPaint || now)) / 1000));
  lastPaint = now;
  [spring.t, spring.tv] = springTo(spring.t, spring.tv, Math.max(0, Math.min(1, throttle)), dt, 16);
  [spring.p, spring.pv] = springTo(spring.p, spring.pv, Math.max(-1, Math.min(1, finite(pitch))), dt, 18);
  [spring.r, spring.rv] = springTo(spring.r, spring.rv, Math.max(-1, Math.min(1, finite(roll))), dt, 18);
  spring.t = Math.max(0, Math.min(1, finite(spring.t, 0.35)));
  spring.p = Math.max(-1.05, Math.min(1.05, finite(spring.p)));
  spring.r = Math.max(-1.05, Math.min(1.05, finite(spring.r)));

  const t = Math.max(0, Math.min(1, finite(spring.t, 0.35)));
  const mover = document.querySelector("#thr .thr-mover");
  const thrSleeve = document.querySelector("#thr .thr-sleeve");
  if (mover) {
    const y = finite((0.5 - t) * 72);
    const rot = finite((t - 0.5) * 6);
    const sc = finite(0.98 + t * 0.04, 1);
    const thrTf = `translate3d(0, ${y.toFixed(2)}px, 0) rotate(${rot.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
    mover.style.transform = thrTf;
    mover.style.webkitTransform = thrTf;
    mover.style.visibility = "visible";
    mover.style.opacity = "1";
    mover.style.display = "block";
    mover.style.webkitBackfaceVisibility = "hidden";
    mover.style.filter = "none";
    mover.style.webkitFilter = "none";
  }
  if (thrSleeve) {
    const lift = Math.max(0, t - 0.38);
    thrSleeve.style.transform = `translate3d(0, 0, 0) scaleY(${finite(1 + lift * 0.32, 1).toFixed(3)})`;
    thrSleeve.style.opacity = "1";
    thrSleeve.style.visibility = "visible";
  }

  const pd = invertPitch ? -1 : 1;
  const pull = finite(spring.p) * pd;
  const rollN = Math.max(-1, Math.min(1, finite(spring.r)));
  const moverR = document.querySelector("#stick .stk-mover");
  const moverFallback = document.querySelector("#stick .stk-mover-fallback");
  const y = Math.max(-28, Math.min(28, finite(pull * 22)));
  const rz = Math.max(-24, Math.min(24, finite(rollN * 22)));
  const sy = Math.max(0.92, Math.min(1.08, finite(1 - Math.max(0, -pull) * 0.05 + Math.max(0, pull) * 0.04, 1)));
  const tx = Math.max(-26, Math.min(26, finite(rollN * 24)));
  const stickTf = `translate3d(${tx.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${rz.toFixed(2)}deg) scaleY(${sy.toFixed(3)})`;
  for (const node of [moverR, moverFallback]) {
    if (!node) continue;
    node.style.transform = stickTf;
    node.style.webkitTransform = stickTf;
    node.style.visibility = "visible";
    node.style.opacity = "1";
    node.style.display = "block";
    node.style.filter = "none";
    node.style.webkitFilter = "none";
    node.style.webkitBackfaceVisibility = "hidden";
    node.style.clipPath = "none";
  }
  const stkSleeve = document.querySelector("#stick .stk-sleeve");
  if (stkSleeve) {
    const fwd = Math.max(0, -pull);
    stkSleeve.style.transform = `translate3d(${finite(rollN * 4).toFixed(2)}px, 0, 0) scaleY(${finite(1 + fwd * 0.26, 1).toFixed(3)})`;
    stkSleeve.style.opacity = "1";
    stkSleeve.style.visibility = "visible";
  }

  const pose = gun ? "gun" : missile ? "missile" : bomb ? "bomb" : "rest";
  const img = document.querySelector("#stick .stk-mover");
  if (img) {
    img.style.visibility = "visible";
    img.style.opacity = "1";
    img.style.display = "block";
    if (img.complete && img.naturalWidth === 0 && spriteReady(RIGHT_SRC.rest)) {
      img.src = RIGHT_SRC.rest;
      rightPose = "rest";
    }
    if (pose !== rightPose) {
      const next = RIGHT_SRC[pose] || RIGHT_SRC.rest;
      if (spriteReady(next)) {
        img.onerror = () => { if (spriteReady(RIGHT_SRC.rest)) img.src = RIGHT_SRC.rest; rightPose = "rest"; img.style.visibility = "visible"; img.style.opacity = "1"; };
        img.src = next;
        rightPose = pose;
      } else {
        preloadSprite(next);
      }
    }
  }
  const rig = document.querySelector("#stick .hotas-stk-rig");
  if (rig) {
    rig.classList.toggle("gun-fire", !!gun);
    rig.classList.toggle("msl-fire", !!missile);
    rig.classList.toggle("bomb-fire", !!bomb);
  }

  document.querySelectorAll("#thr .hotas-layer, #stick .hotas-layer, #thr, #stick").forEach((el) => {
    if (el.hidden) return;
    el.style.filter = "none";
    el.style.webkitFilter = "none";
    el.style.mixBlendMode = "normal";
    el.style.visibility = "visible";
    el.style.opacity = "1";
  });
}
