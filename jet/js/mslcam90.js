// Build 90: missile / bomb nose-chase camera for the MSL CAM picture-in-picture.
import * as THREE from "three";

const _fwd = new THREE.Vector3();
const _to = new THREE.Vector3();

export function noseCamPose(obj, tgt, camP, lookAt) {
  if (!obj?.p) return false;
  _fwd.copy(obj.v || _fwd.set(0, 0, -1));
  if (_fwd.lengthSq() < 1e-4) {
    if (tgt?.pos) _fwd.subVectors(tgt.pos, obj.p);
    else _fwd.set(0, 0, -1);
  }
  if (_fwd.lengthSq() < 1e-4) _fwd.set(0, 0, -1);
  _fwd.normalize();
  // Sit on the projectile nose, looking downrange so the target rushes in.
  camP.copy(obj.p).addScaledVector(_fwd, 2.15);
  camP.y += 0.18;
  if (tgt?.pos) lookAt.copy(tgt.pos);
  else lookAt.copy(obj.p).addScaledVector(_fwd, 90);
  return true;
}

export function noseCamFov(dist) {
  const close = Math.max(0, Math.min(1, 1 - (dist || 0) / 1400));
  return 46 - close * 10;
}

export function boomCamPose(boomP, lastV, camP) {
  _fwd.copy(lastV || _fwd.set(0, 0, -1));
  if (_fwd.lengthSq() < 1e-4) _fwd.set(0, 0, -1); else _fwd.normalize();
  camP.copy(boomP).addScaledVector(_fwd, -8);
  camP.y += 3.2;
}
