// Build 80: infantry platoons, technicals, convoys for chopper CAS.
import * as THREE from "three";

function soldierMesh(cover) {
  const g = new THREE.Group();
  const cloth = new THREE.MeshStandardMaterial({ color: cover ? 0x3a4030 : 0x4a5238, roughness: 0.86, metalness: 0.04 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xc4a882, roughness: 0.7 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.7, 3, 6), cloth);
  body.position.y = 0.7; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), skin);
  head.position.y = 1.22; g.add(head);
  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), cloth);
  helm.position.y = 1.28; helm.scale.y = 0.7; g.add(helm);
  g.userData.radius = 1.4;
  return g;
}

function technicalMesh() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.7, 3.4), new THREE.MeshStandardMaterial({ color: 0x6a5a38, roughness: 0.7 }));
  body.position.y = 0.55; g.add(body);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.7, 1.1), new THREE.MeshStandardMaterial({ color: 0x3a4030, roughness: 0.6 }));
  cab.position.set(0, 1.15, 0.7); g.add(cab);
  const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.3, 6), new THREE.MeshStandardMaterial({ color: 0x222, metalness: 0.6 }));
  gun.rotation.x = Math.PI / 2; gun.position.set(0, 1.35, -0.6); g.add(gun);
  g.userData.radius = 4;
  return g;
}

function samTruckMesh() {
  const g = technicalMesh();
  const rack = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.5, 1.8), new THREE.MeshStandardMaterial({ color: 0x3a4438, metalness: 0.4 }));
  rack.position.set(0, 1.35, -0.5); g.add(rack);
  g.userData.radius = 5;
  return g;
}

export function spawnCasForces(api) {
  const { addTarget, landSpot, groundAt, zone, rng, player } = api;
  const spawned = [];
  const origin = player?.pos || zone;
  for (let p = 0; p < 3; p++) {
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
  for (let i = 0; i < 4; i++) {
    const c = landSpot(origin.x, origin.z, 500, 2400);
    if (!c) continue;
    const t = addTarget("tank", i === 3 ? samTruckMesh() : technicalMesh(), c, { heading: rng() * Math.PI * 2, hp: i === 3 ? 8 : 5, cas: i === 3 ? "sam" : "tech" });
    t.speed = 7 + rng() * 3;
    spawned.push(t);
  }
  return spawned;
}

export function updateCasForces(targets, dt, player, helpers) {
  if (!player) return;
  const { enemyShot, launchSam, groundAt, elapsed } = helpers;
  for (const t of targets) {
    if (!t.alive) continue;
    if (t.kind === "infantry") {
      const d = t.pos.distanceTo(player.pos);
      t.t += dt;
      if (d < 900) {
        t.cover = true;
        const side = (t.squad || 0) % 2 ? 1 : -1;
        t.pos.x += Math.sin(t.heading + 1.2) * side * 6 * dt;
        t.pos.z += Math.cos(t.heading + 1.2) * side * 6 * dt;
        t.pos.y = groundAt(t.pos.x, t.pos.z);
        t.obj.scale.y = t.obj.scale.x || 3.4;
      } else {
        t.pos.x += Math.sin(t.heading) * t.speed * dt;
        t.pos.z += Math.cos(t.heading) * t.speed * dt;
        t.pos.y = groundAt(t.pos.x, t.pos.z);
        t.obj.scale.y = t.obj.scale.x || 3.4;
      }
      t.obj.position.copy(t.pos);
      t.obj.rotation.y = t.heading;
      t.cool -= dt;
      if (d < 780 && t.cool <= 0) {
        t.cool = t.role === "manpads" ? 7 + Math.random() * 4 : 0.35 + Math.random() * 0.4;
        if (t.role === "manpads") launchSam?.(t, "site");
        else enemyShot?.(t.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), t.role === "rpg" ? 0.12 : 0.08);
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
        t.cool = t.cas === "sam" ? 8 : 0.28;
        if (t.cas === "sam") launchSam?.(t, "site");
        else enemyShot?.(t.pos.clone().add(new THREE.Vector3(0, 1.6, 0)), 0.07);
      }
    }
  }
}
