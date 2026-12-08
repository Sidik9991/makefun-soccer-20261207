// Harbour Lights FC — deterministic shot stages for screenshots.
// One job: given ?shot=attack|save|goal|end&seed=N, pose the match exactly
// as the screenshot needs it, then freeze it so the frame never drifts.
// The cover is the attack: the home forward on the ball at the edge of the
// box, a presser on his shoulder, the keeper set — the derby's decisive
// moment, not a static kickoff. The save shows the other end of a shot:
// the ball rising, the keeper thrown sideways at it.
import { PITCH } from './config.js';
import { pitchCenterY } from './world.js';

function placePlayers(state) {
  // A believable spread for a still: both teams up the pitch, not on top
  // of each other and not hiding behind the scoreboard.
  const spread = [
    [0.16, 0.42],
    [0.3, 0.2],
    [0.3, 0.8],
    [0.48, 0.62],
    [0.55, 0.35],
  ];
  state.players.forEach((p, i) => {
    const s = spread[i % 5];
    const fx = p.team === 0 ? s[0] : 1 - s[0];
    p.x = PITCH.x + fx * PITCH.width;
    p.y = PITCH.y + s[1] * PITCH.height;
    p.vx = 0;
    p.vy = 0;
    p.moveX = 0;
    p.moveY = 0;
  });
}

function find(state, team, role, nth = 0) {
  return state.players.filter((p) => p.team === team && p.role === role)[nth];
}

function pose(p, fx, fy, faceX, faceY) {
  // Place a player by pitch fractions and set the way he faces.
  p.x = PITCH.x + fx * PITCH.width;
  p.y = PITCH.y + fy * PITCH.height;
  p.vx = 0;
  p.vy = 0;
  p.moveX = 0;
  p.moveY = 0;
  if (faceX !== undefined) {
    p.faceX = faceX;
    p.faceY = faceY;
  }
}

export function applyShot(state, name) {
  const ball = state.ball;
  const cy = pitchCenterY();
  if (name === 'attack') {
    // THE COVER. 1–1, a minute left: the home forward carries the ball at
    // the edge of the Ember box, a defender presses his shoulder, a second
    // covers the far post, the keeper is set on his line, and the crowd is
    // on its feet. Everything the game is about is in this one frame.
    state.phase = 'play';
    state.clock = 64;
    state.score = [1, 1];
    state.message = '';
    state.crowdExcite = 0.4;
    const carrier = find(state, 0, 'FW');
    pose(carrier, 0.8, 0.415, 0.93, 0.36);
    carrier.stamina = 62;
    pose(find(state, 0, 'MF'), 0.66, 0.68, 1, -0.2);
    pose(find(state, 0, 'DF', 0), 0.47, 0.27, 1, 0);
    pose(find(state, 0, 'DF', 1), 0.5, 0.75, 1, 0);
    pose(find(state, 0, 'GK'), 0.035, 0.5, 1, 0);
    pose(find(state, 1, 'GK'), 0.975, 0.47, -1, 0);
    pose(find(state, 1, 'DF', 0), 0.84, 0.46, -0.85, -0.5);
    pose(find(state, 1, 'DF', 1), 0.9, 0.62, -1, 0.1);
    pose(find(state, 1, 'MF'), 0.72, 0.26, -0.9, 0.44);
    pose(find(state, 1, 'FW'), 0.33, 0.52, -1, 0);
    ball.owner = carrier;
    ball.receiver = null;
    ball.x = carrier.x + carrier.faceX * 17;
    ball.y = carrier.y + carrier.faceY * 17;
    ball.z = 0;
    ball.vx = 0;
    ball.vy = 0;
    ball.vz = 0;
    // The dribble's trail, kicked ahead of the carrier's feet.
    ball.trail = [];
    for (let i = 1; i <= 6; i++) {
      ball.trail.push({ x: ball.x - i * 7.5, y: ball.y - i * 3 });
    }
    return 'attack';
  }
  if (name === 'save') {
    // The shot and the save: a rising strike halfway to the top corner,
    // its trail arcing behind it, and the Ember keeper thrown fully
    // sideways at it, arms stretched past his head.
    placePlayers(state);
    state.phase = 'play';
    state.clock = 38;
    state.score = [1, 0];
    state.message = '';
    state.crowdExcite = 0.55;
    const shooter = find(state, 0, 'FW');
    pose(shooter, 0.7, 0.53, 0.96, -0.28);
    shooter.stamina = 48;
    const keeper = find(state, 1, 'GK');
    pose(keeper, 0.988, 0.47, -1, -0.2);
    keeper.diveT = 0.3;
    pose(find(state, 1, 'DF', 0), 0.88, 0.61, -0.8, -0.6);
    pose(find(state, 0, 'MF'), 0.6, 0.7, 1, -0.3);
    pose(find(state, 1, 'MF'), 0.78, 0.27, -0.9, 0.3);
    ball.owner = null;
    ball.receiver = null;
    ball.x = PITCH.x + PITCH.width - 84;
    ball.y = cy - 30;
    ball.z = 30;
    ball.vx = 760;
    ball.vy = -70;
    ball.vz = 190;
    ball.lastTouch = 0;
    // The arc behind the ball: oldest point first, furthest back, the
    // path curving down toward the boot it left.
    ball.trail = [];
    for (let i = 13; i >= 1; i--) {
      ball.trail.push({ x: ball.x - i * 12.5, y: ball.y + i * 1.3 + i * i * 0.05 });
    }
    return 'save';
  }
  if (name === 'start') {
    state.phase = 'kickoff';
    state.phaseT = 0.4;
    state.clock = 120;
    state.score = [0, 0];
    state.message = 'KICK OFF';
    return 'start';
  }
  if (name === 'play') {
    placePlayers(state);
    state.phase = 'play';
    state.clock = 83;
    state.score = [0, 0];
    state.message = '';
    // A ground pass travelling: the passer has just released it, the
    // receiver runs onto it, and the trail shows the ball's path.
    const passer = state.players.find((p) => p.team === 0 && p.role === 'MF');
    const receiver = state.players.find((p) => p.team === 0 && p.role === 'FW');
    passer.x = PITCH.x + PITCH.width * 0.42;
    passer.y = cy + 60;
    receiver.x = PITCH.x + PITCH.width * 0.66;
    receiver.y = cy - 70;
    ball.owner = null;
    ball.receiver = receiver;
    ball.x = PITCH.x + PITCH.width * 0.54;
    ball.y = cy - 8;
    ball.z = 0;
    ball.vx = 430;
    ball.vy = -120;
    ball.vz = 0;
    ball.trail = [];
    for (let i = 0; i < 14; i++) {
      ball.trail.push({ x: ball.x - (430 / 60) * (14 - i), y: ball.y + (120 / 60) * (14 - i) });
    }
    const chaser = state.players.find((p) => p.team === 1 && p.role === 'MF');
    chaser.x = passer.x + 40;
    chaser.y = passer.y - 30;
    return 'play';
  }
  if (name === 'goal') {
    placePlayers(state);
    state.phase = 'goal';
    state.phaseT = 0.9;
    state.clock = 47;
    state.score = [1, 0];
    state.goalTeam = 0;
    state.message = 'GOAL!';
    state.crowdExcite = 1;
    // The ball has just crossed the right line, inside the mouth.
    ball.owner = null;
    ball.receiver = null;
    ball.x = PITCH.x + PITCH.width + 14;
    ball.y = cy + 20;
    ball.z = 6;
    ball.vx = 300;
    ball.vy = 40;
    ball.vz = 0;
    ball.trail = [];
    for (let i = 0; i < 12; i++) {
      ball.trail.push({ x: ball.x - 26 * (12 - i), y: ball.y - 3 * (12 - i) });
    }
    // The scorer wheels away with both arms up, a teammate runs in to
    // join him, and the beaten keeper is sprawled where his dive ended.
    const scorer = find(state, 0, 'FW');
    pose(scorer, 0.95, 0.6, -0.2, 1);
    scorer.celebrate = true;
    const mate = find(state, 0, 'MF');
    pose(mate, 0.9, 0.68, 0.8, -0.4);
    mate.celebrate = true;
    const beaten = find(state, 1, 'GK');
    pose(beaten, 0.985, 0.57, -1, 0);
    beaten.diveT = 0.3;
    // Confetti frozen mid-burst over the goal.
    state.confetti = [];
    for (let i = 0; i < 90; i++) {
      const a = (i / 90) * Math.PI * 2;
      const r = 30 + (i % 7) * 22;
      state.confetti.push({
        x: ball.x + Math.cos(a) * r,
        y: cy + Math.sin(a) * r * 0.7,
        vx: 0,
        vy: 0,
        colour: ['#ffd166', '#0fb5a3', '#ff6a45', '#f4f1de'][i % 4],
        size: 4 + (i % 4),
        life: 2,
      });
    }
    return 'goal';
  }
  if (name === 'end') {
    placePlayers(state);
    state.phase = 'fulltime';
    state.phaseT = 1;
    state.clock = 0;
    state.score = [2, 1];
    state.message = 'FULL TIME';
    state.winnerText = 'Harbour Lights take the derby.';
    ball.owner = null;
    ball.receiver = null;
    ball.x = PITCH.x + PITCH.width * 0.5;
    ball.y = cy;
    ball.z = 0;
    ball.vx = 0;
    ball.vy = 0;
    ball.vz = 0;
    ball.trail = [];
    return 'end';
  }
  return null;
}
