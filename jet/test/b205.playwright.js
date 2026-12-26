// Build 205 verification: animated ocean, satin jet, sculpted islands, tactical eject seat, V 2.05.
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
  await page.goto(`http://127.0.0.1:8765/jet/index.html?scene=${scene}&v=205a&nocache=${Date.now()}${extra}`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForFunction(() => window.__jet?.game && document.body.classList.contains("gl-ready"), null, { timeout: 90000 });
  await page.evaluate(() => window.__ubu.play());
  await page.waitForFunction(() => window.__ubu.state() === "playing", null, { timeout: 60000 });
  await page.evaluate(() => {
    const g = window.__jet.game;
    g.dbg.skipOps?.(); g.dbg.holdFly?.();
  });
  await page.waitForTimeout(500);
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
    return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null;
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
    await page.goto(`http://127.0.0.1:8765/jet/index.html?v=205a&nocache=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.waitForFunction(() => window.__jet?.game && document.body.classList.contains("gl-ready"), null, { timeout: 90000 });
    await page.waitForTimeout(700);
    const opening = await page.evaluate(() => document.getElementById("t32-ver")?.textContent || "");
    assert.ok(/V 2\.05/.test(opening), "badge " + opening);
    await boot(page, "island", "&craft=jet");
    await page.evaluate(() => {
      window.__jet.game.dbg.b205Ocean?.();
      window.__jet.game.pause?.();
      window.__jet.game.dbg.b205Ocean?.();
      window.__jet.game.render?.();
    });
    await page.waitForTimeout(200);
    const mats = await page.evaluate(() => window.__jet.game.dbg.b205Mats?.());
    assert.ok(mats && mats.n > 0, "jet materials missing");
    assert.ok(Math.abs(mats.roughness - 0.42) < 0.03, "jet roughness " + JSON.stringify(mats));
    assert.ok(Math.abs(mats.metalness - 0.55) < 0.04, "jet metalness " + JSON.stringify(mats));
    assert.strictEqual(mats.noisy, 0, "jet still has noisy bump/normal maps: " + JSON.stringify(mats));
    const src = await page.evaluate(async () => (await fetch("js/worldfx.js?v=205c")).text());
    assert.ok(/shoreRing/.test(src), "ocean shader missing shoreline foam");
    assert.ok(/SphereGeometry\(1, 12, 9\)/.test(src), "rounded canopy missing");
    const seatSrc = await page.evaluate(async () => (await fetch("js/models.js?v=205d")).text());
    assert.ok(/CapsuleGeometry\(0\.055, 0\.52/.test(seatSrc), "tactical seat bolsters missing");
    await saveShot(page, "b205_portrait_ocean_jet.png");

    await page.evaluate(() => window.__jet.game.resume?.());
    await page.evaluate(() => window.__ubu.controls.selectWeapon?.("missile"));
    const before = await page.evaluate(() => window.__jet.game.dbg.b204State());
    const box = await stickBox(page);
    assert.ok(box, "stick missing");
    await page.touchscreen.tap(box.x, box.y);
    await page.waitForTimeout(280);
    const afterTap = await page.evaluate(() => window.__jet.game.dbg.b204State());
    assert.ok(afterTap.rockets < before.rockets, "stick tap did not fire missile: " + JSON.stringify({ before, afterTap }));
    const hudSrc = await page.evaluate(async () => (await fetch("js/hud.js?v=204a")).text());
    assert.ok(!/ctx\.rect\(pr\.x - R/.test(hudSrc), "yellow target boxes still drawn");
    const hitShake = await page.evaluate(() => {
      const g = window.__jet.game;
      const live = (g.dbg.liveTargets?.() || []).filter((x) => x.alive);
      if (!live.length) return { missing: true };
      g.dbg.hitTarget(live[0], 0.15, "gun");
      g.dbg.hitTarget(live[1] || live[0], 9999, "rocket");
      return g.dbg.b204State();
    });
    assert.ok(!hitShake.missing, "no live target to hit");
    assert.strictEqual(hitShake.shake, 0, "hit/kill shook the camera: " + JSON.stringify(hitShake));
    report.portrait = { opening, mats, before, afterTap, hitShake };

    await page.evaluate(() => {
      window.__ubu.controls._joy(null);
      window.__jet.game.ejectNow?.();
    });
    await page.waitForFunction(() => {
      const s = window.__jet.game.dbg.b204State?.();
      return !!(s && (s.chute || s.crashing));
    }, null, { timeout: 60000 });
    await page.waitForTimeout(900);
    const seat = await page.evaluate(() => {
      window.__jet.game.pause?.();
      const info = window.__jet.game.dbg.b205SeatCam?.();
      window.__jet.game.render?.();
      window.__jet.game.dbg.b205SeatCam?.();
      window.__jet.game.render?.();
      return info;
    });
    assert.ok(seat && seat.seat, "eject seat camera failed: " + JSON.stringify(seat));
    await saveShot(page, "b205_eject_seat.png");
    report.eject = seat;
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    attachErrors(page, pageErrors, consoleErrors);
    await boot(page, "island", "&craft=jet");
    await page.evaluate(() => {
      window.__jet.game.dbg.b205Ocean?.();
      window.__jet.game.pause?.();
      window.__jet.game.dbg.b205Ocean?.();
      window.__jet.game.render?.();
    });
    await page.waitForTimeout(200);
    await saveShot(page, "b205_landscape_ocean_jet.png");
    await page.evaluate(() => {
      window.__jet.game.resume?.();
      window.__ubu.controls.selectWeapon?.("gun");
      window.__ubu.controls._joy(0.9, 0);
    });
    await page.waitForFunction(() => Math.abs(window.__jet.game.dbg.b204State()?.bank || 0) > 0.45, null, { timeout: 20000 });
    const land = await page.evaluate(() => window.__jet.game.dbg.b204State());
    assert.ok(Math.abs(land.bank) > 0.45, "landscape roll failed: " + JSON.stringify(land));
    assert.ok(Math.abs(land.jetNdcX) < 0.32, "landscape jet not centered: " + land.jetNdcX);
    report.landscape = land;
    await page.close();
  }

  const realConsole = consoleErrors.filter((t) => !/Download the React DevTools|GPU stall|Failed to load resource/i.test(t));
  assert.deepStrictEqual(pageErrors, [], "pageerror: " + pageErrors.join(" | "));
  assert.deepStrictEqual(realConsole, [], "console error: " + realConsole.join(" | "));

  fs.writeFileSync("/tmp/b205-ok.json", JSON.stringify(report, null, 2));
  await browser.close();
  if (srv) srv.kill();
  console.log("b205 verification ok", JSON.stringify(report, null, 2));
}

main().catch((e) => { console.error(e); process.exit(1); });
