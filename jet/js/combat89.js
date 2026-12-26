// Build 89: dogfight signatures — afterburner/contrail, damage smoke, gift light shafts.
import * as THREE from "three";

export function attachJetSignature(t) {
  if (!t?.obj || t.sigJet89) return;
  const g = new THREE.Group();
  g.name = "jetSig89";
  const burner = new THREE.Mesh(
    new THREE.ConeGeometry(0.72, 6.2, 8),
    new THREE.MeshBasicMaterial({ color: 0xff6a18, transparent: true, opacity: 0.96, fog: false, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  burner.rotation.x = Math.PI / 2;
  burner.position.set(0, 0, 6.8);
  burner.name = "ab89";
  g.add(burner);
  const core = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 4.0, 6),
    new THREE.MeshBasicMaterial({ color: 0xfff4d0, transparent: true, opacity: 0.98, fog: false, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  core.rotation.x = Math.PI / 2;
  core.position.set(0, 0, 6.3);
  g.add(core);
  t.obj.add(g);
  t.sigJet89 = g;
  t.contrail = [];
  t.smokeRib = [];
}

export function tickJetSignature(t, scene, elapsed, puff) {
  if (!t?.alive || t.heli) return;
  attachJetSignature(t);
  const ab = t.sigJet89?.getObjectByName("ab89");
  if (ab) {
    const k = 0.82 + 0.28 * Math.sin(elapsed * 18);
    ab.scale.set(k, 1.25 + k * 0.5, k);
    ab.material.opacity = 0.82 + 0.18 * k;
  }
  if (puff && (t.ct89 = (t.ct89 || 0) - 0.016) <= 0) {
    t.ct89 = 0.08;
    const back = new THREE.Vector3(0, 0.15, 8.4).applyEuler(t.obj.rotation).add(t.pos);
    puff(back, new THREE.Vector3((Math.random() - 0.5) * 1.4, 1.2, 6), 2.4, 11, 2.6, 0xd8dee6);
    puff(back.clone().add(new THREE.Vector3(0, 0.4, 2.2)), null, 1.8, 8, 2.1, 0xb8c0c8);
    const tipL = new THREE.Vector3(-5.4, 0, 2.2).applyEuler(t.obj.rotation).add(t.pos);
    const tipR = new THREE.Vector3(5.4, 0, 2.2).applyEuler(t.obj.rotation).add(t.pos);
    puff(tipL, null, 1.9, 8, 2.2, 0xf4f8ff);
    puff(tipR, null, 1.9, 8, 2.2, 0xf4f8ff);
    if (t.hp < (t.maxHp || 4) * 0.55) {
      puff(t.pos.clone().add(new THREE.Vector3(0, 1, 2)), new THREE.Vector3(0, 6, 0), 2.6, 11, 2.4, 0x1a1a1c);
    }
  }
}

export function addGiftShaft(mesh) {
  if (!mesh || mesh.userData.shaft89) return mesh;
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.38, 22, 8, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x7af0ff, transparent: true, opacity: 0.08, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false })
  );
  shaft.position.y = 10;
  shaft.name = "shaft89";
  mesh.add(shaft);
  const gold = new THREE.Mesh(
    new THREE.TorusGeometry(2.15, 0.045, 6, 20),
    new THREE.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.42, fog: false })
  );
  gold.rotation.x = Math.PI / 2;
  gold.name = "goldRing89";
  mesh.add(gold);
  mesh.scale.multiplyScalar(0.28);
  mesh.userData.shaft89 = shaft;
  return mesh;
}

export function tickGiftShaft(mesh, t) {
  if (!mesh) return;
  const shaft = mesh.userData.shaft89;
  if (shaft) {
    shaft.material.opacity = 0.07 + 0.04 * Math.sin(t * 3.2);
    shaft.rotation.y = t * 0.4;
  }
  const ring = mesh.getObjectByName("goldRing89");
  if (ring) {
    ring.rotation.z = t * 0.8;
    ring.scale.setScalar(1 + 0.08 * Math.sin(t * 4));
  }
}

export function corridorGiftPoint(player, groundAt, i) {
  const yaw = player.yaw || 0;
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  const dist = 380 + (i % 5) * 140;
  const side = ((i % 3) - 1) * 28;
  const x = player.pos.x + fx * dist - fz * side;
  const z = player.pos.z + fz * dist + fx * side;
  const flyY = player.pos?.y || 220;
  const y = Math.max((groundAt ? groundAt(x, z) : 0) + 48, flyY + ((i % 3) - 1) * 10);
  return { x, y, z };
}
