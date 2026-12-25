// Build 79: locked HOTAS sprites. Cast-metal bases stay flush in the corners.
// Throttle grip and stick/hand move with input; olive sleeves extend to the bottom edge.

const THR_HTML = `
<div class="hotas-thr-rig" aria-hidden="true">
  <img class="hotas-layer hotas-base thr-base" src="assets/hotas_left_base.png?v=79gl14" alt="" draggable="false" />
  <img class="hotas-layer hotas-sleeve thr-sleeve" src="assets/hotas_left_sleeve.png?v=79gl14" alt="" draggable="false" />
  <img class="hotas-layer hotas-full thr-mover" src="assets/hotas_left_mover.png?v=79gl14" alt="" draggable="false" />
</div>`;

const STK_HTML = `
<div class="hotas-stk-rig" aria-hidden="true">
  <img class="hotas-layer hotas-base stk-base" src="assets/hotas_right_base.png?v=79gl14" alt="" draggable="false" />
  <img class="hotas-layer hotas-sleeve stk-sleeve" src="assets/hotas_right_sleeve.png?v=79gl14" alt="" draggable="false" />
  <div class="stk-pivot">
    <img class="hotas-layer hotas-full stk-mover" src="assets/hotas_right_mover.png?v=79gl14" alt="" draggable="false" />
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
  rest: "assets/hotas_right_mover.png?v=79gl14",
  gun: "assets/hotas_right_gun_mover.png?v=79gl14",
  missile: "assets/hotas_right_missile_mover.png?v=79gl14",
  bomb: "assets/hotas_right_bomb_mover.png?v=79gl14",
};

for (const src of LOCKED_HOTAS) { const im = new Image(); im.src = src; }

let rightPose = "rest";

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
  for (const src of Object.values(RIGHT_SRC)) { const im = new Image(); im.src = src; }
  const base = new Image(); base.src = "assets/hotas_right_base.png";
}

export function paintHotas({ throttle = 0.35, pitch = 0, roll = 0, invertPitch = false, gun = false, missile = false, bomb = false } = {}) {
  const t = Math.max(0, Math.min(1, throttle));
  const mover = document.querySelector("#thr .thr-mover");
  const thrSleeve = document.querySelector("#thr .thr-sleeve");
  if (mover) {
    const y = (0.42 - t) * 14;
    const rot = (t - 0.42) * 5;
    mover.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) rotate(${rot.toFixed(2)}deg)`;
  }
  if (thrSleeve) {
    const lift = Math.max(0, t - 0.38);
    thrSleeve.style.transform = `translate3d(0, 0, 0) scaleY(${(1 + lift * 0.28).toFixed(3)})`;
    thrSleeve.style.opacity = "1";
  }

  const pd = invertPitch ? -1 : 1;
  const pull = pitch * pd; // + pull back / nose up, - push forward / nose down
  const pivot = document.querySelector("#stick .stk-pivot");
  if (pivot) {
    // 2D tilt only. rotateX inside the clipped stick box tears the photoreal sprite.
    const y = pull * 8;
    const rz = roll * 8;
    const sy = 1 - Math.max(0, -pull) * 0.04 + Math.max(0, pull) * 0.03;
    pivot.style.transform = `translate3d(${(roll * 12).toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${rz.toFixed(2)}deg) scaleY(${sy.toFixed(3)})`;
  }
  const stkSleeve = document.querySelector("#stick .stk-sleeve");
  if (stkSleeve) {
    const fwd = Math.max(0, -pull);
    // Sleeve stays pinned to the bottom edge and stretches just enough to meet the wrist.
    stkSleeve.style.transform = `translate3d(0, 0, 0) scaleY(${(1 + fwd * 0.22).toFixed(3)})`;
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
}
