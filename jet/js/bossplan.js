// Which boss appears on a 5th level. The player's jet never changes.
export function bossPlan(level) {
  const n = level | 0;
  if (n < 5 || n % 5 !== 0) return null;
  const names = {
    bomber: "STRATOFORTRESS",
    citadel: "NIGHT CITADEL",
    seven: "SEVEN SPEARS",
    dread: "DREADNOUGHT",
    alien: "VOID LEVIATHAN"
  };
  let kind = "alien";
  if (n === 5) kind = "bomber";
  else if (n === 10) kind = "citadel";
  else if (n === 15) kind = "seven";
  else if (n === 20) kind = "dread";
  const variant = n >= 25 ? Math.floor((n - 25) / 5) % 3 : 0;
  return { kind, name: names[kind], variant, level: n };
}

export function bossHullOpen(weaponsAlive) {
  return weaponsAlive <= 0;
}
