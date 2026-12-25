import assert from "assert";
import { stepBody, coastRates, noseOf, rightOf, headingOf, chaseSlot, frontalMissile, rotate, PITCH_RATE, ROLL_RATE } from "../js/flightstep.js";

function ident() { return [0, 0, 0, 1]; }
function wrap(a) {
  let x = a;
  while (x > Math.PI) x -= Math.PI * 2;
  while (x < -Math.PI) x += Math.PI * 2;
  return x;
}

// Bank 90° right, then pull. Heading must swing toward that wing. Altitude barely changes.
{
  const q = ident();
  const dt = 1 / 120;
  for (let t = 0; t < (Math.PI / 2) / ROLL_RATE; t += dt) stepBody(q, dt, 0, ROLL_RATE);
  const before = headingOf(noseOf(q));
  let y = 0, horiz = 0;
  const speed = 200;
  for (let t = 0; t < 0.7; t += dt) {
    stepBody(q, dt, PITCH_RATE, 0);
    const n = noseOf(q);
    y += n[1] * speed * dt;
    horiz += Math.hypot(n[0], n[2]) * speed * dt;
  }
  const turned = wrap(headingOf(noseOf(q)) - before);
  const right = rightOf(q);
  assert.ok(right[1] < -0.3, "still banked right, right wing down, got " + right[1]);
  // In this world a turn to the right decreases yaw (same sign as headingErr > 0 when the target is right).
  assert.ok(turned < -0.35, "pull while banked right changes heading toward the bank, got " + turned);
  assert.ok(Math.abs(y) < horiz * 0.35, "altitude holds during the break turn, dy " + y + " horiz " + horiz);
}

// Hold roll. The wing goes all the way around, past inverted, more than 360°.
{
  const q = ident();
  const dt = 1 / 120;
  let turned = 0;
  let minUp = 1;
  const ups = [];
  const steps = Math.ceil((Math.PI * 2) / ROLL_RATE / dt) + 2;
  for (let i = 0; i < steps; i++) {
    stepBody(q, dt, 0, ROLL_RATE);
    turned += ROLL_RATE * dt;
    const up = rotateUp(q);
    minUp = Math.min(minUp, up);
    ups.push(up);
  }
  assert.ok(turned > Math.PI * 2, "integrated roll passes 360");
  assert.ok(minUp < -0.8, "passed inverted, min up " + minUp);
  const endUp = ups[ups.length - 1];
  assert.ok(endUp > 0.8, "after a full roll the jet is upright again, up " + endUp);
}

function rotateUp(q) {
  const x = 0, y = 1, z = 0;
  const ix = q[3] * x + q[1] * z - q[2] * y;
  const iy = q[3] * y + q[2] * x - q[0] * z;
  const iz = q[3] * z + q[0] * y - q[1] * x;
  const iw = -q[0] * x - q[1] * y - q[2] * z;
  return iy * q[3] + iw * -q[1] + iz * -q[0] - ix * -q[2];
}

// Left roll is the other direction and also passes 360.
{
  const q = ident();
  const dt = 1 / 60;
  let turned = 0;
  for (let t = 0; t < (Math.PI * 2) / ROLL_RATE + dt; t += dt) {
    stepBody(q, dt, 0, -ROLL_RATE);
    turned -= ROLL_RATE * dt;
  }
  assert.ok(turned < -Math.PI * 2, "left roll passes -360");
}

// After a banked pull, releasing the stick does not freeze the turn or level the nose.
{
  const q = ident();
  const dt = 1 / 60;
  const rates = { pitch: 0, roll: 0 };
  for (let t = 0; t < 0.45; t += dt) {
    coastRates(rates, dt, 0, 1);
    stepBody(q, dt, 0, rates.roll);
  }
  for (let t = 0; t < 0.35; t += dt) {
    coastRates(rates, dt, 1, 0);
    stepBody(q, dt, rates.pitch, 0);
  }
  const h0 = headingOf(noseOf(q));
  const y0 = noseOf(q)[1];
  for (let t = 0; t < 0.55; t += dt) {
    coastRates(rates, dt, 0, 0);
    stepBody(q, dt, rates.pitch, rates.roll);
  }
  const turned = wrap(headingOf(noseOf(q)) - h0);
  assert.ok(Math.abs(turned) > 0.12, "the turn keeps gliding after the stick is released, got " + turned);
  assert.ok(noseOf(q)[1] > y0 - 0.15, "pitch is not auto-leveled, nose.y " + noseOf(q)[1] + " from " + y0);
}

// A jet flying the other way in your face stays on its real path so it can break-turn. One already ahead is left alone.
{
  const player = { x: 0, y: 400, z: 0, yaw: 0, fx: 0, fy: 0, fz: -1 };
  const close = chaseSlot(player, { x: 80, y: 400, z: -120, fx: 0, fy: 0, fz: 1 });
  assert.strictEqual(close.moved, false);
  assert.strictEqual(close.merge, true);
  const far = chaseSlot(player, { x: 40, y: 420, z: -1400, fx: 0, fy: 0, fz: -1 });
  assert.strictEqual(far.moved, false);
  assert.strictEqual(far.merge, false);
}

// Missiles only come from the front, and they are slower than a closing blur.
{
  const player = { x: 0, y: 400, z: 0, fx: 0, fy: 0, fz: -1 };
  assert.strictEqual(frontalMissile({ x: 0, y: 400, z: 400 }, player), null);
  assert.strictEqual(frontalMissile({ x: 600, y: 400, z: 0 }, player), null);
  const m = frontalMissile({ x: 30, y: 420, z: -1100 }, player);
  assert.ok(m, "a missile ahead is allowed");
  assert.ok(m.speed <= 140 && m.speed >= 100);
  assert.ok(m.vz > 0, "it flies back toward the player");
}

console.log("flight step ok");


// b64: continuous body roll passes 90, 180, 270 and 360 with no clamp or flip, both directions.
for (const dir of [1, -1]) {
  const q = ident();
  const dt = 1 / 120, rate = 4.3 * dir;
  let cum = 0, prevBank = 0;
  const seen = { 90: false, 180: false, 270: false, 360: false };
  for (let i = 0; i < 2400 && Math.abs(cum) < Math.PI * 2 + 0.05; i++) {
    stepBody(q, dt, 0, rate);
    const r = rightOf(q), u = rotate(q, 0, 1, 0);
    const bank = Math.atan2(-r[1], u[1]);
    cum += wrap(bank - prevBank); prevBank = bank;
    for (const k of [90, 180, 270, 360]) if (Math.abs(cum) >= (k - 1) * Math.PI / 180) seen[k] = true;
  }
  for (const k of [90, 180, 270, 360]) assert.ok(seen[k], "roll " + dir + " passes " + k + " deg, cum=" + (cum * 57.3).toFixed(1));
  assert.ok(Math.sign(cum) === Math.sign(rate), "roll direction stays consistent");
  const n = noseOf(q);
  assert.ok(n[2] < -0.999, "nose still forward after a full roll, got " + n[2]);
}
console.log("b64 360 roll test ok");

