import assert from "assert";
import { placeLabel, overlaps } from "../js/labelplace.js";

// b65: LOCK, FRIEND, BOSS, ENEMY, CRITICAL and a distance tag all anchored at the same reticle point never collide.
{
  const placed = [];
  const tags = [["LOCKED", 10], ["FRIEND", 10], ["BOSS", 14], ["ENEMY", 10], ["CRITICAL", 10], ["AIR 820m", 11]];
  for (const [t, s] of tags) placeLabel(placed, 422, 180, t.length * s * 0.7 + 6, s + 4);
  for (let i = 0; i < placed.length; i++) for (let j = i + 1; j < placed.length; j++) assert.ok(!overlaps(placed[i], placed[j], 0), "tags " + i + " and " + j + " overlap");
}
// A label with free space stays exactly where it was asked to go.
{
  const placed = [];
  const a = placeLabel(placed, 100, 50, 40, 14), b = placeLabel(placed, 300, 50, 40, 14);
  assert.deepStrictEqual(a, { x: 100, y: 50 }); assert.deepStrictEqual(b, { x: 300, y: 50 });
}
// Dense dogfight: 12 targets clustered within a few pixels, still no stacking.
{
  const placed = [];
  for (let i = 0; i < 12; i++) placeLabel(placed, 400 + (i % 3) * 4, 200 + (i % 4) * 3, 48, 14, 16);
  let bad = 0; for (let i = 0; i < placed.length; i++) for (let j = i + 1; j < placed.length; j++) if (overlaps(placed[i], placed[j], 0)) bad++;
  assert.strictEqual(bad, 0, "dense cluster overlaps: " + bad);
}
console.log("labelplace ok");
