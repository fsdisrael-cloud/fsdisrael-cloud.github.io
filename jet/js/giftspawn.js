// Build 89: gifts spawn along the player's forward flight corridor.
export function giftPoints(origin, yaw, count, half = 7000) {
  const n = Math.max(0, count | 0);
  const out = [];
  const fx = -Math.sin(yaw || 0), fz = -Math.cos(yaw || 0);
  for (let i = 0; i < n; i++) {
    const dist = 360 + (i % 6) * 150;
    const side = ((i % 5) - 2) * 36;
    out.push({ x: origin.x + fx * dist - fz * side, y: (origin.y || 220) + ((i % 3) - 1) * 14, z: origin.z + fz * dist + fx * side });
  }
  return out;
}

export function giftHighPoint(origin, groundY, i, half = 7000) {
  const yaw = origin.yaw || 0;
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  const dist = 400 + (i % 5) * 160;
  const side = ((i % 3) - 1) * 30;
  return { x: origin.x + fx * dist - fz * side, y: Math.max((groundY || 0) + 48, (origin.y || 220) + 8), z: origin.z + fz * dist + fx * side };
}
