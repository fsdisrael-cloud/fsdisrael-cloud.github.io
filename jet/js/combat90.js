// Build 90: terrain missions, combo callouts, escalating waves, Red Ace rival.
import * as THREE from "three";

export const SCENE_MISSIONS = {
  city: { title: "CITY STRIKE", obj: "CLEAR ROOFTOP SAMS & INTERCEPT HOSTILES" },
  desert: { title: "OASIS RAID", obj: "DESTROY DESERT OUTPOSTS & GUARD THE OASIS" },
  carrier: { title: "STORM CARRIER", obj: "DEFEND THE FLEET IN ZERO VISIBILITY" },
  island: { title: "ISLAND ASSAULT", obj: "NEUTRALIZE RADAR BASES & AIR PATROLS" },
};

export function missionForScene(presetId) {
  return SCENE_MISSIONS[presetId] || null;
}

export function killCallout(kind, ace) {
  if (ace) return "ACE DOWN";
  if (kind === "jet") return "SPLASH ONE";
  return "TARGET DESTROYED";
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
    el.textContent = "COMBO x" + combo;
    el.classList.add("on");
  } else {
    el.classList.remove("on");
  }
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
    toast: n >= 4 ? "HEAVY WAVE " + n + " INBOUND" : "WAVE " + n + " INBOUND",
  };
}
