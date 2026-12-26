// Build 204 verification: stick fire, centered snappy roll, no yellow boxes, clean eject, SCENE & JET, V 2.04.
import { spawn } from "child_process";
import http from "http";
import fs from "fs";
import assert from "assert";

const ART = "/opt/cursor/artifacts";
fs.mkdirSync(ART, { recursive: true });

function get(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let d = "";
      res.on("data", (c) => (d += c));
      res.on("end", () => resolve({ code: res.statusCode, body: d }));
    }).on("error", reject);
  });
}

async function ensureServer() {
  try {
    const r = await get("http://127.0.0.1:8765/jet/index.html");
    if (r.code === 200) return null;
  } catch { /* start */ }
  const srv = spawn("python3", ["-m", "http.server", "8765"], { cwd: new URL("../..", import.meta.url).pathname, stdio: "ignore" });
  for (let i = 0; i < 40; i++) {
    try {
      const r = await get("http://127.0.0.1:8765/jet/index.html");
      if (r.body.includes("X-JET")) return srv;
    } catch { /* wait */ }
    await new Promise((r) => setTimeout(r, 150));
  }
  srv.kill();
  throw new Error("server failed");
}

async function boot(page, scene, extra = "") {
  await page.goto(`http://127.0.0.1:8765/jet/index.html?scene=${scene}&v=204a&nocache=${Date.now()}${extra}`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForFunction(() => window.__jet?.game && document.body.classList.contains("gl-ready"), null, { timeout: 90000 });
  await page.evaluate(() => window.__ubu.play());
  await page.waitForFunction(() => window.__ubu.state() === "playing", null, { timeout: 60000 });
  await page.evaluate(() => {
    const g = window.__jet.game;
    g.dbg.skipOps?.(); g.dbg.holdFly?.();
  });
  await page.waitForTimeout(400);
}

function attachErrors(page, pageErrors, consoleErrors) {
  page.on("pageerror", (e) => pageErrors.push(String(e.message || e)));
  page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });
}

async function saveShot(page, name) {
  const tmp = `/tmp/${name}`;
  await page.screenshot({ path: tmp, type: "png", timeout: 90000 });
  try { fs.copyFileSync(tmp, `${ART}/${name}`); } catch { fs.writeFileSync(`${ART}/${name}`, fs.readFileSync(tmp)); }
}

async function stickBox(page) {
  return page.evaluate(() => {
    const r = document.getElementById("stick")?.getBoundingClientRect();
    return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height } : null;
  });
}

async function main() {
  const srv = await ensureServer();
  let chromium;
  try { ({ chromium } = await import("playwright")); }
  catch { const pw = await import("/tmp/pw/node_modules/playwright/index.js"); chromium = pw.chromium || pw.default?.chromium; }
  const browser = await chromium.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-gpu", "--use-gl=angle", "--use-angle=swiftshader"],
  });
  const report = {};
  const pageErrors = [];
  const consoleErrors = [];

  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    attachErrors(page, pageErrors, consoleErrors);
    await page.goto(`http://127.0.0.1:8765/jet/index.html?v=204a&nocache=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.waitForFunction(() => window.__jet?.game && document.body.classList.contains("gl-ready"), null, { timeout: 90000 });
    await page.waitForTimeout(800);
    const opening = await page.evaluate(() => document.getElementById("t32-ver")?.textContent || "");
    assert.ok(/V 2\.04/.test(opening), "badge " + opening);
    await page.evaluate(() => window.__openSceneJet?.());
    await page.waitForTimeout(280);
    const menu = await page.evaluate(() => ({
      tabs: [...document.querySelectorAll("#era-pick .sj-tab")].map((b) => b.textContent.trim()),
      scenes: [...document.querySelectorAll("#era-pick [data-scene]")].map((b) => b.textContent.replace(/\s+/g, " ").trim()),
      fly: document.getElementById("era-fly")?.textContent || "",
      back: document.getElementById("menu-back")?.textContent || "",
      home: document.getElementById("menu-home")?.textContent || "",
    }));
    assert.ok(menu.tabs.includes("SCENES") && menu.tabs.includes("AIRCRAFT"), "SCENE & JET tabs missing");
    assert.ok(menu.scenes.some((s) => /ISLAND ASSAULT/.test(s)), "Island Assault missing");
    assert.ok(menu.scenes.some((s) => /CITY NIGHT/.test(s)), "City Night missing");
    assert.ok(/FLY NOW/.test(menu.fly), "FLY NOW missing");
    assert.ok(/BACK/.test(menu.back) && /HOME/.test(menu.home), "sticky BACK/HOME missing");
    await saveShot(page, "b204_scene_jet_menu.png");
    await page.click('#era-pick [data-scene="desert"]');
    await page.click('#era-pick [data-tab="aircraft"]');
    await page.click('#era-pick [data-craft="jet"]');
    const picked = await page.evaluate(() => ({
      scene: document.querySelector('#era-pick [data-scene="desert"]')?.classList.contains("on"),
      craft: document.querySelector('#era-pick [data-craft="jet"]')?.classList.contains("on"),
    }));
    assert.ok(picked.scene && picked.craft, "scene/aircraft highlight failed");
    await page.click("#era-fly");
    await page.waitForFunction(() => window.__ubu.state() === "playing", null, { timeout: 90000 });
    const launched = await page.evaluate(() => ({
      state: window.__ubu.state(),
      scene: window.__jet.game.level()?.scenePreset || window.__jet.game.level()?.run?.scenePreset,
    }));
    assert.strictEqual(launched.state, "playing", "FLY NOW did not launch");
    report.menu = { ...menu, launched };
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    attachErrors(page, pageErrors, consoleErrors);
    await boot(page, "island", "&craft=jet");
    await page.evaluate(() => window.__ubu.controls.selectWeapon?.("missile"));
    const before = await page.evaluate(() => window.__jet.game.dbg.b204State());
    const box = await stickBox(page);
    assert.ok(box, "stick missing");
    await page.touchscreen.tap(box.x, box.y);
    await page.waitForTimeout(280);
    const afterTap = await page.evaluate(() => window.__jet.game.dbg.b204State());
    assert.ok(afterTap.rockets < before.rockets, "stick tap did not fire missile: " + JSON.stringify({ before, afterTap }));

    await page.evaluate(() => {
      window.__ubu.controls._joy(0.95, 0);
      window.__jet.game.dbg.b204Roll(1);
    });
    await page.waitForFunction(() => Math.abs(window.__jet.game.dbg.b204State()?.bank || 0) > 0.45, null, { timeout: 20000 });
    await page.evaluate(() => {
      window.__ubu.controls._joy(0.95, 0);
      window.__jet.game.render?.();
    });
    const rolled = await page.evaluate(() => window.__jet.game.dbg.b204State());
    assert.ok(Math.abs(rolled.bank) > 0.45, "jet did not roll: " + JSON.stringify(rolled));
    assert.ok(Math.abs(rolled.jetNdcX) < 0.28, "jet not centered X: " + rolled.jetNdcX);
    assert.ok(rolled.jetNdcY < 0.22 && rolled.jetNdcY > -0.55, "jet not middle-lower: " + rolled.jetNdcY);
    assert.ok(rolled.camUpY > 0.85, "camera rolled with jet: " + rolled.camUpY);
    const hudSrc = await page.evaluate(async () => (await fetch("js/hud.js?v=204a")).text());
    assert.ok(!/ctx\.rect\(pr\.x - R/.test(hudSrc), "yellow target boxes still drawn");
    await saveShot(page, "b204_portrait_clean_roll.png");
    const hitShake = await page.evaluate(() => {
      const g = window.__jet.game;
      const live = (g.dbg.liveTargets?.() || []).filter((x) => x.alive);
      if (!live.length) return { missing: true };
      g.dbg.hitTarget(live[0], 0.15, "gun");
      g.dbg.hitTarget(live[1] || live[0], 9999, "rocket");
      g.dbg.hitTarget(live[2] || live[0], 9999, "bomb");
      return g.dbg.b204State();
    });
    assert.ok(!hitShake.missing, "no live target to hit");
    assert.strictEqual(hitShake.shake, 0, "hit/kill shook the camera: " + JSON.stringify(hitShake));
    assert.strictEqual(hitShake.camShakeT, 0, "hit/kill set camShakeT: " + JSON.stringify(hitShake));
    report.portrait = { before, afterTap, rolled, hitShake };

    await page.evaluate(() => {
      window.__ubu.controls._joy(null);
      window.__jet.game.ejectNow?.();
    });
    await page.waitForFunction(() => window.__jet.game.dbg.b204State()?.chute, null, { timeout: 60000 });
    await page.waitForTimeout(400);
    const eject = await page.evaluate(() => window.__jet.game.dbg.b204State());
    assert.ok(eject.chute, "chute not open");
    assert.ok(!eject.flame, "afterburner still visible during eject");
    await saveShot(page, "b204_eject_clean.png");
    await page.evaluate(() => window.__jet.game.dbg.skipEject?.());
    await page.waitForFunction(() => !window.__jet.game.dbg.b204State()?.crashing, null, { timeout: 20000 });
    const back = await page.evaluate(() => ({
      crashing: window.__jet.game.dbg.b204State()?.crashing,
      enabledStick: !!document.getElementById("stick"),
    }));
    assert.ok(!back.crashing, "respawn stuck in crash");
    report.eject = { eject, back };
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    attachErrors(page, pageErrors, consoleErrors);
    await boot(page, "island", "&craft=jet");
    await page.evaluate(() => window.__ubu.controls.selectWeapon?.("gun"));
    const beforeGun = await page.evaluate(() => window.__jet.game.dbg.b204State());
    const box = await stickBox(page);
    await page.touchscreen.tap(box.x, box.y);
    await page.waitForTimeout(320);
    const afterGun = await page.evaluate(() => window.__jet.game.dbg.b204State());
    assert.ok(afterGun.shots > beforeGun.shots, "stick tap did not fire gun: " + JSON.stringify({ beforeGun, afterGun }));
    await page.evaluate(() => {
      window.__ubu.controls.selectWeapon?.("missile");
      window.__ubu.controls._joy(0.9, 0);
    });
    await page.waitForFunction(() => Math.abs(window.__jet.game.dbg.b204State()?.bank || 0) > 0.45, null, { timeout: 20000 });
    const land = await page.evaluate(() => window.__jet.game.dbg.b204State());
    assert.ok(Math.abs(land.bank) > 0.45, "landscape roll failed: " + JSON.stringify(land));
    assert.ok(Math.abs(land.jetNdcX) < 0.32, "landscape jet not centered: " + land.jetNdcX);
    await saveShot(page, "b204_landscape_combat.png");
    report.landscape = { beforeGun, afterGun, land };
    await page.close();
  }

  const realConsole = consoleErrors.filter((t) => !/Download the React DevTools|GPU stall|Failed to load resource/i.test(t));
  assert.deepStrictEqual(pageErrors, [], "pageerror: " + pageErrors.join(" | "));
  assert.deepStrictEqual(realConsole, [], "console error: " + realConsole.join(" | "));

  fs.writeFileSync("/tmp/b204-ok.json", JSON.stringify(report, null, 2));
  await browser.close();
  if (srv) srv.kill();
  console.log("b204 verification ok", JSON.stringify(report, null, 2));
}

main().catch((e) => { console.error(e); process.exit(1); });
