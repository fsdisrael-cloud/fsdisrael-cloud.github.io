// b65: tiny label layout - keeps HUD tags (LOCK, FRIEND, BOSS, distance...) from colliding.
// placed: array of {x,y,w,h} boxes already drawn this frame. cx is the label centre, top its top edge.
// Returns the chosen centre/top and records the box. Tries alternating vertical then sideways nudges.
export function overlaps(a, b, pad = 1) {
  return a.x < b.x + b.w + pad && b.x < a.x + a.w + pad && a.y < b.y + b.h + pad && b.y < a.y + a.h + pad;
}
export function placeLabel(placed, cx, top, w, h, maxTries = 10, skipIfBlocked = false) {
  const free = (bx, by) => { const r = { x: bx - w / 2, y: by, w, h }; for (const q of placed) if (overlaps(r, q)) return null; return r; };
  let r = free(cx, top), px = cx, py = top;
  for (let i = 1; !r && i <= maxTries; i++) {
    const k = Math.ceil(i / 2) * (i % 2 ? -1 : 1);   // up 1, down 1, up 2, down 2...
    py = top + k * (h + 2); px = cx; r = free(px, py);
    if (!r && i > 6) { px = cx + k * (w * 0.6); py = top; r = free(px, py); }
  }
  if (!r) {
    if (skipIfBlocked) return null;
    px = cx; py = top; r = { x: cx - w / 2, y: top, w, h };
  }
  placed.push(r);
  return { x: px, y: py };
}
