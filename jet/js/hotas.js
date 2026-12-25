// Build 79: photoreal cockpit HOTAS from the Build 78 olive-glove artwork.
// Each control is two layers: a stationary edge-anchored base, and a moving hand/grip.

const THR_HTML = `
<div class="hotas-thr-rig" aria-hidden="true">
  <img class="hotas-layer hotas-base" src="assets/hotas_throttle_base.png" alt="" draggable="false" />
  <img class="hotas-layer hotas-mover thr-mover" src="assets/hotas_throttle_mover.png" alt="" draggable="false" />
</div>`;

const STK_HTML = `
<div class="hotas-stk-rig" aria-hidden="true">
  <img class="hotas-layer hotas-base" src="assets/hotas_stick_base.png" alt="" draggable="false" />
  <div class="stk-pivot">
    <img class="hotas-layer hotas-mover stk-mover" src="assets/hotas_stick_mover.png" alt="" draggable="false" />
    <i class="hotas-hl hl-gun"></i>
    <i class="hotas-hl hl-msl"></i>
    <i class="hotas-hl hl-bomb"></i>
  </div>
</div>`;

export function mountThrottle(root) {
  if (!root) return;
  root.querySelectorAll(".hotas-img, .hotas-thr-rig, .hotas-svg").forEach((n) => n.remove());
  root.insertAdjacentHTML("afterbegin", THR_HTML);
}

export function mountStickRig(root) {
  if (!root) return;
  root.innerHTML = `<div class="stick-persp">${STK_HTML}</div>`;
}

export function paintHotas({ throttle = 0.35, pitch = 0, roll = 0, invertPitch = false, gun = false, missile = false, bomb = false } = {}) {
  const t = Math.max(0, Math.min(1, throttle));
  const mover = document.querySelector("#thr .thr-mover");
  if (mover) {
    const travel = 28;
    const y = (0.5 - t) * travel;
    mover.style.transform = `translate3d(0, ${y.toFixed(2)}%, 0)`;
  }
  const pivot = document.querySelector("#stick .stk-pivot");
  if (pivot) {
    const pd = invertPitch ? -1 : 1;
    const push = pitch * pd;
    const rx = (-6 + -push * 14).toFixed(2);
    const rz = (roll * 16).toFixed(2);
    pivot.style.transform = `rotateX(${rx}deg) rotateZ(${rz}deg) translateY(${(push * 4).toFixed(1)}px)`;
  }
  const rig = document.querySelector("#stick .hotas-stk-rig");
  if (rig) {
    rig.classList.toggle("gun-fire", !!gun);
    rig.classList.toggle("msl-fire", !!missile);
    rig.classList.toggle("bomb-fire", !!bomb);
  }
}
