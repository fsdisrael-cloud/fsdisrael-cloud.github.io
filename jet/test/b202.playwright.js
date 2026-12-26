// Build 202 verification: sculpted Desert Oasis, volumetric MOAB, Fresnel SHIELD, V 2.02.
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
  await page.goto(`http://127.0.0.1:8765/jet/index.html?scene=${scene}&v=202a&nocache=${Date.now()}${extra}`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForFunction(() => window.__jet?.game && document.body.classList.contains("gl-ready"), null, { timeout: 90000 });
  await page.evaluate(() => window.__ubu.play());
  await page.waitForFunction(() => window.__ubu.state() === "playing", null, { timeout: 60000 });
  await page.evaluate(() => {
    const g = window.__jet.game;
    g.dbg.skipOps?.(); g.dbg.holdFly?.();
  });
}

async function shot(page, name, pose) {
  await page.evaluate((poseName) => {
    window.__jet.game.pause?.();
    if (poseName) window.__jet.game.dbg[poseName]?.();
    window.__jet.game.render?.();
    if (poseName) window.__jet.game.dbg[poseName]?.();
    window.__jet.game.render?.();
    if (poseName) window.__jet.game.dbg[poseName]?.();
    window.__jet.game.render?.();
    window.__ubu.hud.draw(window.__jet.game.hudState(), 0.016);
  }, pose || null);
  const tmp = `/tmp/${name}`;
  await page.screenshot({ path: tmp, type: "png", timeout: 90000 });
  try { fs.copyFileSync(tmp, `${ART}/${name}`); } catch { fs.writeFileSync(`${ART}/${name}`, fs.readFileSync(tmp)); }
}

function attachErrors(page, pageErrors, consoleErrors) {
  page.on("pageerror", (e) => pageErrors.push(String(e.message || e)));
  page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });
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
    await page.goto(`http://127.0.0.1:8765/jet/index.html?v=202a&nocache=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.waitForFunction(() => window.__jet?.game && document.body.classList.contains("gl-ready"), null, { timeout: 90000 });
    await page.waitForTimeout(1400);
    const opening = await page.evaluate(() => ({
      ver: document.getElementById("t32-ver")?.textContent || "",
      scrollW: document.documentElement.scrollWidth,
      innerW: innerWidth,
    }));
    assert.ok(/V 2\.02/.test(opening.ver), "badge " + opening.ver);
    assert.ok(opening.scrollW <= opening.innerW + 0.5, "right-edge overflow");
    report.openingPortrait = opening;
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    attachErrors(page, pageErrors, consoleErrors);
    await page.goto(`http://127.0.0.1:8765/jet/index.html?v=202a&nocache=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.waitForFunction(() => window.__jet?.game && document.body.classList.contains("gl-ready"), null, { timeout: 90000 });
    await page.waitForTimeout(900);
    const opening = await page.evaluate(() => ({
      ver: document.getElementById("t32-ver")?.textContent || "",
      back: document.getElementById("menu-back")?.textContent || "",
      home: document.getElementById("menu-home")?.textContent || "",
    }));
    assert.ok(/V 2\.02/.test(opening.ver), "landscape badge " + opening.ver);
    report.openingLandscape = opening;
    await page.evaluate(() => window.__openSceneJet?.());
    await page.waitForTimeout(280);
    const menu = await page.evaluate(() => ({
      inner: !!document.getElementById("era-back"),
      back: document.getElementById("menu-back")?.textContent || "",
      home: document.getElementById("menu-home")?.textContent || "",
    }));
    assert.ok(!menu.inner, "duplicate inner BACK still in SCENE & JET");
    assert.ok(/BACK/.test(menu.back) && /HOME/.test(menu.home), "sticky BACK/HOME missing");
    report.menu = menu;
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    attachErrors(page, pageErrors, consoleErrors);
    await boot(page, "desert", "&craft=jet");
    const desert = await page.evaluate(() => {
      const g = window.__jet.game;
      const pose = g.dbg.b202Desert?.();
      const audit = g.dbg.b202OasisAudit?.();
      return { pose, audit };
    });
    await shot(page, "b202_desert_oasis_cliffs.png", "b202Desert");
    assert.ok(desert?.pose?.oasis, "desert pose failed");
    assert.strictEqual(desert.audit?.inWater, 0, "props in oasis water: " + JSON.stringify(desert.audit));
    report.desert = desert;
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    attachErrors(page, pageErrors, consoleErrors);
    await boot(page, "island", "&craft=jet");
    const shield = await page.evaluate(() => window.__jet.game.dbg.b202Shield?.());
    await shot(page, "b202_shield_fresnel.png", "b202Shield");
    assert.ok((shield?.shield || 0) > 0, "shield did not arm: " + JSON.stringify(shield));
    report.shield = shield;
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    attachErrors(page, pageErrors, consoleErrors);
    await boot(page, "desert", "&craft=jet");
    const moab = await page.evaluate(() => window.__jet.game.dbg.b202Moab?.());
    await shot(page, "b202_moab_volumetric.png", "b202MoabCam");
    assert.ok((moab?.live || 0) > 0, "MOAB FX missing: " + JSON.stringify(moab));
    report.moab = moab;
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    attachErrors(page, pageErrors, consoleErrors);
    await boot(page, "island", "&craft=jet");
    const vapor = await page.evaluate(() => {
      const g = window.__jet.game;
      const pose = g.dbg.b99Vapor?.();
      g.dbg.hideMuzzle?.();
      const gear = g.dbg.gear?.();
      const muzzle = g.dbg.muzzleState?.();
      return { pose, gear, muzzle };
    });
    assert.ok(vapor?.pose?.vapor, "vapor pose failed");
    assert.ok((vapor.gear?.agl || 0) > 25, "not airborne: " + JSON.stringify(vapor.gear));
    assert.ok((vapor.gear?.k ?? 1) < 0.05, "landing gear still extended: " + JSON.stringify(vapor.gear));
    assert.ok(!vapor.muzzle?.left && !vapor.muzzle?.right, "stray muzzle dots airborne: " + JSON.stringify(vapor.muzzle));
    report.portraitFlight = vapor;
    await page.close();
  }

  const realConsole = consoleErrors.filter((t) => !/Download the React DevTools|GPU stall|Failed to load resource/i.test(t));
  assert.deepStrictEqual(pageErrors, [], "pageerror: " + pageErrors.join(" | "));
  assert.deepStrictEqual(realConsole, [], "console error: " + realConsole.join(" | "));

  fs.writeFileSync("/tmp/b202-ok.json", JSON.stringify(report, null, 2));
  await browser.close();
  if (srv) srv.kill();
  console.log("b202 verification ok", report);
}

main().catch((e) => { console.error(e); process.exit(1); });
