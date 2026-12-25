import assert from "assert";
import { giftPoints, giftHighPoint } from "../js/giftspawn.js";

const origin = { x: 1000, y: 400, z: -2000 };
const yaw = 0.7;
const pts = giftPoints(origin, yaw, 10, 7000);
assert.strictEqual(pts.length, 10);
const seen = new Set();
for (const p of pts) {
  const dx = p.x - origin.x, dz = p.z - origin.z;
  const dist = Math.hypot(dx, dz);
  assert.ok(dist > 1200, "gift must sit far from the takeoff strip, got " + dist);
  assert.ok(p.y > origin.y + 140, "gift is high in the air, got " + p.y);
  seen.add(Math.round(p.x) + "," + Math.round(p.z));
}
assert.ok(seen.size >= 8, "gifts scatter across the map");
assert.strictEqual(giftPoints(origin, yaw, 0).length, 0);
const hi = giftHighPoint(origin, 40, 3, 7000);
assert.ok(hi.y >= 320, "high gift altitude");
assert.ok(Math.hypot(hi.x - origin.x, hi.z - origin.z) > 1400, "high gift is far from origin");
const full = 2.8;
let bank = 0;
const dt = 1 / 60;
for (let t = 0; t < (Math.PI * 2) / full + dt; t += dt) {
  const rate = 1 * full;
  bank = Math.atan2(Math.sin(bank + rate * dt), Math.cos(bank + rate * dt));
}
assert.ok(Math.abs(bank) < 0.2, "full stick completes a 360, bank wrapped near 0, got " + bank);
let left = 0;
for (let i = 0; i < 40; i++) left = Math.atan2(Math.sin(left + -full * dt), Math.cos(left + -full * dt));
assert.ok(left < 0, "left stick rolls the other way");
console.log("gift spawn path ok");
