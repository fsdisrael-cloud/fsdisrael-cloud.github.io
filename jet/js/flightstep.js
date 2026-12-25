// Body-axis flight step. Quaternion is [x, y, z, w].
// Local +X is right, local -Z is the nose. Velocity is the nose times speed.
// Pull (positive pitch rate) rotates about the jet's own right axis.
// Roll (positive) rotates about the nose and keeps going through 360.

export const PITCH_RATE = 1.85;
export const ROLL_RATE = 3.3;

export function expoStick(v, p = 2.4) {
  const dz = 0.03;
  const a = Math.min(1, Math.abs(v));
  if (a <= dz) return 0;
  const n = (a - dz) / (1 - dz);
  // b73: snappier mid-stick with fine aim, tighter pull
  const u = 0.34 * n + 0.66 * (n ** Math.max(1.65, p));
  return Math.sign(v) * Math.min(1, u);
}

const dq = [0, 0, 0, 1];

function mul(a, b) {
  const ax = a[0], ay = a[1], az = a[2], aw = a[3];
  const bx = b[0], by = b[1], bz = b[2], bw = b[3];
  a[0] = aw * bx + ax * bw + ay * bz - az * by;
  a[1] = aw * by - ax * bz + ay * bw + az * bx;
  a[2] = aw * bz + ax * by - ay * bx + az * bw;
  a[3] = aw * bw - ax * bx - ay * by - az * bz;
}

function axis(out, x, y, z, ang) {
  const h = ang * 0.5, s = Math.sin(h);
  out[0] = x * s;
  out[1] = y * s;
  out[2] = z * s;
  out[3] = Math.cos(h);
}

function norm(a) {
  const n = Math.hypot(a[0], a[1], a[2], a[3]) || 1;
  a[0] /= n; a[1] /= n; a[2] /= n; a[3] /= n;
}

/** Frame-rate-independent rate. Released pitch coasts (the turn keeps going). Released roll stops sooner, but the bank stays where it is. */
/** Bank-to-turn: when banked past 15°, pull adds coordinated yaw toward the lift vector. */
export function bankToTurn(bank, pull, pitchRate = PITCH_RATE) {
  if (Math.abs(bank) < 0.26) return 0;
  return 0.35 * Math.sin(bank) * Math.max(0, pull) * pitchRate;
}

export function inducedDrag(pull, bank, brake = 0) {
  return 0.18 * pull * pull * (1 + 0.5 * Math.abs(bank)) + brake * 0.22;
}

export function coastRates(st, dt, pitchStick, rollStick) {
  const pitCmd = expoStick(pitchStick, 2.2) * PITCH_RATE;
  const rollCmd = expoStick(rollStick, 2.0) * ROLL_RATE;
  const pAbs = Math.abs(pitchStick), rAbs = Math.abs(rollStick);
  // Smooth aerodynamic damping: crisp response on input, gradual natural settling on release (never abrupt, never stuck)
  const pK = 1 - Math.exp(-dt * (pAbs > 0.7 ? 24 : pAbs > 0.001 ? 16 : 2.6));
  const rK = 1 - Math.exp(-dt * (rAbs > 0.7 ? 26 : rAbs > 0.001 ? 17 : 3.4));
  st.pitch += (pitCmd - st.pitch) * pK;
  st.roll += (rollCmd - st.roll) * rK;
  return st;
}

/** Rotate q by body rates (rad/s) for dt seconds. Mutates q. */
export function stepBody(q, dt, pitchRate, rollRate) {
  if (pitchRate) {
    axis(dq, 1, 0, 0, pitchRate * dt);
    mul(q, dq);
  }
  if (rollRate) {
    axis(dq, 0, 0, -1, rollRate * dt);
    mul(q, dq);
  }
  norm(q);
  return q;
}

export function rotate(q, x, y, z) {
  const ix = q[3] * x + q[1] * z - q[2] * y;
  const iy = q[3] * y + q[2] * x - q[0] * z;
  const iz = q[3] * z + q[0] * y - q[1] * x;
  const iw = -q[0] * x - q[1] * y - q[2] * z;
  return [
    ix * q[3] + iw * -q[0] + iy * -q[2] - iz * -q[1],
    iy * q[3] + iw * -q[1] + iz * -q[0] - ix * -q[2],
    iz * q[3] + iw * -q[2] + ix * -q[1] - iy * -q[0]
  ];
}

/** If a jet that just passed is in the player's face and flying the other way, park it ahead on the same heading. Otherwise leave its real path alone. */
export function chaseSlot(player, enemy) {
  const fx = player.fx, fy = player.fy, fz = player.fz;
  const dx = enemy.x - player.x, dy = enemy.y - player.y, dz = enemy.z - player.z;
  const d = Math.hypot(dx, dy, dz) || 1;
  const same = enemy.fx * fx + enemy.fy * fy + enemy.fz * fz;
  const ahead = (dx * fx + dy * fy + dz * fz) / d;
  if (d < 480 && same < 0.25) {
    const dist = 920;
    return {
      x: player.x + fx * dist,
      y: player.y + 40,
      z: player.z + fz * dist,
      yaw: player.yaw,
      moved: true
    };
  }
  return { moved: false, ahead, same, d };
}

/** Enemy shots only start in front of the player, aimed at him, slow enough to see. */
export function frontalMissile(shooter, player) {
  const dx = shooter.x - player.x, dy = shooter.y - player.y, dz = shooter.z - player.z;
  const d = Math.hypot(dx, dy, dz) || 1;
  const ahead = (dx * player.fx + dy * player.fy + dz * player.fz) / d;
  if (ahead < 0.08 || d < 240 || d > 3400) return null;
  const speed = 104;
  const ax = -dx / d, ay = -dy / d, az = -dz / d;
  return { x: shooter.x, y: shooter.y, z: shooter.z, vx: ax * speed, vy: ay * speed, vz: az * speed, speed };
}

export function noseOf(q) { return rotate(q, 0, 0, -1); }
export function rightOf(q) { return rotate(q, 1, 0, 0); }
export function headingOf(n) { return Math.atan2(-n[0], -n[2]); }
