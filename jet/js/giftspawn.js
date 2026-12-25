// Build 79: fewer gifts, scattered widely across the map at high altitude.
export function giftPoints(origin, yaw, count, half = 7000) {
  const n = Math.max(0, count | 0);
  const out = [];
  const span = Math.max(2400, half * 0.82);
  for (let i = 0; i < n; i++) {
    const a = (i / Math.max(1, n)) * Math.PI * 2 + 0.37;
    const r = 1800 + ((i * 977) % 1000) / 1000 * span;
    const x = origin.x + Math.cos(a) * r;
    const z = origin.z + Math.sin(a) * r;
    const y = Math.max(origin.y + 280, 780) + (i % 5) * 48;
    out.push({ x, y, z });
  }
  return out;
}

export function giftHighPoint(origin, groundY, i, half = 7000) {
  const a = (i * 2.399) % (Math.PI * 2);
  const r = 2100 + ((i * 613) % 1000) / 1000 * Math.max(2600, half * 0.86);
  const x = origin.x + Math.cos(a) * r;
  const z = origin.z + Math.sin(a) * r;
  const y = Math.max((groundY || 0) + 780, origin.y + 280) + (i % 4) * 52;
  return { x, y, z };
}
