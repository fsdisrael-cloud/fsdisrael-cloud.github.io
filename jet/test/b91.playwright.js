// Build 91 verification: fiery explosion, vapor Mach cone, clean Red Ace HUD, Roadster cockpit, wave rank.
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
  await page.goto(`http://127.0.0.1:8765/jet/index.html?scene=${scene}&v=91a&nocache=${Date.now()}${extra}`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForFunction(() => window.__jet?.game && document.body.classList.contains("gl-ready"), null, { timeout: 90000 });
  await page.evaluate(() => window.__ubu.play());
  await page.waitForFunction(() => window.__ubu.state() === "playing", null, { timeout: 60000 });
  await page.evaluate(() => {
    const g = window.__jet.game;
    g.dbg.skipOps?.(); g.dbg.holdFly?.();
  });
}

function boxesOverlap(a, b, pad = 2) {
  if (!a || !b) return false;
  return a.left < b.right - pad && a.right > b.left + pad && a.top < b.bottom - pad && a.bottom > b.top + pad;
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

  {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    await boot(page, "island");
    const snap = await page.evaluate(() => {
      const g = window.__jet.game;
      g.dbg.holdFly?.();
      const s = g.dbg.b90Boom?.();
      g.advance(0.18);
      g.render?.();
      window.__ubu.hud.draw(g.hudState(), 0.016);
      const combo = document.getElementById("b90-combo");
      const score = document.querySelector(".score-pill") || document.getElementById("hud-score");
      const tally = document.getElementById("tgt-tally");
      return {
        boom: s?.boom, combo: combo?.textContent, comboOn: combo?.classList.contains("on"),
        comboBox: combo?.getBoundingClientRect(), scoreBox: score?.getBoundingClientRect(), tallyBox: tally?.getBoundingClientRect(),
      };
    });
    await page.evaluate(() => { window.__jet.game.dbg.b90Boom?.(); window.__jet.game.render?.(); window.__ubu.hud.draw(window.__jet.game.hudState(), 0.016); });
    assert.ok(snap && snap.boom >= 1, "cinema boom missing");
    assert.ok(snap.comboOn, "combo callout missing");
    await page.screenshot({ path: `${ART}/b91_fiery_explosion.png`, type: "png" });
    report.boom = { boom: snap.boom, combo: snap.combo };
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    await boot(page, "island");
    const snap = await page.evaluate(() => {
      const g = window.__jet.game;
      g.dbg.holdFly?.();
      g.setThrottle?.(0.98);
      const s = g.dbg.b90Mach?.();
      g.advance(0.25);
      g.render?.();
      const mach = g.scene?.getObjectByName?.("machCone90") || null;
      return { ...s, machVisible: !!mach?.visible };
    });
    await page.evaluate(() => { window.__jet.game.dbg.b90Mach?.(); window.__jet.game.render?.(); });
    assert.ok(snap && snap.throttle >= 0.9, "throttle not in afterburner");
    await page.screenshot({ path: `${ART}/b91_mach_vapor.png`, type: "png" });
    report.mach = snap;
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    await boot(page, "island");
    const snap = await page.evaluate(() => {
      const g = window.__jet.game;
      g.dbg.holdFly?.();
      const s = g.dbg.b90Ace?.();
      g.advance(0.08);
      g.dbg.b90Ace?.();
      g.render?.();
      window.__ubu.hud.draw(g.hudState(), 0.016);
      const ace = document.getElementById("b91-ace");
      const tally = document.getElementById("tgt-tally");
      const scoreEl = document.querySelector(".top-center") || document.getElementById("hud-score");
      const box = (el) => { const r = el?.getBoundingClientRect(); return r ? { left: r.left, top: r.top, right: r.right, bottom: r.bottom } : null; };
      return {
        ace: !!s?.ace, hp: s?.hp, locked: !!g.hudState?.().redAce,
        aceOn: ace?.classList.contains("on"),
        aceBox: box(ace), tallyBox: box(tally), scoreBox: box(scoreEl),
      };
    });
    await page.evaluate(() => { window.__jet.game.dbg.b90Ace?.(); window.__jet.game.render?.(); window.__ubu.hud.draw(window.__jet.game.hudState(), 0.016); });
    assert.ok(snap?.ace, "red ace missing");
    assert.ok(snap.aceOn, "RED ACE bar not shown");
    assert.ok(snap.aceBox && snap.tallyBox && snap.aceBox.top >= snap.tallyBox.bottom - 2, "RED ACE bar not below AIR/GROUND/SEA");
    assert.ok(!boxesOverlap(snap.aceBox, snap.scoreBox), "RED ACE overlaps SCORE");
    await page.screenshot({ path: `${ART}/b91_red_ace_clean_hud.png`, type: "png" });
    report.ace = snap;
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    await boot(page, "island");
    const snap = await page.evaluate(() => {
      const g = window.__jet.game;
      g.dbg.holdFly?.();
      const s = g.dbg.b91Cockpit?.();
      g.advance(0.08);
      g.render?.();
      window.__ubu.hud.draw(g.hudState(), 0.016);
      const cam = document.getElementById("btn-cam");
      const stick = document.getElementById("stick");
      const box = (el) => { const r = el?.getBoundingClientRect(); return r ? { left: r.left, top: r.top, right: r.right, bottom: r.bottom, w: r.width, h: r.height } : null; };
      return { ...s, cam: cam?.textContent, camBox: box(cam), stickBox: box(stick), cockpit: document.body.classList.contains("cockpit"), roadster: document.body.classList.contains("roadster") };
    });
    await page.evaluate(() => { window.__jet.game.dbg.b91Cockpit?.(); window.__jet.game.render?.(); window.__ubu.hud.draw(window.__jet.game.hudState(), 0.016); });
    assert.strictEqual(snap.view, "cockpit");
    assert.strictEqual(snap.craft, "roadster");
    assert.ok(snap.camBox && snap.camBox.w >= 40 && snap.camBox.h >= 32, "CAM button too small");
    await page.screenshot({ path: `${ART}/b91_roadster_cockpit.png`, type: "png" });
    report.cockpit = snap;
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    await boot(page, "island");
    const snap = await page.evaluate(() => {
      const g = window.__jet.game;
      g.dbg.holdFly?.();
      const s = g.dbg.b91Wave?.();
      g.render?.();
      window.__ubu.hud.draw(g.hudState(), 0.016);
      const el = document.getElementById("b91-wave");
      return { ...s, on: el?.classList.contains("on"), title: el?.querySelector(".b91-wave-title")?.textContent, rank: el?.querySelector(".b91-wave-rank")?.textContent };
    });
    await page.evaluate(() => { window.__jet.game.dbg.b91Wave?.(); window.__jet.game.render?.(); });
    assert.ok(snap?.on, "wave banner missing");
    assert.ok(/RANK [SAB]/.test(snap.rank || ""), "rank missing " + snap.rank);
    assert.ok(snap.best != null, "best score not saved");
    await page.screenshot({ path: `${ART}/b91_wave_rank.png`, type: "png" });
    report.wave = snap;
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await boot(page, "island");
    const snap = await page.evaluate(() => {
      const g = window.__jet.game;
      g.dbg.b90Ace?.();
      g.dbg.b90Boom?.();
      g.render?.();
      window.__ubu.hud.draw(g.hudState(), 0.016);
      const box = (el) => { const r = el?.getBoundingClientRect(); return r ? { left: r.left, top: r.top, right: r.right, bottom: r.bottom } : null; };
      return {
        ace: box(document.getElementById("b91-ace")),
        tally: box(document.getElementById("tgt-tally")),
        combo: box(document.getElementById("b90-combo")),
        score: box(document.querySelector(".top-center")),
        cam: box(document.getElementById("btn-cam")),
        stick: box(document.getElementById("stick")),
      };
    });
    assert.ok(snap.ace && snap.tally && snap.ace.top >= snap.tally.bottom - 2, "portrait ACE not below tally");
    assert.ok(!boxesOverlap(snap.ace, snap.score), "portrait ACE overlaps SCORE");
    assert.ok(!boxesOverlap(snap.combo, snap.score), "portrait COMBO overlaps SCORE");
    assert.ok(!boxesOverlap(snap.cam, snap.stick), "CAM overlaps stick");
    report.portrait = snap;
    await page.close();
  }

  fs.writeFileSync("/tmp/b91-ok.json", JSON.stringify(report, null, 2));
  await browser.close();
  if (srv) srv.kill();
  console.log("b91 verification ok", report);
}

main().catch((e) => { console.error(e); process.exit(1); });
