// Measures the live HUD in both orientations and fails if controls overlap.
import { spawn } from "child_process";
import http from "http";
import fs from "fs";
import assert from "assert";

function get(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let d = "";
      res.on("data", (c) => (d += c));
      res.on("end", () => resolve(d));
    }).on("error", reject);
  });
}

const IDS = ["#btn-exit", "#radar", "#btn-view", "#wcam", "#btn-moab", "#btn-shield", "#stick", "#btn-settings", ".aux", ".weapons", "#stats", "#btn-autoland"];

function overlap(a, b) {
  const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return x > 6 && y > 6;
}

async function main() {
  const chrome = spawn("google-chrome", [
    "--headless=new", "--disable-gpu", "--no-sandbox", "--hide-scrollbars",
    "--remote-debugging-port=9555", "--window-size=1000,700", "about:blank"
  ], { stdio: "ignore" });
  let tabs = null;
  for (let i = 0; i < 40 && !tabs; i++) {
    try { tabs = JSON.parse(await get("http://127.0.0.1:9555/json")); if (!tabs.length) tabs = null; } catch { /* wait */ }
    if (!tabs) await new Promise((r) => setTimeout(r, 150));
  }
  if (!tabs) { chrome.kill(); throw new Error("no chrome"); }
  const ws = new WebSocket(tabs[0].webSocketDebuggerUrl);
  let id = 0;
  const pending = new Map();
  ws.addEventListener("message", (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) pending.get(msg.id)(msg);
  });
  const send = (method, params) => new Promise((resolve, reject) => {
    const i = ++id;
    const t = setTimeout(() => reject(new Error("timeout " + method)), 20000);
    pending.set(i, (msg) => { clearTimeout(t); msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result); });
    ws.send(JSON.stringify({ id: i, method, params: params || {} }));
  });
  await new Promise((r) => ws.addEventListener("open", r));
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Page.navigate", { url: "http://127.0.0.1:8765/jet/index.html" });
  await new Promise((r) => setTimeout(r, 900));
  const expr = `(() => {
    document.body.classList.remove("on-title","tp-a","tp-b","tp-c","title-ready","preview");
    document.body.classList.add("in-game");
    const title = document.getElementById("screen-title");
    if (title) title.style.display = "none";
    const al = document.getElementById("btn-autoland");
    if (al) al.classList.remove("hidden");
    const ids = ${JSON.stringify(IDS)};
    const boxes = [];
    for (const sel of ids) {
      const el = document.querySelector(sel);
      if (!el) continue;
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden") continue;
      const r = el.getBoundingClientRect();
      if (r.width < 8 || r.height < 8) continue;
      boxes.push({ sel, left: r.left, top: r.top, right: r.right, bottom: r.bottom, w: r.width, h: r.height });
    }
    return JSON.stringify(boxes);
  })()`;
  const hits = [];
  for (const [w, h, name] of [[844, 390, "iphone13-land"], [932, 430, "landscape"], [390, 844, "portrait"]]) {
    await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: true });
    await new Promise((r) => setTimeout(r, 200));
    const raw = await send("Runtime.evaluate", { expression: expr, returnByValue: true });
    const boxes = JSON.parse(raw.result.value);
    fs.writeFileSync("/tmp/hud-" + name + ".json", JSON.stringify(boxes, null, 2));
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      if (overlap(boxes[i], boxes[j])) hits.push(name + " " + boxes[i].sel + " x " + boxes[j].sel);
    }
    const shot = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync("/tmp/hud-" + name + ".png", Buffer.from(shot.data, "base64"));
  }
  ws.close();
  chrome.kill();
  if (hits.length) {
    console.error(hits.join("\n"));
    process.exit(1);
  }
  console.log("hud layout ok");
}

main().catch((e) => { console.error(e); process.exit(1); });
