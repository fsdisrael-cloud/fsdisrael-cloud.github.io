// Build 90: terrain missions, combo callouts, escalating waves, Red Ace rival.
import * as THREE from "three";

export const SCENE_MISSIONS = {
  city: { title: "CITY STRIKE", obj: "CLEAR ROOFTOP SAMS & INTERCEPT HOSTILES" },
  citynight: { title: "CITY NIGHT", obj: "CLEAR ROOFTOP SAMS & INTERCEPT HOSTILES" },
  desert: { title: "OASIS RAID", obj: "DESTROY DESERT OUTPOSTS & GUARD THE OASIS" },
  carrier: { title: "STORM CARRIER", obj: "DEFEND THE FLEET IN ZERO VISIBILITY" },
  island: { title: "ISLAND ASSAULT", obj: "NEUTRALIZE RADAR BASES & AIR PATROLS" },
  xitropolin: { title: "XITROPOLIN", obj: "CLEAR DRONES, CHOPPERS, TRUCKS AND COASTAL BOATS" },
};

export function missionForScene(presetId) {
  return SCENE_MISSIONS[presetId] || null;
}

export function killCallout(kind, ace, combo = 1, pts = 0) {
  if (ace) return "ACE STREAK";
  if (combo >= 3) return "ACE STREAK";
  if (combo === 2) return "DOUBLE KILL";
  const n = Math.max(0, pts | 0);
  return n ? `TARGET DESTROYED +${n}` : "TARGET DESTROYED";
}

export function showArcadeCallout(text, kind = "good") {
  let el = document.getElementById("b90-callout");
  if (!el) {
    el = document.createElement("div");
    el.id = "b90-callout";
    el.className = "b90-callout";
    document.getElementById("hud")?.appendChild(el) || document.body.appendChild(el);
  }
  el.textContent = String(text || "").toUpperCase();
  el.dataset.kind = kind;
  el.classList.remove("on");
  void el.offsetWidth;
  el.classList.add("on");
  clearTimeout(el._fade);
  el._fade = setTimeout(() => { el.classList.remove("on"); }, 1600);
}

export function showComboHud(combo) {
  let el = document.getElementById("b90-combo");
  if (!el) {
    el = document.createElement("div");
    el.id = "b90-combo";
    el.className = "b90-combo";
    document.getElementById("hud")?.appendChild(el) || document.body.appendChild(el);
  }
  if (combo >= 2) {
    const txt = "COMBO x" + combo;
    if (el.textContent !== txt) el.textContent = txt;
    if (!el.classList.contains("on")) el.classList.add("on");
  } else if (el.classList.contains("on")) {
    el.classList.remove("on");
  }
}

export function rankForWave({ kills = 0, maxCombo = 1, damage = 0, landed = false } = {}) {
  const score = kills * 12 + maxCombo * 8 + (landed ? 18 : 0) - Math.min(40, damage * 0.35);
  if (score >= 70 && maxCombo >= 3 && damage < 28) return "S";
  if (score >= 36) return "A";
  return "B";
}

export function saveBestRun(score, wave) {
  try {
    const best = Math.max(score | 0, parseInt(localStorage.getItem("jet-best") || "0", 10) || 0);
    localStorage.setItem("jet-best", String(best));
    const hi = Math.max(wave | 0, parseInt(localStorage.getItem("jet-best-wave") || "1", 10) || 1);
    localStorage.setItem("jet-best-wave", String(hi));
    return { best, wave: hi };
  } catch {
    return { best: score | 0, wave: wave | 0 };
  }
}

export function showWaveBanner(info, onNext) {
  let el = document.getElementById("b91-wave");
  if (!el) {
    el = document.createElement("div");
    el.id = "b91-wave";
    el.className = "b91-wave";
    el.innerHTML = `<div class="b91-wave-card">
      <small class="b91-wave-kicker"></small>
      <b class="b91-wave-title"></b>
      <div class="b91-wave-rank"></div>
      <div class="b91-wave-stats"></div>
      <button type="button" class="b91-wave-next">NEXT WAVE</button>
    </div>`;
    (document.getElementById("hud") || document.body).appendChild(el);
  }
  const rank = info.rank || "B";
  el.querySelector(".b91-wave-kicker").textContent = info.landed ? "CARRIER LANDING" : "WAVE " + (info.wave || 1);
  el.querySelector(".b91-wave-title").textContent = info.landed ? "TRAP COMPLETE" : "WAVE CLEARED";
  el.querySelector(".b91-wave-rank").textContent = "RANK " + rank;
  el.querySelector(".b91-wave-rank").dataset.rank = rank;
  el.querySelector(".b91-wave-stats").innerHTML =
    `<span>KILLS <b>${info.kills | 0}</b></span>` +
    `<span>MAX COMBO <b>x${Math.max(1, info.maxCombo | 0)}</b></span>` +
    `<span>SCORE <b>${String(Math.max(0, info.score | 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}</b></span>` +
    `<span>WAVE BONUS <b>+${info.bonus | 0}</b></span>`;
  el.classList.add("on");
  const btn = el.querySelector(".b91-wave-next");
  const go = (e) => { e?.preventDefault?.(); e?.stopPropagation?.(); hideWaveBanner(); try { onNext?.(); } catch { /* ignore */ } };
  btn.onclick = go;
  el.onclick = (e) => { if (e.target === el || e.target === btn) go(e); };
  clearTimeout(el._auto);
  el._auto = setTimeout(go, 5200);
  return el;
}

export function hideWaveBanner() {
  const el = document.getElementById("b91-wave");
  if (!el) return;
  clearTimeout(el._auto);
  el.classList.remove("on");
}

export function paintAceBar(ace) {
  let el = document.getElementById("b91-ace");
  if (!el) {
    el = document.createElement("div");
    el.id = "b91-ace";
    el.className = "b91-ace";
    el.innerHTML = `<small>RED ACE</small><i><b></b></i>`;
    (document.getElementById("hud") || document.body).appendChild(el);
  }
  if (!ace || !ace.alive) { if (el.classList.contains("on")) el.classList.remove("on"); return; }
  const hp = Math.max(0, (ace.hp || 0) / Math.max(1, ace.maxHp || 14));
  const w = (hp * 100).toFixed(1) + "%";
  const bar = el.querySelector("b");
  if (bar && bar.style.width !== w) bar.style.width = w;
  if (!el.classList.contains("on")) el.classList.add("on");
}

export function dressRedAce(obj) {
  if (!obj || obj.userData.redAce90) return obj;
  obj.userData.redAce90 = true;
  obj.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) {
      if (!m || m.userData?.skipSkin) continue;
      if (m.color) m.color.setHex(0xc41418);
      if (m.emissive) { m.emissive.setHex(0xff2a18); m.emissiveIntensity = Math.max(m.emissiveIntensity || 0, 0.72); }
      if (m.metalness != null) m.metalness = Math.min(0.92, (m.metalness || 0.4) + 0.18);
    }
  });
  const trimM = new THREE.MeshBasicMaterial({ color: 0xff2a22, toneMapped: false, fog: false });
  const glowM = new THREE.MeshBasicMaterial({ color: 0xff3a28, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 7.4), trimM);
  stripe.position.set(0, 1.15, 0.4);
  stripe.name = "aceTrim90";
  obj.add(stripe);
  for (const s of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.06, 0.22), trimM.clone());
    wing.position.set(s * 3.4, 0.12, 0.6);
    obj.add(wing);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), glowM.clone());
    tip.position.set(s * 6.1, 0.05, 1.4);
    obj.add(tip);
  }
  const halo = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.06, 8, 24), glowM);
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 0.4;
  halo.name = "aceHalo90";
  obj.add(halo);
  const beacon = obj.userData.beacon;
  if (beacon?.material?.color) beacon.material.color.setHex(0xff2018);
  return obj;
}

export function tickRedAce(t, dt, player, enemyFlares) {
  if (!t?.alive || !t.redAce || !player) return;
  t.aceT = (t.aceT || 0) + dt;
  t.speed = Math.max(t.speed || 140, 168);
  const halo = t.obj?.getObjectByName("aceHalo90");
  if (halo) {
    halo.rotation.z = t.aceT * 2.4;
    halo.material.opacity = 0.55 + 0.3 * Math.sin(t.aceT * 8);
  }
  if ((t.aceFlareCd = (t.aceFlareCd || 0) - dt) <= 0 && t.pos.distanceTo(player.pos) < 1400) {
    t.aceFlareCd = 2.4 + Math.random() * 1.2;
    t.breakT = 1.4;
    t.breakDir = Math.random() < 0.5 ? -1 : 1;
    t.jinkAmp = 0.55;
    try { enemyFlares?.(t, null); } catch { /* ignore */ }
  }
}

export function wavePlan(wave) {
  const n = Math.max(1, wave | 0);
  return {
    wave: n,
    atOnce: Math.min(6, 2 + n),
    jets: 1 + Math.min(3, n),
    quota: Math.min(8, 2 + n),
    bonus: 400 + n * 180,
    toast: n >= 4 ? "HEAVY WAVE " + n + " INBOUND" : "WAVE " + n + " INBOUND",
  };
}
