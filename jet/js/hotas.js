// Build 80: locked HOTAS sprites + spring-smoothed gimbal, stretching sleeves, scene lighting.

const THR_HTML = `
<div class="hotas-thr-rig" aria-hidden="true">
  <img class="hotas-layer hotas-base thr-base" src="assets/hotas_left_base.png?v=80gl" alt="" draggable="false" />
  <img class="hotas-layer hotas-sleeve thr-sleeve" src="assets/hotas_left_sleeve.png?v=80gl" alt="" draggable="false" />
  <img class="hotas-layer hotas-full thr-mover" src="assets/hotas_left_mover.png?v=80gl" alt="" draggable="false" />
</div>`;

const STK_HTML = `
<div class="hotas-stk-rig" aria-hidden="true">
  <img class="hotas-layer hotas-base stk-base" src="assets/hotas_right_base.png?v=80gl" alt="" draggable="false" />
  <img class="hotas-layer hotas-sleeve stk-sleeve" src="assets/hotas_right_sleeve.png?v=80gl" alt="" draggable="false" />
  <div class="stk-pivot">
    <img class="hotas-layer hotas-full stk-mover" src="assets/hotas_right_mover.png?v=80gl" alt="" draggable="false" />
  </div>
</div>`;

const LOCKED_HOTAS = [
  "assets/hotas_left.png",
  "assets/hotas_right.png",
  "assets/hotas_right_gun.png",
  "assets/hotas_right_missile.png",
  "assets/hotas_right_bomb.png",
];

const RIGHT_SRC = {
  rest: "assets/hotas_right_mover.png?v=80gl",
  gun: "assets/hotas_right_gun_mover.png?v=80gl",
  missile: "assets/hotas_right_missile_mover.png?v=80gl",
  bomb: "assets/hotas_right_bomb_mover.png?v=80gl",
};

for (const src of LOCKED_HOTAS) { const im = new Image(); im.src = src; }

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

function springTo(cur, vel, target, dt, omega = 18) {
  const x = cur - target;
  const acc = -2 * omega * vel - omega * omega * x;
  vel += acc * dt;
  cur += vel * dt;
  return [cur, vel];
}

export function mountThrottle(root) {
  if (!root) return;
  root.querySelectorAll(".hotas-img, .hotas-thr-rig, .hotas-svg, .hotas-layer").forEach((n) => n.remove());
  root.insertAdjacentHTML("afterbegin", THR_HTML);
  sealCorner("left");
}

export function mountStickRig(root) {
  if (!root) return;
  root.innerHTML = `<div class="stick-persp">${STK_HTML}</div>`;
  sealCorner("right");
  rightPose = "rest";
  for (const src of Object.values(RIGHT_SRC)) { const im = new Image(); im.src = src; if (im.decode) im.decode().catch(() => {}); }
  const base = new Image(); base.src = "assets/hotas_right_base.png";
}

export function paintHotas({ throttle = 0.35, pitch = 0, roll = 0, invertPitch = false, gun = false, missile = false, bomb = false, light = null } = {}) {
  const now = performance.now();
  const dt = Math.min(0.05, Math.max(0.008, (now - (lastPaint || now)) / 1000));
  lastPaint = now;
  [spring.t, spring.tv] = springTo(spring.t, spring.tv, Math.max(0, Math.min(1, throttle)), dt, 16);
  [spring.p, spring.pv] = springTo(spring.p, spring.pv, pitch, dt, 18);
  [spring.r, spring.rv] = springTo(spring.r, spring.rv, roll, dt, 18);

  const t = spring.t;
  const mover = document.querySelector("#thr .thr-mover");
  const thrSleeve = document.querySelector("#thr .thr-sleeve");
  if (mover) {
    const y = (0.5 - t) * 78;
    const rot = (t - 0.5) * 6;
    const sc = 0.98 + t * 0.04;
    mover.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) rotate(${rot.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
    mover.style.visibility = "visible";
    mover.style.opacity = "1";
  }
  if (thrSleeve) {
    const lift = Math.max(0, t - 0.38);
    thrSleeve.style.transform = `translate3d(0, 0, 0) scaleY(${(1 + lift * 0.32).toFixed(3)})`;
    thrSleeve.style.opacity = "1";
  }

  const pd = invertPitch ? -1 : 1;
  const pull = spring.p * pd;
  const pivot = document.querySelector("#stick .stk-pivot");
  if (pivot) {
    const y = pull * 22;
    const rz = spring.r * 22;
    const sy = 1 - Math.max(0, -pull) * 0.05 + Math.max(0, pull) * 0.04;
    const tx = spring.r * 24;
    pivot.style.transform = `translate3d(${tx.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${rz.toFixed(2)}deg) scaleY(${sy.toFixed(3)})`;
    pivot.style.visibility = "visible";
    pivot.style.opacity = "1";
  }
  const stkSleeve = document.querySelector("#stick .stk-sleeve");
  if (stkSleeve) {
    const fwd = Math.max(0, -pull);
    stkSleeve.style.transform = `translate3d(${(spring.r * 4).toFixed(2)}px, 0, 0) scaleY(${(1 + fwd * 0.26).toFixed(3)})`;
    stkSleeve.style.opacity = "1";
  }

  const pose = gun ? "gun" : missile ? "missile" : bomb ? "bomb" : "rest";
  const img = document.querySelector("#stick .stk-mover");
  if (img && pose !== rightPose) {
    img.src = RIGHT_SRC[pose];
    rightPose = pose;
  }
  const rig = document.querySelector("#stick .hotas-stk-rig");
  if (rig) {
    rig.classList.toggle("gun-fire", !!gun);
    rig.classList.toggle("msl-fire", !!missile);
    rig.classList.toggle("bomb-fire", !!bomb);
  }

  const flash = gun ? 1.12 : missile ? 1.18 : bomb ? 1.08 : 1;
  const night = light?.night ? 0.78 : 1;
  const ab = light?.ab ? 1.08 : 1;
  const warm = light?.gun ? 1.06 : 1;
  const filt = `brightness(${(night * flash * ab * warm).toFixed(3)}) saturate(${(light?.night ? 0.82 : 1.05).toFixed(2)})`;
  document.querySelectorAll("#thr .hotas-layer, #stick .hotas-layer").forEach((el) => { el.style.filter = filt; });
}
