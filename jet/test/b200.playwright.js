// Build 200 verification: thin wisps, retracted gear, bronze-gold menus, eject, V 2.01.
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
  await page.goto(`http://127.0.0.1:8765/jet/index.html?scene=${scene}&v=201a&nocache=${Date.now()}${extra}`, { waitUntil: "domcontentloaded", timeout: 60000 });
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

function overlaps(a, b) {
  if (!a || !b) return false;
  return !(a.r <= b.l || a.l >= b.r || a.b <= b.t || a.t >= b.b);
}

async function auditMenu(page, label) {
  return page.evaluate((name) => {
    const box = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return {
        l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height,
        text: (el.textContent || "").trim(),
        overflow: el.scrollWidth > el.clientWidth + 1.5,
        visible: cs.display !== "none" && cs.visibility !== "hidden" && r.width > 8 && r.height > 8,
      };
    };
    const back = box(document.getElementById("menu-back"));
    const home = box(document.getElementById("menu-home"));
    const pills = [...document.querySelectorAll("#panel button, #panel .era-card, #panel .era-terrain, #panel .era-jet, #panel .set-opt, #menu-nav button")].map(box);
    const clipped = pills.filter((p) => p && p.visible && (p.overflow || p.l < -1 || p.r > innerWidth + 1));
    return { name, back, home, pills: pills.length, clipped, navHidden: document.getElementById("menu-nav")?.classList.contains("hidden") };
  }, label);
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
    await page.waitForTimeout(1200);
    const opening = await page.evaluate(() => ({
      ver: document.getElementById("t32-ver")?.textContent || "",
      scrollW: document.documentElement.scrollWidth,
      innerW: innerWidth,
    }));
    assert.ok(/V 2\.02/.test(opening.ver), "badge " + opening.ver);
    assert.ok(opening.scrollW <= opening.innerW + 0.5, "right-edge overflow");
    report.opening = opening;
    await page.screenshot({ path: "/tmp/b200_opening_v200.png", type: "png", timeout: 90000 });
    try { fs.copyFileSync("/tmp/b200_opening_v200.png", `${ART}/b200_opening_v200.png`); } catch { /* ignore */ }
    await page.close();
  }

  for (const vp of [{ w: 844, h: 390, tag: "l" }, { w: 390, h: 844, tag: "p" }]) {
    const page = await browser.newPage({ viewport: { width: vp.w, height: vp.h }, isMobile: true, hasTouch: true });
    attachErrors(page, pageErrors, consoleErrors);
    await page.goto(`http://127.0.0.1:8765/jet/index.html?v=202a&nocache=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.waitForFunction(() => window.__jet?.game && document.body.classList.contains("gl-ready"), null, { timeout: 90000 });
    await page.waitForTimeout(600);

    const menus = [
      ["scene", () => window.__openSceneJet?.()],
      ["levels", () => { [...document.querySelectorAll("#sec-links button")].find((b) => /LEVELS/.test(b.textContent || ""))?.click(); }],
      ["howto", () => { [...document.querySelectorAll("#sec-links button")].find((b) => /HOW TO/.test(b.textContent || ""))?.click(); }],
      ["settings", () => document.getElementById("btn-settings")?.click()],
    ];
    report["menus_" + vp.tag] = {};
    for (const [name, open] of menus) {
      await page.evaluate(() => { document.getElementById("menu-home")?.click(); });
      await page.waitForTimeout(180);
      await page.evaluate(open);
      await page.waitForTimeout(280);
      const audit = await auditMenu(page, name);
      assert.ok(audit.back?.visible && /BACK/.test(audit.back.text), name + " BACK missing at " + vp.tag);
      assert.ok(audit.home?.visible && /HOME/.test(audit.home.text), name + " HOME missing at " + vp.tag);
      assert.ok(audit.back.l < 24 && audit.back.t < 24, name + " BACK not sticky top-left at " + vp.tag);
      assert.ok(!audit.navHidden, name + " nav hidden at " + vp.tag);
      assert.ok(audit.clipped.length === 0, name + " clipped labels at " + vp.tag + ": " + JSON.stringify(audit.clipped));
      report["menus_" + vp.tag][name] = { back: audit.back, home: audit.home, clipped: audit.clipped.length };
      if (name === "scene" && vp.tag === "l") {
        await page.screenshot({ path: "/tmp/b200_scene_jet_menu.png", type: "png", timeout: 90000 });
        try { fs.copyFileSync("/tmp/b200_scene_jet_menu.png", `${ART}/b200_scene_jet_menu.png`); } catch { /* ignore */ }
      }
    }
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    attachErrors(page, pageErrors, consoleErrors);
    await boot(page, "island", "&craft=jet");
    const vapor = await page.evaluate(() => {
      const g = window.__jet.game;
      const pose = g.dbg.b99Vapor?.();
      const gear = g.dbg.gear?.();
      return { pose, gear };
    });
    await shot(page, "b200_airborne_clean_gear_wisps.png", "b99Vapor");
    assert.ok(vapor?.pose?.vapor, "vapor pose failed");
    assert.ok((vapor.gear?.agl || 0) > 25, "not airborne: " + JSON.stringify(vapor.gear));
    assert.ok((vapor.gear?.k ?? 1) < 0.05, "landing gear still extended: " + JSON.stringify(vapor.gear));
    report.vapor = vapor;
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    attachErrors(page, pageErrors, consoleErrors);
    await boot(page, "island", "&craft=jet");
    const eject = await page.evaluate(() => {
      const g = window.__jet.game;
      g.dbg.setLives?.(5);
      g.dbg.eject?.();
      g.advance?.(2.6);
      g.render?.();
      return { crash: g.dbg.crashT?.(), eject: true };
    });
    await page.evaluate(() => {
      window.__jet.game.render?.();
    });
    await page.screenshot({ path: "/tmp/b200_eject_sequence.png", type: "png", timeout: 90000 });
    try { fs.copyFileSync("/tmp/b200_eject_sequence.png", `${ART}/b200_eject_sequence.png`); } catch { /* ignore */ }
    assert.ok(eject.crash != null, "eject did not start");
    report.eject = eject;
    await page.close();
  }

  const realConsole = consoleErrors.filter((t) => !/Download the React DevTools|GPU stall|Failed to load resource/i.test(t));
  assert.deepStrictEqual(pageErrors, [], "pageerror: " + pageErrors.join(" | "));
  assert.deepStrictEqual(realConsole, [], "console error: " + realConsole.join(" | "));

  fs.writeFileSync("/tmp/b200-ok.json", JSON.stringify(report, null, 2));
  await browser.close();
  if (srv) srv.kill();
  console.log("b200 verification ok", report);
}

main().catch((e) => { console.error(e); process.exit(1); });
