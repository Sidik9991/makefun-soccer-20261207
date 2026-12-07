// Harbour Lights FC — tuning and layout constants for the dusk derby.
// One job: every number the game balances on lives here, so a tweak never
// means hunting through the physics, the AI or the renderer.
export const VIEW = { width: 1280, height: 720 };

export const PITCH = { x: 70, y: 96, width: 1140, height: 528 };
export const GOAL = { halfWidth: 72, depth: 26, barHeight: 30 };
export const MATCH_SECONDS = 120;

export const TEAMS = [
  {
    key: 'home',
    name: 'Harbour Lights',
    short: 'HBR',
    kit: '#0fb5a3',
    trim: '#eafffa',
    socks: '#0a8a7d',
    gkKit: '#f2c230',
    gkTrim: '#3a2c00',
    attacksRight: true,
  },
  {
    key: 'away',
    name: 'Ember Rovers',
    short: 'EMB',
    kit: '#ff6a45',
    trim: '#fff1e8',
    socks: '#c73e1d',
    gkKit: '#7c5cff',
    gkTrim: '#efeaff',
    attacksRight: false,
  },
];

// Base movement speeds in pixels per second. A carrier dribbles a touch slower.
export const SPEED = {
  outfield: 235,
  keeper: 190,
  dribble: 0.84,
  sprint: 1.38,
  tired: 0.72,
};

// Stamina: 0..100. Sprint drains, jogging restores; below 25 a player is tired.
export const STAMINA = { drain: 26, regen: 13, tiredBelow: 25 };

// The ball: radius on screen, how fast it slows, gravity for rising shots,
// and how many past positions the trail keeps so it reads at speed.
export const BALL = {
  radius: 9,
  friction: 0.9,
  gravity: 620,
  catchRadius: 17,
  tackleRadius: 16,
  maxTrail: 14,
};

export const PASS = { speed: 430, lead: 0.35, maxPower: 1 };
export const SHOT = { minSpeed: 540, maxSpeed: 980, chargeSeconds: 0.8, landZ: 10 };
export const TACKLE = { cooldownSeconds: 1.1, stealChance: 0.6 };
export const CELEBRATION_SECONDS = 2.6;
export const KICKOFF_SECONDS = 1.1;
