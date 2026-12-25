// Build 81: articulated infantry platoons, technicals, APCs, SAM trucks for chopper CAS.
import * as THREE from "three";

export function soldierMesh(cover) {
  const g = new THREE.Group();
  const cloth = new THREE.MeshStandardMaterial({ color: cover ? 0x2e3428 : 0x3c4430, roughness: 0.88, metalness: 0.04 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xc4a882, roughness: 0.7 });
  const gear = new THREE.MeshStandardMaterial({ color: 0x1c2018, roughness: 0.7, metalness: 0.12 });
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.52, 0.22), cloth);
  torso.position.y = 0.92; g.add(torso);
  const hips = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 0.2), cloth);
  hips.position.y = 0.62; g.add(hips);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), skin);
  head.position.y = 1.28; g.add(head);
  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), cloth);
  helm.position.y = 1.34; helm.scale.set(1, 0.62, 1.05); g.add(helm);
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.32, 0.12), gear);
  pack.position.set(0, 0.94, 0.16); g.add(pack);
  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.38, 3, 6), cloth);
    arm.position.set(s * 0.26, 0.9, 0); arm.rotation.z = s * 0.18; g.add(arm);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.42, 3, 6), cloth);
    leg.position.set(s * 0.1, 0.32, 0); g.add(leg);
  }
  const rifle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.72), gear);
  rifle.position.set(0.16, 0.86, -0.28); g.add(rifle);
  g.userData.radius = 1.5;
  g.userData.limbs = true;
  return g;
}

function wheel(parent, x, z) {
  const w = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.18, 10), new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.8 }));
  w.rotation.z = Math.PI / 2; w.position.set(x, 0.28, z); parent.add(w);
}

export function technicalMesh() {
  const g = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({ color: 0x6a5a38, roughness: 0.68, metalness: 0.12 });
  const cabM = new THREE.MeshStandardMaterial({ color: 0x3a4030, roughness: 0.55, metalness: 0.18 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.55, 3.5), paint);
  body.position.y = 0.58; g.add(body);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.72, 1.15), cabM);
  cab.position.set(0, 1.18, 0.85); g.add(cab);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.38, 0.08), new THREE.MeshPhysicalMaterial({ color: 0x88b8c8, transparent: true, opacity: 0.45, roughness: 0.08, metalness: 0.1 }));
  glass.position.set(0, 1.28, 1.4); g.add(glass);
  const bed = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 1.5), paint);
  bed.position.set(0, 0.92, -0.85); g.add(bed);
  const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.45, 8), new THREE.MeshStandardMaterial({ color: 0x222, metalness: 0.65 }));
  gun.rotation.x = Math.PI / 2; gun.position.set(0, 1.42, -0.55); g.add(gun);
  wheel(g, -0.82, 1.05); wheel(g, 0.82, 1.05); wheel(g, -0.82, -1.15); wheel(g, 0.82, -1.15);
  g.userData.radius = 4.2;
  return g;
}

export function apcMesh() {
  const g = new THREE.Group();
  const armor = new THREE.MeshStandardMaterial({ color: 0x3e4634, roughness: 0.62, metalness: 0.28 });
  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.85, 4.1), armor);
  hull.position.y = 0.78; g.add(hull);
  const glacis = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.42, 1.1), armor);
  glacis.position.set(0, 1.05, 1.55); glacis.rotation.x = -0.35; g.add(glacis);
  const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.55, 0.38, 10), armor);
  turret.position.set(0, 1.38, 0.1); g.add(turret);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 8), new THREE.MeshStandardMaterial({ color: 0x222, metalness: 0.6 }));
  barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 1.4, -0.85); g.add(barrel);
  for (const z of [-1.35, -0.45, 0.5, 1.4]) { wheel(g, -1.05, z); wheel(g, 1.05, z); }
  g.userData.radius = 5;
  return g;
}

export function samTruckMesh() {
  const g = technicalMesh();
  const rack = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.42, 1.9), new THREE.MeshStandardMaterial({ color: 0x343c30, metalness: 0.42, roughness: 0.45 }));
  rack.position.set(0, 1.38, -0.55); g.add(rack);
  for (const s of [-1, 1]) {
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.7, 8), new THREE.MeshStandardMaterial({ color: 0x4a5244, metalness: 0.5 }));
    tube.rotation.x = Math.PI / 2 - 0.35; tube.position.set(s * 0.32, 1.72, -0.45); g.add(tube);
  }
  g.userData.radius = 5.2;
  return g;
}

export function spawnCasForces(api) {
  const { addTarget, landSpot, groundAt, zone, rng, player, missionKind } = api;
  const spawned = [];
  const origin = player?.pos || zone;
  const squads = missionKind === "cas" ? 4 : 3;
  for (let p = 0; p < squads; p++) {
    const c = landSpot(origin.x, origin.z, 280 + p * 180, 1600 + p * 400) || landSpot(zone.x, zone.z, 400, 2800);
    if (!c) continue;
    const hd = rng() * Math.PI * 2;
    for (let s = 0; s < 8; s++) {
      const ox = Math.sin(hd) * (s % 4) * 7 + Math.cos(hd) * Math.floor(s / 4) * 9;
      const oz = Math.cos(hd) * (s % 4) * 7 - Math.sin(hd) * Math.floor(s / 4) * 9;
      const pos = new THREE.Vector3(c.x + ox, 0, c.z + oz);
      pos.y = groundAt(pos.x, pos.z);
      const t = addTarget("infantry", soldierMesh(false), pos, { hp: 2, heading: hd, squad: p, cover: false, role: s === 7 ? "manpads" : s === 6 ? "rpg" : "rifle" });
      t.speed = 4 + rng() * 2;
      spawned.push(t);
    }
  }
  const trucks = missionKind === "convoy" ? 6 : 4;
  for (let i = 0; i < trucks; i++) {
    const c = landSpot(origin.x, origin.z, 500, 2400);
    if (!c) continue;
    const mesh = i === trucks - 1 ? samTruckMesh() : i % 2 ? apcMesh() : technicalMesh();
    const t = addTarget("tank", mesh, c, { heading: rng() * Math.PI * 2, hp: i === trucks - 1 ? 8 : 5, cas: i === trucks - 1 ? "sam" : "tech" });
    t.speed = 7 + rng() * 3;
    spawned.push(t);
  }
  return spawned;
}

export function updateCasForces(targets, dt, player, helpers) {
  if (!player) return;
  const { enemyShot, launchSam, groundAt } = helpers;
  for (const t of targets) {
    if (!t.alive) continue;
    if (t.kind === "infantry") {
      const d = t.pos.distanceTo(player.pos);
      t.t += dt;
      const bob = Math.sin(t.t * 8) * 0.04;
      if (d < 900) {
        t.cover = true;
        const side = (t.squad || 0) % 2 ? 1 : -1;
        t.pos.x += Math.sin(t.heading + 1.2) * side * 5.2 * dt;
        t.pos.z += Math.cos(t.heading + 1.2) * side * 5.2 * dt;
        t.pos.y = groundAt(t.pos.x, t.pos.z);
        t.obj.scale.y = (t.obj.scale.x || 3.4) * 0.72;
      } else {
        t.pos.x += Math.sin(t.heading) * t.speed * dt;
        t.pos.z += Math.cos(t.heading) * t.speed * dt;
        t.pos.y = groundAt(t.pos.x, t.pos.z) + bob;
        t.obj.scale.y = t.obj.scale.x || 3.4;
      }
      t.obj.position.copy(t.pos);
      t.obj.rotation.y = t.heading;
      t.cool -= dt;
      if (d < 780 && t.cool <= 0) {
        t.cool = t.role === "manpads" ? 7 + Math.random() * 4 : t.role === "rpg" ? 1.6 + Math.random() * 0.8 : 0.28 + Math.random() * 0.32;
        if (t.role === "manpads") launchSam?.(t, "site");
        else enemyShot?.(t.pos.clone().add(new THREE.Vector3(0, 1.35, 0)), t.role === "rpg" ? 0.05 : 0.07);
      }
    } else if (t.cas === "tech" || t.cas === "sam") {
      t.pos.x += Math.sin(t.heading) * (t.speed || 6) * dt;
      t.pos.z += Math.cos(t.heading) * (t.speed || 6) * dt;
      t.pos.y = groundAt(t.pos.x, t.pos.z);
      t.obj.position.copy(t.pos);
      t.obj.rotation.y = t.heading;
      const d = t.pos.distanceTo(player.pos);
      t.cool -= dt;
      if (d < 1400 && t.cool <= 0) {
        t.cool = t.cas === "sam" ? 8 : 0.26;
        if (t.cas === "sam") launchSam?.(t, "site");
        else enemyShot?.(t.pos.clone().add(new THREE.Vector3(0, 1.6, 0)), 0.07);
      }
    }
  }
}
