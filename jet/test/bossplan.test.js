import assert from "assert";
import { bossPlan, bossHullOpen } from "../js/bossplan.js";

assert.strictEqual(bossPlan(4), null);
assert.strictEqual(bossPlan(5).kind, "bomber");
assert.strictEqual(bossPlan(5).name, "STRATOFORTRESS");
assert.strictEqual(bossPlan(10).kind, "citadel");
assert.strictEqual(bossPlan(15).kind, "seven");
assert.strictEqual(bossPlan(20).kind, "dread");
assert.strictEqual(bossPlan(25).kind, "alien");
assert.strictEqual(bossPlan(30).kind, "alien");
assert.notStrictEqual(bossPlan(25).variant, bossPlan(30).variant);
assert.strictEqual(bossHullOpen(3), false);
assert.strictEqual(bossHullOpen(1), false);
assert.strictEqual(bossHullOpen(0), true);
console.log("boss plan ok");
