// Build 79: cockpit-mounted HOTAS. Bases stay fixed to the screen edges.
// Throttle: horizontal bar + palm-down left hand slide linearly on a fixed rail.
// Stick: only the shaft, grip and right hand pivot around a grounded gimbal.

const THR_HTML = `
<div class="hotas-thr-rig" aria-hidden="true">
  <svg class="hotas-svg hotas-thr-svg" viewBox="0 0 168 248" preserveAspectRatio="xMinYMax meet">
    <defs>
      <linearGradient id="thrRail" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#0a0c10"/><stop offset=".35" stop-color="#3a434e"/><stop offset=".55" stop-color="#8b96a3"/><stop offset=".78" stop-color="#2a313a"/><stop offset="1" stop-color="#0c0e12"/>
      </linearGradient>
      <linearGradient id="thrBase" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#4a5360"/><stop offset=".45" stop-color="#1c222a"/><stop offset="1" stop-color="#0a0c10"/>
      </linearGradient>
      <linearGradient id="thrBar" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#d5dde6"/><stop offset=".28" stop-color="#7d8896"/><stop offset=".62" stop-color="#2c333c"/><stop offset="1" stop-color="#12161c"/>
      </linearGradient>
      <linearGradient id="gloveL" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#6a5a38"/><stop offset=".45" stop-color="#3d3422"/><stop offset="1" stop-color="#1c1810"/>
      </linearGradient>
      <linearGradient id="cuffL" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#2a2418"/><stop offset=".5" stop-color="#4a4030"/><stop offset="1" stop-color="#1a1610"/>
      </linearGradient>
    </defs>
    <g class="thr-fixed">
      <path d="M0 248 L0 86 C0 70 10 58 28 54 L92 48 C118 46 138 62 140 88 L142 248 Z" fill="url(#thrBase)" stroke="#05070a" stroke-width="2"/>
      <path d="M8 248 L8 96 C8 82 16 72 30 70 L86 64" fill="none" stroke="#9aa6b4" stroke-opacity=".35" stroke-width="1.4"/>
      <rect x="46" y="28" width="22" height="196" rx="8" fill="url(#thrRail)" stroke="#07090c" stroke-width="1.6"/>
      <rect x="51" y="36" width="12" height="180" rx="5" fill="#0b1014"/>
      <g fill="#6d7886">
        <circle cx="18" cy="78" r="3.1"/><circle cx="18" cy="118" r="3.1"/><circle cx="18" cy="158" r="3.1"/><circle cx="18" cy="198" r="3.1"/>
        <circle cx="96" cy="78" r="3.1"/><circle cx="96" cy="118" r="3.1"/><circle cx="96" cy="158" r="3.1"/><circle cx="96" cy="198" r="3.1"/>
      </g>
      <rect x="108" y="196" width="28" height="10" rx="2" fill="#12161c" stroke="#3dff8b" stroke-opacity=".55"/>
      <rect class="thr-led-bar" x="111" y="198.5" width="22" height="5" rx="1.5" fill="#3dff8b"/>
    </g>
    <g class="thr-slider">
      <rect x="28" y="92" width="86" height="22" rx="8" fill="url(#thrBar)" stroke="#07090c" stroke-width="1.8"/>
      <rect x="34" y="96" width="74" height="6" rx="3" fill="#e8eef4" opacity=".28"/>
      <rect x="38" y="108" width="18" height="4" rx="1.5" fill="#1a1f26"/>
      <rect x="86" y="108" width="18" height="4" rx="1.5" fill="#1a1f26"/>
      <g class="thr-hand">
        <path d="M18 168 C8 150 10 128 28 118 C40 112 58 114 70 122 L78 118 C92 112 108 122 110 138 C112 150 104 160 92 162 L78 158 C70 168 52 176 36 174 Z" fill="url(#gloveL)" stroke="#0c0a08" stroke-width="1.6"/>
        <path d="M30 128 C42 120 62 122 74 132" fill="none" stroke="#c4b48a" stroke-opacity=".35" stroke-width="2"/>
        <path d="M34 136 C46 130 64 132 76 140" fill="none" stroke="#1a140c" stroke-width="1.4" opacity=".55"/>
        <ellipse cx="86" cy="128" rx="11" ry="8" fill="#2a2418" stroke="#0c0a08"/>
        <path d="M78 122 C90 112 104 118 108 130 C104 136 92 138 82 134 Z" fill="#3a3224" stroke="#0c0a08" stroke-width="1.2"/>
        <path d="M22 150 C18 168 28 186 48 190 L70 186 C58 176 50 164 48 150" fill="url(#cuffL)" stroke="#0c0a08" stroke-width="1.4"/>
        <path d="M40 118 C38 108 48 102 58 108 C54 116 48 120 40 118 Z" fill="#2f281c"/>
        <path d="M52 116 C52 104 64 100 72 108 C68 116 60 120 52 116 Z" fill="#2f281c"/>
        <path d="M64 118 C66 106 78 104 84 114 C78 120 70 122 64 118 Z" fill="#2f281c"/>
        <path d="M74 124 C80 114 92 116 94 126 C88 130 80 130 74 124 Z" fill="#2a2418"/>
      </g>
    </g>
  </svg>
</div>`;

const STK_HTML = `
<div class="hotas-stk-rig" aria-hidden="true">
  <svg class="hotas-svg hotas-stk-svg" viewBox="0 0 176 248" preserveAspectRatio="xMaxYMax meet">
    <defs>
      <linearGradient id="stkBase" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#5a6470"/><stop offset=".4" stop-color="#242a32"/><stop offset="1" stop-color="#0a0c10"/>
      </linearGradient>
      <linearGradient id="stkShaft" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#1a1f26"/><stop offset=".4" stop-color="#8b96a3"/><stop offset=".7" stop-color="#3a434e"/><stop offset="1" stop-color="#12161c"/>
      </linearGradient>
      <linearGradient id="stkGrip" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#4a5360"/><stop offset=".5" stop-color="#1c222a"/><stop offset="1" stop-color="#0c0e12"/>
      </linearGradient>
      <linearGradient id="gloveR" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#6a5a38"/><stop offset=".5" stop-color="#3d3422"/><stop offset="1" stop-color="#1c1810"/>
      </linearGradient>
      <radialGradient id="btnRed" cx=".35" cy=".3" r=".8">
        <stop offset="0" stop-color="#ff8a80"/><stop offset=".55" stop-color="#d32a22"/><stop offset="1" stop-color="#5a0c0a"/>
      </radialGradient>
      <radialGradient id="btnAmb" cx=".35" cy=".3" r=".8">
        <stop offset="0" stop-color="#ffe08a"/><stop offset=".55" stop-color="#e08920"/><stop offset="1" stop-color="#6a3a08"/>
      </radialGradient>
    </defs>
    <g class="stk-fixed">
      <path d="M176 248 L176 92 C176 74 164 60 146 56 L78 50 C50 48 30 66 28 92 L26 248 Z" fill="url(#stkBase)" stroke="#05070a" stroke-width="2"/>
      <ellipse cx="96" cy="214" rx="58" ry="22" fill="#14181e" stroke="#6d7886" stroke-width="1.4"/>
      <ellipse cx="96" cy="210" rx="46" ry="16" fill="#0c1014" stroke="#3a434e" stroke-width="1.2"/>
      <ellipse cx="96" cy="206" rx="28" ry="10" fill="#1a2028"/>
      <g fill="#8b96a3">
        <circle cx="48" cy="214" r="3"/><circle cx="70" cy="226" r="3"/><circle cx="122" cy="226" r="3"/><circle cx="144" cy="214" r="3"/>
      </g>
      <rect x="40" y="188" width="16" height="6" rx="2" fill="#3dff8b" opacity=".7"/>
      <rect x="136" y="188" width="16" height="6" rx="2" fill="#ffb23a" opacity=".7"/>
    </g>
    <g class="stk-pivot">
      <path d="M86 206 C84 176 82 150 84 128 L108 128 C110 150 108 176 106 206 Z" fill="url(#stkShaft)" stroke="#07090c" stroke-width="1.4"/>
      <ellipse cx="96" cy="128" rx="16" ry="7" fill="#2a313a" stroke="#07090c"/>
      <path d="M78 128 C74 96 76 62 96 48 C118 62 120 96 114 128 Z" fill="url(#stkGrip)" stroke="#05070a" stroke-width="1.8"/>
      <path d="M84 70 C90 58 104 58 110 70" fill="none" stroke="#c5d0da" stroke-opacity=".28" stroke-width="2"/>
      <circle class="stk-btn-bomb" cx="96" cy="62" r="7.2" fill="url(#btnAmb)" stroke="#1a1004" stroke-width="1.3"/>
      <circle class="stk-btn-msl" cx="96" cy="86" r="7.6" fill="url(#btnRed)" stroke="#1a0806" stroke-width="1.3"/>
      <rect class="stk-trigger" x="74" y="92" width="8" height="18" rx="3" fill="#2a313a" stroke="#07090c"/>
      <g class="stk-hand">
        <path d="M118 168 C138 154 150 128 146 104 C142 86 128 78 116 86 L108 96 C118 108 120 128 112 146 C104 160 96 170 86 176 L78 168 C70 150 74 128 86 114 L80 104 C64 116 58 142 66 164 C74 184 96 190 118 168 Z" fill="url(#gloveR)" stroke="#0c0a08" stroke-width="1.6"/>
        <path d="M124 118 C132 108 138 112 140 122" fill="none" stroke="#c4b48a" stroke-opacity=".3" stroke-width="2"/>
        <g class="stk-fingers">
          <path d="M86 114 C78 108 74 98 80 90 C88 96 92 106 90 114 Z" fill="#2f281c" stroke="#0c0a08" stroke-width="1"/>
          <path d="M96 108 C90 98 90 86 98 80 C106 88 106 100 102 110 Z" fill="#2f281c" stroke="#0c0a08" stroke-width="1"/>
          <path d="M108 112 C106 100 110 88 120 86 C124 96 120 108 114 116 Z" fill="#2f281c" stroke="#0c0a08" stroke-width="1"/>
        </g>
        <g class="stk-index">
          <path d="M78 108 C68 100 64 86 72 76 C82 84 86 98 84 110 Z" fill="#3a3224" stroke="#0c0a08" stroke-width="1.2"/>
        </g>
        <g class="stk-thumb">
          <path d="M108 96 C118 86 128 90 130 102 C122 108 112 106 108 96 Z" fill="#3a3224" stroke="#0c0a08" stroke-width="1.2"/>
        </g>
        <path d="M118 160 C132 176 128 198 108 206 L86 200 C104 190 114 176 118 160 Z" fill="#2a2418" stroke="#0c0a08" stroke-width="1.3"/>
      </g>
    </g>
  </svg>
</div>`;

export function mountThrottle(root) {
  if (!root) return;
  const img = root.querySelector(".hotas-img");
  if (img) img.remove();
  if (!root.querySelector(".hotas-thr-rig")) root.insertAdjacentHTML("afterbegin", THR_HTML);
}

export function mountStickRig(root) {
  if (!root) return;
  root.innerHTML = `<div class="stick-persp">${STK_HTML}</div>`;
}

export function paintHotas({ throttle = 0.35, pitch = 0, roll = 0, invertPitch = false, gun = false, missile = false, bomb = false } = {}) {
  const t = Math.max(0, Math.min(1, throttle));
  const slider = document.querySelector("#thr .thr-slider");
  if (slider) {
    const travel = 78;
    const y = (0.5 - t) * travel;
    slider.setAttribute("transform", `translate(0 ${y.toFixed(2)})`);
  }
  const led = document.querySelector("#thr .thr-led-bar");
  if (led) led.setAttribute("width", String(8 + t * 14));
  const pivot = document.querySelector("#stick .stk-pivot");
  if (pivot) {
    const pd = invertPitch ? -1 : 1;
    const push = pitch * pd;
    const rx = (-8 + -push * 16).toFixed(2);
    const rz = (roll * 18).toFixed(2);
    pivot.style.transformOrigin = "96px 206px";
    pivot.style.transform = `rotate(${rz}deg) skewX(${(-roll * 6).toFixed(2)}deg) translateY(${(push * 6).toFixed(1)}px)`;
    pivot.setAttribute("data-rx", rx);
  }
  const rig = document.querySelector("#stick .hotas-stk-rig");
  if (rig) {
    rig.classList.toggle("gun-fire", !!gun);
    rig.classList.toggle("msl-fire", !!missile);
    rig.classList.toggle("bomb-fire", !!bomb);
  }
}
