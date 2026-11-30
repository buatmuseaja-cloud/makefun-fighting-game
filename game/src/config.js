// Ember Clash — shared tuning constants (written from scratch for this entry).
export const VIEW = { width: 960, height: 540 };
export const GROUND_Y = 460;
export const GRAVITY = 0.7;
export const WALK_SPEED = 3.4;
export const JUMP_VELOCITY = -13.5;
export const FIGHTER = { width: 64, height: 118 };
export const MAX_HEALTH = 100;
export const MAX_METER = 100;
export const SPECIAL_COST = 25;
export const ROUND_TIME_SECONDS = 60;
export const ROUNDS_TO_WIN = 2;

// Attack table: startup / active / recovery in frames (60 fps), reach in px
// from the fighter's front edge, damage, knockback, stun, chip on block.
export const ATTACKS = {
  jab:     { startup: 6,  active: 5, recovery: 9,  reach: 82,  damage: 6,  knockback: 4, hitstun: 12, blockstun: 8,  chip: 1 },
  heavy:   { startup: 15, active: 7, recovery: 20, reach: 122, damage: 12, knockback: 9, hitstun: 18, blockstun: 12, chip: 2 },
  special: { startup: 18, active: 1, recovery: 16, reach: 0,   damage: 10, knockback: 6, hitstun: 14, blockstun: 10, chip: 2 },
};

export const PROJECTILE = { speed: 7.5, radius: 14, damage: 10 };

// One keyboard, two fighters. P1 on WASD + F/G/H, P2 on arrows + J/K/L.
export const KEYS = {
  p1: { left: 'a', right: 'd', jump: 'w', block: 's', jab: 'f', heavy: 'g', special: 'h' },
  p2: { left: 'arrowleft', right: 'arrowright', jump: 'arrowup', block: 'arrowdown', jab: 'j', heavy: 'k', special: 'l' },
};

export const FIGHTERS = {
  p1: { name: 'EMBER', title: 'the Flame Brawler', primary: '#ff6a00', secondary: '#ffb347', dark: '#7a2d00', glow: '#ff9d00' },
  p2: { name: 'FROST', title: 'the Ice Duelist', primary: '#29b6ff', secondary: '#aee9ff', dark: '#0b4a73', glow: '#7fe3ff' },
};
