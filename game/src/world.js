// Harbour Lights FC — the match itself: players, ball, clock and rules.
// One job: hold the state and step it forward. It knows nothing about the
// keyboard, the canvas or sound; it only moves bodies and enforces soccer.
import { BALL, CELEBRATION_SECONDS, GOAL, KICKOFF_SECONDS, MATCH_SECONDS, PASS, PITCH, SHOT, SPEED, STAMINA, TACKLE, TEAMS } from './config.js';
import { clamp, distance, lerp, mulberry32, range, chance } from './random.js';

const ROLES = ['GK', 'DF', 'DF', 'MF', 'FW'];

// Home spots, as fractions across the pitch from the home goal. Away mirrors.
const HOME_SPOTS = [
  { x: 0.03, y: 0.5 },
  { x: 0.22, y: 0.28 },
  { x: 0.22, y: 0.72 },
  { x: 0.46, y: 0.5 },
  { x: 0.68, y: 0.5 },
];

export function pitchCenterY() {
  return PITCH.y + PITCH.height / 2;
}

export function goalLineX(teamIndex) {
  return teamIndex === 0 ? PITCH.x : PITCH.x + PITCH.width;
}

export function ownGoalX(teamIndex) {
  // The goal a team defends: home defends the left line, away the right.
  return teamIndex === 0 ? PITCH.x : PITCH.x + PITCH.width;
}

export function attackGoalX(teamIndex) {
  return teamIndex === 0 ? PITCH.x + PITCH.width : PITCH.x;
}

function makePlayer(teamIndex, slot, rng) {
  const team = TEAMS[teamIndex];
  const spot = HOME_SPOTS[slot];
  const fx = teamIndex === 0 ? spot.x : 1 - spot.x;
  const x = PITCH.x + fx * PITCH.width;
  const y = PITCH.y + spot.y * PITCH.height;
  return {
    team: teamIndex,
    role: ROLES[slot],
    num: slot === 0 ? 1 : slot + 1,
    x,
    y,
    vx: 0,
    vy: 0,
    homeX: x,
    homeY: y,
    faceX: team.attacksRight ? 1 : -1,
    faceY: 0,
    moveX: 0,
    moveY: 0,
    sprint: false,
    stamina: 100,
    tackleCooldown: 0,
    diveT: 0,
    reactT: 0.12,
    controlled: false,
    jitter: range(rng, 0, Math.PI * 2),
  };
}

export function createMatch(seed = 1) {
  const rng = mulberry32(seed);
  const players = [];
  for (let t = 0; t < 2; t++) {
    for (let s = 0; s < 5; s++) players.push(makePlayer(t, s, rng));
  }
  // The harbour crowd: fixed dots in the two stands, seeded so replays match.
  const crowd = [];
  for (let i = 0; i < 520; i++) {
    const top = rng() < 0.5;
    crowd.push({
      x: range(rng, 30, 1250),
      y: top ? range(rng, 14, 82) : range(rng, 640, 706),
      top,
      hue: pickHue(rng),
      phase: range(rng, 0, Math.PI * 2),
      amp: range(rng, 2, 7),
    });
  }
  const state = {
    rng,
    seed,
    players,
    crowd,
    ball: {
      x: PITCH.x + PITCH.width / 2,
      y: pitchCenterY(),
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      owner: null,
      receiver: null,
      trail: [],
      lastTouch: 0,
    },
    score: [0, 0],
    clock: MATCH_SECONDS,
    phase: 'kickoff',
    phaseT: 0,
    goalTeam: -1,
    events: [],
    confetti: [],
    crowdExcite: 0,
    winnerText: '',
    kickoffTeam: 0,
    message: 'KICK OFF',
  };
  resetKickoff(state, 0);
  return state;
}

function pickHue(rng) {
  const hues = ['#ffd166', '#f4f1de', '#e07a5f', '#81b29a', '#f2cc8f', '#e8e8e8', '#ef8354'];
  return hues[Math.floor(rng() * hues.length) % hues.length];
}

export function resetKickoff(state, kickingTeam) {
  for (const p of state.players) {
    p.x = p.homeX;
    p.y = p.homeY;
    p.vx = 0;
    p.vy = 0;
    p.moveX = 0;
    p.moveY = 0;
    p.sprint = false;
    p.diveT = 0;
    p.stamina = Math.max(p.stamina, 55);
  }
  const kicker = state.players.find((p) => p.team === kickingTeam && p.role === 'FW');
  state.ball.x = PITCH.x + PITCH.width / 2;
  state.ball.y = pitchCenterY();
  state.ball.z = 0;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.vz = 0;
  state.ball.owner = kicker;
  state.ball.receiver = null;
  state.ball.trail = [];
  state.ball.lastTouch = kickingTeam;
  state.kickoffTeam = kickingTeam;
  state.phase = 'kickoff';
  state.phaseT = 0;
  state.message = 'KICK OFF';
}

// ---- actions the player or the AI can ask for -----------------------------

export function passBall(state, from, targetX, targetY) {
  const ball = state.ball;
  if (ball.owner !== from) return false;
  const dx = targetX - ball.x;
  const dy = targetY - ball.y;
  const d = Math.hypot(dx, dy) || 1;
  const speed = PASS.speed + Math.min(d * 0.35, 260);
  ball.owner = null;
  ball.receiver = null;
  ball.vx = (dx / d) * speed;
  ball.vy = (dy / d) * speed;
  ball.vz = 0;
  ball.lastTouch = from.team;
  // Whoever the pass is meant for runs onto it.
  let best = null;
  let bestScore = Infinity;
  for (const mate of state.players) {
    if (mate.team !== from.team || mate === from) continue;
    const reach = distance(mate.x, mate.y, targetX, targetY) + distance(mate.x, mate.y, ball.x, ball.y) * 0.25;
    if (reach < bestScore) {
      bestScore = reach;
      best = mate;
    }
  }
  ball.receiver = best;
  state.events.push('kick');
  return true;
}

export function shootBall(state, player, power) {
  const ball = state.ball;
  if (ball.owner !== player) return false;
  const gx = attackGoalX(player.team);
  const cy = pitchCenterY();
  // Aim at the far post from where the shooter stands: a rising shot.
  const aimY = clamp(cy + (player.y < cy ? 1 : -1) * GOAL.halfWidth * 0.7, cy - GOAL.halfWidth + 8, cy + GOAL.halfWidth - 8);
  const dx = gx - ball.x;
  const dy = aimY - ball.y;
  const d = Math.hypot(dx, dy) || 1;
  const speed = lerp(SHOT.minSpeed, SHOT.maxSpeed, power);
  // The rise is solved, not guessed: pick the vertical speed that lands the
  // ball just under the bar at the goal line, so a well-struck shot arcs
  // visibly and still counts. (A fixed vz sailed every shot over the bar.)
  const flightT = d / speed;
  const vz = ((SHOT.landZ + 0.5 * BALL.gravity * flightT * flightT) / flightT) * (0.85 + 0.3 * power);
  ball.owner = null;
  ball.receiver = null;
  ball.vx = (dx / d) * speed;
  ball.vy = (dy / d) * speed;
  ball.vz = vz;
  ball.lastTouch = player.team;
  state.events.push('kick');
  return true;
}

// ---- the step ---------------------------------------------------------------

function stepPlayers(state, dt) {
  for (const p of state.players) {
    const isCarrier = state.ball.owner === p;
    let speed = p.role === 'GK' ? SPEED.keeper : SPEED.outfield;
    // A diving keeper throws himself sideways: powerful, but slower to
    // adjust than a keeper on his feet. That is what lets a well-placed
    // shot beat him while a soft one from distance does not.
    if (p.diveT > 0) speed *= 0.65;
    if (isCarrier) speed *= SPEED.dribble;
    if (p.sprint && p.stamina > 0) {
      speed *= SPEED.sprint;
      p.stamina = Math.max(0, p.stamina - STAMINA.drain * dt);
    } else {
      p.stamina = Math.min(100, p.stamina + STAMINA.regen * dt);
    }
    if (p.stamina < STAMINA.tiredBelow) speed *= SPEED.tired;
    const want = Math.hypot(p.moveX, p.moveY);
    const tx = want > 0.01 ? (p.moveX / want) * speed : 0;
    const ty = want > 0.01 ? (p.moveY / want) * speed : 0;
    p.vx = lerp(p.vx, tx, Math.min(1, dt * 10));
    p.vy = lerp(p.vy, ty, Math.min(1, dt * 10));
    p.x = clamp(p.x + p.vx * dt, PITCH.x - 6, PITCH.x + PITCH.width + 6);
    p.y = clamp(p.y + p.vy * dt, PITCH.y - 6, PITCH.y + PITCH.height + 6);
    if (want > 0.01) {
      p.faceX = p.moveX / want;
      p.faceY = p.moveY / want;
    }
    if (p.diveT > 0) p.diveT -= dt;
    if (p.tackleCooldown > 0) p.tackleCooldown -= dt;
  }
}

function stepBall(state, dt) {
  const ball = state.ball;
  if (ball.owner) {
    const o = ball.owner;
    ball.x = o.x + o.faceX * 14;
    ball.y = o.y + o.faceY * 14;
    ball.z = 0;
    ball.trail.push({ x: ball.x, y: ball.y });
    if (ball.trail.length > 6) ball.trail.shift();
    return;
  }
  ball.vz -= BALL.gravity * dt;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  if (ball.z < 0) {
    ball.z = 0;
    ball.vz = 0;
  }
  const drag = Math.exp(-BALL.friction * dt);
  ball.vx *= drag;
  ball.vy *= drag;
  ball.trail.push({ x: ball.x, y: ball.y });
  if (ball.trail.length > BALL.maxTrail) ball.trail.shift();
  // Touchlines bounce softly; the goal lines decide goals or goal kicks.
  if (ball.y < PITCH.y) {
    ball.y = PITCH.y;
    ball.vy = Math.abs(ball.vy) * 0.5;
  }
  if (ball.y > PITCH.y + PITCH.height) {
    ball.y = PITCH.y + PITCH.height;
    ball.vy = -Math.abs(ball.vy) * 0.5;
  }
}

function tryCatch(state) {
  const ball = state.ball;
  if (ball.owner) return;
  const speed = Math.hypot(ball.vx, ball.vy);
  for (const p of state.players) {
    // A diving keeper leaps and can reach a ball head-high; anyone else
    // can only trap a ball near the ground.
    const maxZ = p.role === 'GK' && p.diveT > 0 ? 55 : 22;
    if (ball.z > maxZ) continue;
    const d = distance(p.x, p.y, ball.x, ball.y);
    if (d > BALL.catchRadius) continue;
    // A keeper smothers a slow ball or a pass; a fast shot beats a standing
    // keeper and only a dive across its line can stop it. A receiver traps
    // a pass; anyone traps a slow ball. A fast ball past a defender runs on.
    const isReceiver = ball.receiver === p;
    const isKeeper = p.role === 'GK';
    const shotOnTarget = ball.lastTouch !== p.team && speed > 420;
    const fastShot = shotOnTarget && speed > 500;
    if (isReceiver || speed < 300 || (isKeeper && (!fastShot || p.diveT > 0))) {
      ball.owner = p;
      ball.receiver = null;
      ball.vx = 0;
      ball.vy = 0;
      ball.vz = 0;
      if (isKeeper && shotOnTarget) state.events.push('save');
      return;
    }
  }
}

function tryTackles(state) {
  const ball = state.ball;
  const carrier = ball.owner;
  if (!carrier) return;
  for (const p of state.players) {
    if (p.team === carrier.team || p.tackleCooldown > 0) continue;
    if (distance(p.x, p.y, carrier.x, carrier.y) < BALL.tackleRadius) {
      p.tackleCooldown = TACKLE.cooldownSeconds;
      if (chance(state.rng, TACKLE.stealChance)) {
        ball.owner = p;
        state.events.push('tackle');
      } else {
        // Poked loose: the ball squirts away and anyone can take it.
        ball.owner = null;
        const a = state.rng() * Math.PI * 2;
        ball.vx = Math.cos(a) * 190;
        ball.vy = Math.sin(a) * 190;
        ball.vz = 40;
        state.events.push('tackle');
      }
      return;
    }
  }
}

function goalKick(state, defendingTeam) {
  const keeper = state.players.find((p) => p.team === defendingTeam && p.role === 'GK');
  state.ball.x = keeper.x + (defendingTeam === 0 ? 26 : -26);
  state.ball.y = keeper.y;
  state.ball.z = 0;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.vz = 0;
  state.ball.owner = keeper;
  state.ball.receiver = null;
  state.ball.trail = [];
  state.events.push('groan');
}

function checkGoalLines(state) {
  const ball = state.ball;
  if (ball.owner) return;
  const cy = pitchCenterY();
  const inMouth = Math.abs(ball.y - cy) < GOAL.halfWidth;
  const leftX = PITCH.x;
  const rightX = PITCH.x + PITCH.width;
  if (ball.x < leftX - 2) {
    if (inMouth && ball.z < GOAL.barHeight) scoreGoal(state, 1);
    else goalKick(state, 0);
  } else if (ball.x > rightX + 2) {
    if (inMouth && ball.z < GOAL.barHeight) scoreGoal(state, 0);
    else goalKick(state, 1);
  }
}

function scoreGoal(state, team) {
  state.score[team]++;
  state.goalTeam = team;
  state.phase = 'goal';
  state.phaseT = 0;
  state.message = 'GOAL!';
  state.crowdExcite = 1;
  state.events.push('goal');
  state.events.push('cheer');
  const gx = attackGoalX(team);
  for (let i = 0; i < 130; i++) {
    const colours = ['#ffd166', '#0fb5a3', '#ff6a45', '#f4f1de', '#7c5cff'];
    state.confetti.push({
      x: gx,
      y: pitchCenterY() + range(state.rng, -60, 60),
      vx: range(state.rng, -260, 260),
      vy: range(state.rng, -320, -60),
      colour: colours[i % colours.length],
      size: range(state.rng, 3, 7),
      life: range(state.rng, 1.2, 2.4),
    });
  }
}

function stepConfetti(state, dt) {
  for (const c of state.confetti) {
    c.vy += 420 * dt;
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.life -= dt;
  }
  state.confetti = state.confetti.filter((c) => c.life > 0 && c.y < 730);
}

export function stepWorld(state, dt) {
  state.phaseT += dt;
  if (state.phase === 'kickoff' && state.phaseT >= KICKOFF_SECONDS) {
    state.phase = 'play';
    state.message = '';
  }
  if (state.phase === 'goal' && state.phaseT >= CELEBRATION_SECONDS) {
    resetKickoff(state, 1 - state.goalTeam);
  }
  if (state.phase === 'play') {
    state.clock = Math.max(0, state.clock - dt);
    if (state.clock <= 0) {
      state.phase = 'fulltime';
      state.phaseT = 0;
      state.message = 'FULL TIME';
      state.winnerText =
        state.score[0] === state.score[1]
          ? 'Honours even at the pier.'
          : `${TEAMS[state.score[0] > state.score[1] ? 0 : 1].name} take the derby.`;
      state.events.push('whistle');
      state.ball.owner = null;
    }
  }
  state.crowdExcite = Math.max(0, state.crowdExcite - dt * 0.45);
  stepPlayers(state, dt);
  stepBall(state, dt);
  tryCatch(state);
  tryTackles(state);
  // Only a ball in open play can cross a line for a goal: during the
  // celebration the ball is already past the line and must not score again.
  if (state.phase === 'play') checkGoalLines(state);
  stepConfetti(state, dt);
}

export function controlledPlayer(state) {
  // The player the human drives: nearest teammate to the ball, or the carrier.
  if (state.ball.owner && state.ball.owner.team === 0) return state.ball.owner;
  let best = null;
  let bestD = Infinity;
  for (const p of state.players) {
    if (p.team !== 0) continue;
    const d = distance(p.x, p.y, state.ball.x, state.ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}
