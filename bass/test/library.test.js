"use strict";
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const src = fs.readFileSync(path.join(__dirname, "../js/app.js"), "utf8");
const cueStart = src.indexOf("function riffLoop");
const start = src.indexOf("const LIBRARY = [");
const end = src.indexOf("function playLibrary");
assert.ok(cueStart > 0 && start > cueStart && end > start, "LIBRARY block present");
const block = src.slice(cueStart, end) + "\nthis.LIBRARY = LIBRARY;";
const ctx = { LIBRARY: null };
vm.runInNewContext(block, ctx);
const LIBRARY = ctx.LIBRARY;
assert.strictEqual(LIBRARY.length, 18);

const OPEN = [28, 33, 38, 43];
function midi(n) { return OPEN[n.string] + n.fret; }
function firstPitches(song, count) {
  return song.notes.filter((n) => !n.rest).slice(0, count).map(midi);
}

const dust = LIBRARY.find((s) => s.id === "dust");
assert.strictEqual(JSON.stringify(firstPitches(dust, 8)), JSON.stringify([28, 31, 28, 28, 28, 31, 33, 28]));

const together = LIBRARY.find((s) => s.id === "together");
assert.strictEqual(JSON.stringify(firstPitches(together, 8)), JSON.stringify([50, 33, 38, 38, 45, 52, 31, 38]));

const billie = LIBRARY.find((s) => s.id === "billie");
assert.strictEqual(JSON.stringify(firstPitches(billie, 8)), JSON.stringify([30, 37, 40, 42, 40, 37, 35, 37]));

const army = LIBRARY.find((s) => s.id === "army");
assert.strictEqual(JSON.stringify(firstPitches(army, 7)), JSON.stringify([40, 40, 43, 40, 38, 36, 35]));

const money = LIBRARY.find((s) => s.id === "money");
assert.strictEqual(JSON.stringify(firstPitches(money, 8)), JSON.stringify([35, 47, 42, 35, 30, 33, 35, 38]));

const superstition = LIBRARY.find((s) => s.id === "superstition");
assert.strictEqual(JSON.stringify(firstPitches(superstition, 8)), JSON.stringify([28, 28, 31, 28, 33, 31, 28, 28]));

const goodtimes = LIBRARY.find((s) => s.id === "goodtimes");
assert.strictEqual(JSON.stringify(firstPitches(goodtimes, 8)), JSON.stringify([28, 28, 40, 28, 40, 40, 38, 40]));

const pressure = LIBRARY.find((s) => s.id === "pressure");
assert.strictEqual(JSON.stringify(firstPitches(pressure, 8)), JSON.stringify([38, 38, 38, 38, 33, 33, 33, 33]));

const standby = LIBRARY.find((s) => s.id === "standby");
assert.ok(standby, "Stand By Me");
assert.strictEqual(JSON.stringify(firstPitches(standby, 8)), JSON.stringify([33, 33, 33, 33, 30, 30, 30, 30]));

const feelgood = LIBRARY.find((s) => s.id === "feelgood");
assert.ok(feelgood, "Feel Good Inc.");
assert.strictEqual(JSON.stringify(firstPitches(feelgood, 8)), JSON.stringify([38, 38, 38, 38, 41, 41, 40, 38]));

const wantyou = LIBRARY.find((s) => s.id === "wantyou");
assert.ok(wantyou, "I Want You Back");
assert.strictEqual(JSON.stringify(firstPitches(wantyou, 8)), JSON.stringify([32, 32, 34, 34, 36, 36, 37, 37]));

const comeasyou = LIBRARY.find((s) => s.id === "comeasyou");
assert.ok(comeasyou, "Come As You Are");
assert.strictEqual(JSON.stringify(firstPitches(comeasyou, 8)), JSON.stringify([28, 28, 31, 31, 33, 33, 31, 31]));

const psycho = LIBRARY.find((s) => s.id === "psycho");
assert.ok(psycho, "Psycho Killer");
assert.strictEqual(JSON.stringify(firstPitches(psycho, 8)), JSON.stringify([33, 33, 33, 33, 33, 33, 33, 33]));

const superfreak = LIBRARY.find((s) => s.id === "superfreak");
assert.ok(superfreak, "Super Freak");
assert.strictEqual(JSON.stringify(firstPitches(superfreak, 8)), JSON.stringify([28, 28, 31, 33, 31, 28, 31, 33]));

const hysteria = LIBRARY.find((s) => s.id === "hysteria");
assert.ok(hysteria, "Hysteria");
assert.strictEqual(JSON.stringify(firstPitches(hysteria, 8)), JSON.stringify([38, 38, 38, 38, 38, 38, 38, 38]));

const longview = LIBRARY.find((s) => s.id === "longview");
assert.ok(longview, "Longview");
assert.strictEqual(JSON.stringify(firstPitches(longview, 8)), JSON.stringify([31, 31, 31, 31, 31, 31, 33, 31]));

const sunshine = LIBRARY.find((s) => s.id === "sunshine");
assert.ok(sunshine, "Sunshine of Your Love");
assert.strictEqual(JSON.stringify(firstPitches(sunshine, 8)), JSON.stringify([38, 38, 41, 38, 36, 36, 33, 31]));

const withyou = LIBRARY.find((s) => s.id === "withyou");
assert.ok(withyou, "With or Without You");
assert.strictEqual(JSON.stringify(firstPitches(withyou, 8)), JSON.stringify([38, 38, 38, 38, 33, 33, 33, 33]));

const ids = LIBRARY.map((s) => s.id);
assert.strictEqual(new Set(ids).size, ids.length, "unique song ids");
const titles = LIBRARY.map((s) => s.title.toLowerCase());
assert.strictEqual(new Set(titles).size, titles.length, "unique song titles");

LIBRARY.forEach((song) => {
  assert.ok(song.lyrics && song.lyrics.length >= 4, song.id + " has built-in timed lyrics");
  assert.ok(/^[A-Za-z0-9_-]{11}$/.test(song.video || ""), song.id + " video id");
  assert.ok(Array.isArray(song.videos) && song.videos.length >= 1, song.id + " fallback ids");
  song.videos.forEach((id) => assert.ok(/^[A-Za-z0-9_-]{11}$/.test(id), song.id + " fallback " + id));
  assert.ok(song.videos.indexOf(song.video) === 0, song.id + " primary video first");
  assert.ok(song.bpm > 40 && song.bpm < 220, song.id + " bpm");
  assert.ok(["EASY", "MEDIUM", "PRO"].indexOf(song.difficulty) >= 0, song.id + " difficulty");
  const first = song.notes.find((n) => n && !n.rest);
  assert.ok(first, song.id + " has a first bass note");
  assert.ok(Math.abs((song.firstBassNoteSec || 0) - first.t) < 0.08, song.id + " firstBassNoteSec matches chart");
  assert.ok(song.lyrics[0].t >= (song.vocalLyricSec || 0) - 0.05, song.id + " lyrics wait for vocal entry");
  song.notes.forEach((n) => {
    if (n.rest) return;
    assert.ok(n.string >= 0 && n.string <= 3, song.id + " string");
    assert.ok(n.fret >= 0 && n.fret <= 16, song.id + " fret " + n.fret);
  });
});

console.log("library riffs + lyrics ok");
