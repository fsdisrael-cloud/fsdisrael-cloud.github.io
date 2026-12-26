// b23: rain on the glass. Cockpit view = beads that cling to the canopy and get blown back; chase view = streaks rushing toward the camera.
export function createRain2D(canvas) {
  const ctx = canvas.getContext("2d");
  let w = 0, h = 0, dpr = 1, drops = [], streaks = [], spawnT = 0, level = 0;
  function resize() { dpr = Math.min(1.5, window.devicePixelRatio || 1); w = canvas.width = Math.round(innerWidth * dpr * 0.6); h = canvas.height = Math.round(innerHeight * dpr * 0.6); }
  resize(); window.addEventListener("resize", resize);
  function update(dt, rain, view, speed) {
    const want = rain > 0 ? Math.min(1, rain) : 0;
    level += (want - level) * Math.min(1, dt * 1.5);
    canvas.style.opacity = level > 0.02 ? "1" : "0";
    if (level < 0.02 && !drops.length && !streaks.length) return;
    ctx.clearRect(0, 0, w, h);
    const sp = Math.min(1.6, (speed || 150) / 200);
    if (view === "cockpit") {
      spawnT -= dt * (14 + 30 * level);
      while (spawnT <= 0 && drops.length < 120) { spawnT += 1; drops.push({ x: Math.random() * w, y: Math.random() * h, r: (4 + Math.random() * 8) * dpr * 0.6, life: 3 + Math.random() * 5, vy: 0, t: 0 }); }
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i]; d.t += dt;
        if (d.t > d.life) { drops.splice(i, 1); continue; }
        if (d.r > 4.2 * dpr * 0.6) d.vy += dt * 30 * sp; d.y -= (d.vy * 0.4 - sp * 18) * dt * 0.0 + (sp * 26 * (d.r / (6 * dpr))) * dt; d.x += Math.sin(d.t * 3 + d.life) * dt * 3;
        const a = Math.min(1, d.t * 3, (d.life - d.t) * 1.2) * level;
        if (d.y < -10 || d.y > h + 10) { drops.splice(i, 1); continue; }
        ctx.globalAlpha = Math.min(1, a * 1.15);
        ctx.strokeStyle = "rgba(215,235,255,0.6)"; ctx.lineWidth = Math.max(1, d.r * 0.55); ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x + 1, d.y + d.r * 3.2 * sp); ctx.stroke();   // tail
        const g = ctx.createRadialGradient(d.x - d.r * 0.3, d.y - d.r * 0.3, d.r * 0.1, d.x, d.y, d.r);
        g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.4, "rgba(190,215,240,0.55)"); g.addColorStop(1, "rgba(20,40,70,0.75)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(d.x, d.y, d.r * 0.85, d.r, 0, 0, 7); ctx.fill();
      }
      streaks.length = 0;
    } else {
      const n = Math.round((level > 0.7 ? 118 : 70) * level);
      while (streaks.length < n) streaks.push({ x: Math.random() * w, y: Math.random() * h, v: 0.7 + Math.random() * 0.9, len: 10 + Math.random() * 18 });
      ctx.lineWidth = Math.max(1.1, dpr * 0.95); ctx.strokeStyle = "rgba(220,236,255,0.62)";
      const slant = 0.38 + 0.22 * sp;
      for (let i = streaks.length - 1; i >= 0; i--) {
        const s = streaks[i];
        s.y += dt * (420 + 380 * sp) * s.v;
        s.x += dt * (160 + 140 * sp) * s.v * slant;
        if (s.y > h + 20 || s.x > w + 20 || i >= n) {
          if (i >= n) { streaks.splice(i, 1); continue; }
          s.x = Math.random() * w - 20; s.y = -10 - Math.random() * 40; s.v = 0.7 + Math.random() * 0.9; s.len = 10 + Math.random() * 18;
        }
        ctx.globalAlpha = (0.28 + 0.5 * s.v) * level;
        ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x + s.len * slant, s.y + s.len); ctx.stroke();
      }
      drops.length = 0;
    }
    ctx.globalAlpha = 1;
  }
  return { update };
}
