// Build 203 gameplay: stick flight, lock-on, missile kill (+SCORE & kill flash), CAM, audioSession, landscape + portrait.
import { spawn } from "child_process";
import http from "http";
import assert from "assert";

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

async function runViewport(browser, width, height) {
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: true,
    hasTouch: true,
    userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
  });
  const pageErrors = [];
  const consoleErrors = [];
  page.on("pageerror", (e) => pageErrors.push(String(e.message || e)));
  page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });

  await page.goto(`http://127.0.0.1:8765/jet/index.html?scene=island&craft=jet&v=203i&nocache=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForFunction(() => window.__jet?.game && document.body.classList.contains("gl-ready"), null, { timeout: 90000 });
  await page.mouse.click(Math.round(width / 2), Math.round(height / 2));
  await page.evaluate(() => window.__ubu.play());
  await page.waitForFunction(() => window.__ubu.state() === "playing", null, { timeout: 60000 });
  await page.evaluate(() => { window.__jet.game.dbg.skipOps?.(); window.__jet.game.dbg.holdFly?.(); window.__jet.game.dbg.setLives?.(99); });

  const audio = await page.evaluate(() => {
    try { window.__ubu.audio.unlock(); } catch { /* ignore */ }
    return {
      session: window.__ubu.audio.sessionType?.() || "none",
      state: window.__ubu.audio.state?.(),
      unlocked: !!window.__ubu.audio.unlocked?.(),
    };
  });
  if (audio.session !== "none") assert.strictEqual(audio.session, "playback", `${width}x${height} audioSession ${audio.session}`);

  const stick = await page.evaluate(() => {
    const g = window.__jet.game;
    const c = window.__ubu.controls;
    const before = g.dbg.combat();
    c.debugStick?.(0.9, 0.85);
    for (let i = 0; i < 20; i++) g.advance?.(0.04);
    const mid = g.dbg.combat();
    c.debugStick?.(0, 0);
    for (let i = 0; i < 12; i++) g.advance?.(0.04);
    const after = g.dbg.combat();
    return { before, mid, after };
  });
  assert.ok(Math.abs(stick.mid.pitch - stick.before.pitch) > 0.03 || Math.abs(stick.mid.bank - stick.before.bank) > 0.03 || Math.abs(stick.mid.yaw - stick.before.yaw) > 0.03, `${width}x${height} stick pitch/roll did not respond: ` + JSON.stringify(stick));

  const gear = await page.evaluate(() => {
    const g = window.__jet.game;
    g.dbg.holdFly?.();
    for (let i = 0; i < 40; i++) g.advance?.(0.04);
    return { gear: g.dbg.gear?.(), muzzle: g.dbg.muzzleState?.() };
  });
  assert.ok((gear.gear?.agl || 0) > 25, `${width}x${height} airborne AGL too low: ` + JSON.stringify(gear));
  assert.ok((gear.gear?.k ?? 1) < 0.08, `${width}x${height} gear did not retract airborne: ` + JSON.stringify(gear));
  assert.ok(!gear.muzzle?.left && !gear.muzzle?.right && !gear.muzzle?.muzzle, `${width}x${height} stray muzzle dots while flying: ` + JSON.stringify(gear.muzzle));

  const hud = await page.evaluate(() => {
    const g = window.__jet.game;
    g.dbg.spawnJet?.();
    g.dbg.holdFly?.();
    g.render?.();
    window.__ubu.hud.draw(g.hudState(), 0.016);
    const cv = document.getElementById("hud-canvas");
    const ctx = cv.getContext("2d");
    const img = ctx.getImageData(0, 0, cv.width, cv.height).data;
    let red = 0, amber = 0, cyan = 0, ink = 0;
    for (let i = 0; i < img.length; i += 16) {
      const r = img[i], gch = img[i + 1], b = img[i + 2], a = img[i + 3];
      if (a < 20) continue;
      ink++;
      if (r > 180 && gch < 90 && b < 90) red++;
      if (r > 180 && gch > 140 && b < 110) amber++;
      if (b > 170 && gch > 140 && r < 120) cyan++;
    }
    return { live: g.dbg.combat().live, red, amber, cyan, ink };
  });
  assert.ok(hud.live > 0, `${width}x${height} no live targets`);
  assert.ok(hud.red + hud.amber + hud.cyan > 8, `${width}x${height} HUD target marks missing: ` + JSON.stringify(hud));

  const cam = await page.evaluate(() => {
    const g = window.__jet.game;
    g.setView("cockpit");
    const cock = { view: g.view(), near: g.dbg.b203Cam?.()?.near };
    g.setView("chase");
    const chase = { view: g.view() };
    return { cock, chase };
  });
  assert.strictEqual(cam.cock.view, "cockpit", `${width}x${height} CAM cockpit failed`);
  assert.strictEqual(cam.chase.view, "chase", `${width}x${height} CAM chase failed`);

  const msl = await page.evaluate(() => {
    const g = window.__jet.game;
    window.__ubu.controls.debugStick?.(0, 0);
    g.dbg.holdFly?.();
    g.setScore?.(0);
    g.dbg.lockOn?.();
    for (let i = 0; i < 6; i++) g.advance?.(0.04);
    const locked = g.dbg.combat();
    const fired = g.dbg.fire?.();
    let tracked = false;
    for (let i = 0; i < 180; i++) {
      g.advance?.(0.04);
      const c = g.dbg.combat();
      if (c.rocketsLive > 0) tracked = true;
      if (c.score > 0) break;
    }
    const flash = document.getElementById("b90-callout")?.textContent || "";
    return { locked, fired, tracked, after: g.dbg.combat(), flash, rkstat: g.dbg.rk };
  });
  assert.ok(msl.locked.lock || msl.locked.lockCand, `${width}x${height} aiming near a target did not LOCK: ` + JSON.stringify(msl.locked));
  assert.ok(msl.tracked, `${width}x${height} MSL did not leave the rail`);
  assert.ok(msl.after.score > 0, `${width}x${height} MSL did not destroy a target / increment SCORE: ` + JSON.stringify(msl));
  assert.ok(/TARGET DESTROYED|DOUBLE KILL|ACE STREAK|\+\d+/.test(msl.flash), `${width}x${height} kill flash missing: ` + JSON.stringify(msl));

  assert.deepStrictEqual(pageErrors, [], `${width}x${height} pageerror: ` + pageErrors.join(" | "));
  const realConsole = consoleErrors.filter((t) => !/Download the React DevTools|GPU stall|Failed to load resource/i.test(t));
  assert.deepStrictEqual(realConsole, [], `${width}x${height} console error: ` + realConsole.join(" | "));
  await page.close();
  return { width, height, stick: stick.mid, hud, gear, score: msl.after.score, lock: msl.locked.lock, flash: msl.flash, audio };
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
  const landscape = await runViewport(browser, 844, 390);
  const portrait = await runViewport(browser, 390, 844);
  await browser.close();
  if (srv) srv.kill();
  console.log("b203 gameplay ok", { landscape, portrait });
}

main().catch((e) => { console.error(e); process.exit(1); });
