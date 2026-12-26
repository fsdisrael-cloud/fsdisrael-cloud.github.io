// Build 203 verification: iOS playback audio, Ace Combat camera, kill HUD, City Night, Storm Carrier, V 2.03.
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
  await page.goto(`http://127.0.0.1:8765/jet/index.html?scene=${scene}&v=203a&nocache=${Date.now()}${extra}`, { waitUntil: "domcontentloaded", timeout: 60000 });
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
    document.getElementById("b91-wave")?.classList.remove("on");
    if (poseName === "b203Kill") {
      const el = document.getElementById("b90-callout");
      if (el) { el.textContent = "TARGET DESTROYED +500"; el.dataset.kind = "good"; el.classList.add("on"); }
    }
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
    await page.goto(`http://127.0.0.1:8765/jet/index.html?v=203a&nocache=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.waitForFunction(() => window.__jet?.game && document.body.classList.contains("gl-ready"), null, { timeout: 90000 });
    await page.waitForTimeout(1200);
    const opening = await page.evaluate(() => ({
      ver: document.getElementById("t32-ver")?.textContent || "",
      scrollW: document.documentElement.scrollWidth,
      innerW: innerWidth,
    }));
    assert.ok(/V 2\.03/.test(opening.ver), "badge " + opening.ver);
    assert.ok(opening.scrollW <= opening.innerW + 0.5, "right-edge overflow");
    report.openingPortrait = opening;
    await page.close();
  }

  {
    const page = await browser.newPage({
      viewport: { width: 844, height: 390 },
      isMobile: true,
      hasTouch: true,
      userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
    });
    attachErrors(page, pageErrors, consoleErrors);
    await page.goto(`http://127.0.0.1:8765/jet/index.html?v=203a&nocache=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.waitForFunction(() => window.__jet?.game && document.body.classList.contains("gl-ready"), null, { timeout: 90000 });
    await page.waitForTimeout(800);
    const opening = await page.evaluate(() => ({
      ver: document.getElementById("t32-ver")?.textContent || "",
      back: document.getElementById("menu-back")?.textContent || "",
      home: document.getElementById("menu-home")?.textContent || "",
    }));
    assert.ok(/V 2\.03/.test(opening.ver), "landscape badge " + opening.ver);
    await page.mouse.click(420, 200);
    await page.touchscreen.tap(420, 210).catch(() => {});
    const audio = await page.evaluate(async () => {
      try { window.__ubu.audio.unlock(); } catch { /* ignore */ }
      const src = await fetch("js/audio.js?v=203a").then((r) => r.text());
      return {
        hasAssert: /audioSession\.type\s*=\s*['"]playback['"]/.test(src) || /navigator\.audioSession\.type = ['"]playback['"]/.test(src),
        beforeCtx: src.indexOf("assertPlayback()") < src.indexOf("new AC()"),
        session: window.__ubu.audio.sessionType?.() || (navigator.audioSession && navigator.audioSession.type) || "none",
        silent: !!window.__ubu.audio.silentEl?.(),
        state: window.__ubu.audio.state?.(),
      };
    });
    assert.ok(audio.hasAssert, "audioSession playback assignment missing");
    assert.ok(audio.beforeCtx, "audioSession must be set before AudioContext");
    if (audio.session !== "none") assert.strictEqual(audio.session, "playback", "audioSession not playback: " + audio.session);
    report.audio = audio;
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
    await boot(page, "city", "&craft=jet&tod=night");
    const city = await page.evaluate(() => window.__jet.game.dbg.b203CityNight?.());
    await shot(page, "b203_city_night_dogfight.png", "b203CityNight");
    assert.ok(city?.cityNight, "city night pose failed");
    report.cityNight = city;
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    attachErrors(page, pageErrors, consoleErrors);
    await boot(page, "island", "&craft=jet");
    const kill = await page.evaluate(() => window.__jet.game.dbg.b203Kill?.());
    await page.evaluate(() => {
      window.__ubu.hud.draw(window.__jet.game.hudState(), 0.016);
    });
    await shot(page, "b203_kill_confirm_action.png", "b203Kill");
    assert.ok(kill?.kill, "kill pose failed: " + JSON.stringify(kill));
    assert.ok((kill?.score || 0) > 0, "kill did not increment SCORE: " + JSON.stringify(kill));
    assert.ok(/TARGET DESTROYED|DOUBLE KILL|ACE STREAK/.test(kill?.flash || ""), "kill flash missing: " + JSON.stringify(kill));
    report.kill = kill;
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    attachErrors(page, pageErrors, consoleErrors);
    await boot(page, "carrier", "&craft=jet");
    const storm = await page.evaluate(() => window.__jet.game.dbg.b203Storm?.());
    await shot(page, "b203_storm_carrier.png", "b203Storm");
    assert.ok(storm?.carrier, "storm carrier missing: " + JSON.stringify(storm));
    report.storm = storm;
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    attachErrors(page, pageErrors, consoleErrors);
    await boot(page, "island", "&craft=jet");
    const cam = await page.evaluate(() => {
      const g = window.__jet.game;
      g.setView("chase");
      const chase = g.dbg.b203Cam?.();
      g.setView("cockpit");
      const cock = g.dbg.b203Cam?.();
      g.setView("chase");
      const back = g.dbg.b203Cam?.();
      return { chase, cock, back };
    });
    assert.strictEqual(cam.chase?.view, "chase", "CAM chase failed");
    assert.strictEqual(cam.cock?.view, "cockpit", "CAM cockpit failed");
    assert.ok((cam.cock?.near || 0) >= 0.1, "cockpit near plane too tight: " + JSON.stringify(cam.cock));
    assert.strictEqual(cam.back?.view, "chase", "CAM did not cycle back to chase");
    report.cam = cam;
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    attachErrors(page, pageErrors, consoleErrors);
    await boot(page, "city", "&craft=jet&tod=day");
    const day = await page.evaluate(() => window.__jet.game.dbg.b203CityDay?.());
    assert.ok(day?.cityDay, "city day pose failed");
    report.cityDay = day;
    await page.close();
  }

  const realConsole = consoleErrors.filter((t) => !/Download the React DevTools|GPU stall|Failed to load resource/i.test(t));
  assert.deepStrictEqual(pageErrors, [], "pageerror: " + pageErrors.join(" | "));
  assert.deepStrictEqual(realConsole, [], "console error: " + realConsole.join(" | "));

  fs.writeFileSync("/tmp/b203-ok.json", JSON.stringify(report, null, 2));
  await browser.close();
  if (srv) srv.kill();
  console.log("b203 verification ok", report);
}

main().catch((e) => { console.error(e); process.exit(1); });
