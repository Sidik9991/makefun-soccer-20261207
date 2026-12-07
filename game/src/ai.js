// Harbour Lights FC — the other nine players' brains.
// One job: decide where every non-controlled player runs. Teammates make
// runs and cover space; opponents press the carrier; keepers guard the line.
import { GOAL, PITCH } from './config.js';
import { clamp, distance } from './random.js';
import { ownGoalX, pitchCenterY } from './world.js';

function setRun(player, tx, ty, sprint = false) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const d = Math.hypot(dx, dy);
  if (d < 6) {
    player.moveX = 0;
    player.moveY = 0;
  } else {
    player.moveX = dx / d;
    player.moveY = dy / d;
  }
  player.sprint = sprint;
}

function nearestTo(players, team, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of players) {
    if (p.team !== team) continue;
    const d = distance(p.x, p.y, x, y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

function keeperBrain(state, keeper, dt) {
  const ball = state.ball;
  const gx = ownGoalX(keeper.team);
  const cy = pitchCenterY();
  const inset = keeper.team === 0 ? 26 : -26;
  const guardX = gx + inset;
  // Shade toward the centre of the goal, not the ball's exact line: a
  // keeper glued to the ball leaves no post open and no shot can beat him.
  const guardY = clamp(cy + (ball.y - cy) * 0.35, cy - GOAL.halfWidth - 26, cy + GOAL.halfWidth + 26);
  const ballComing = ball.owner === null && Math.hypot(ball.vx, ball.vy) > 380;
  const headingHere = ballComing && Math.sign(ball.vx) === Math.sign(gx - ball.x);
  // Reaction time: a human keeper needs a beat to read the strike. While
  // the ball is held the clock resets, so the delay applies to every shot.
  if (ball.owner) keeper.reactT = 0.12;
  else if (keeper.reactT > 0) keeper.reactT -= dt;
  if (headingHere && keeper.reactT <= 0 && distance(ball.x, ball.y, gx, cy) < 230) {
    // Dive: burst along the line to the ball's height to smother the shot.
    // He holds the line and moves sideways — chasing the ball's x would
    // waste the dive running after a ball that is already past him.
    keeper.diveT = 0.35;
    setRun(keeper, guardX, clamp(ball.y, cy - GOAL.halfWidth, cy + GOAL.halfWidth), false);
  } else {
    setRun(keeper, guardX, guardY);
  }
  void dt;
}

function outfieldBrain(state, player) {
  const ball = state.ball;
  const carrier = ball.owner;
  const myTeamHasBall = carrier && carrier.team === player.team;
  const ballFree = !carrier;

  if (player.role === 'GK') return;

  if (ballFree) {
    // Loose ball: the nearest of each side chases, the rest hold shape.
    const chaser = nearestTo(state.players, player.team, ball.x, ball.y);
    if (chaser === player) {
      setRun(player, ball.x + ball.vx * 0.18, ball.y + ball.vy * 0.18, true);
      return;
    }
    if (ball.receiver === player) {
      setRun(player, ball.x + ball.vx * 0.3, ball.y + ball.vy * 0.3, true);
      return;
    }
    holdShape(state, player);
    return;
  }

  if (myTeamHasBall) {
    if (player === carrier) return; // the carrier is driven by input or a pass
    const ahead = carrier.faceX;
    // Make a run: push upfield into space ahead of the ball.
    const runX = clamp(carrier.x + ahead * 190 + (player.homeX - carrier.x) * 0.25, PITCH.x + 30, PITCH.x + PITCH.width - 30);
    const runY = clamp(player.homeY + (ball.y - pitchCenterY()) * 0.3, PITCH.y + 30, PITCH.y + PITCH.height - 30);
    setRun(player, runX, runY, distance(player.x, player.y, runX, runY) > 180);
    return;
  }

  // The two nearest outfielders press the carrier; the rest fall goalside
  // into shape, so pressing never leaves the goal undefended.
  const pressers = state.players
    .filter((p) => p.team === player.team && p.role !== 'GK')
    .sort((a, b) => distance(a.x, a.y, carrier.x, carrier.y) - distance(b.x, b.y, carrier.x, carrier.y))
    .slice(0, 2);
  if (pressers.includes(player)) {
    setRun(player, carrier.x, carrier.y, true);
    return;
  }
  holdShape(state, player);
}

function holdShape(state, player) {
  const ball = state.ball;
  const shift = (ball.x - (PITCH.x + PITCH.width / 2)) * 0.18;
  const tx = clamp(player.homeX + shift, PITCH.x + 24, PITCH.x + PITCH.width - 24);
  const ty = clamp(player.homeY + (ball.y - pitchCenterY()) * 0.22, PITCH.y + 24, PITCH.y + PITCH.height - 24);
  setRun(player, tx, ty);
}

export function updateAI(state, controlled, dt) {
  for (const p of state.players) {
    if (p === controlled) continue;
    if (p.role === 'GK') keeperBrain(state, p, dt);
    else outfieldBrain(state, p);
  }
  // The carrier's teammates never crowd the ball: keepers and pressers act
  // through the same brains above, so no second pass is needed.
  void dt;
}
