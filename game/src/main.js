// Harbour Lights FC — the loop that ties input, AI, world and render.
// One job: read the human, let the AI move the rest, step the match, draw
// it, and play the sounds the match asks for. Nothing else lives here.
import { SHOT, VIEW } from './config.js';
import { createInput } from './input.js';
import { updateAI } from './ai.js';
import { draw } from './render.js';
import { isMuted, playEvent, toggleMute, unlockAudio } from './audio.js';
import { applyShot } from './shots.js';
import { controlledPlayer, createMatch, passBall, shootBall, stepWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1') || 1;
let state = createMatch(seed);
const shotName = params.get('shot');
const frozenShot = shotName ? applyShot(state, shotName) : null;

const input = createInput(canvas);
let paused = false;
let charge = 0;
let charging = false;
let lastTime = performance.now();
let elapsed = 0;

function bestPassTarget(me) {
  // The teammate furthest upfield in the direction the carrier faces,
  // so a pass always builds the move rather than going backwards.
  let best = null;
  let bestScore = -Infinity;
  for (const mate of state.players) {
    if (mate.team !== me.team || mate === me) continue;
    const forward = (mate.x - me.x) * me.faceX + (mate.y - me.y) * me.faceY;
    const score = forward * 1.4 - Math.hypot(mate.x - me.x, mate.y - me.y) * 0.35;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  elapsed += dt;

  if (input.takePressed('pause')) paused = !paused;
  if (input.takePressed('mute')) toggleMute();
  if (input.takePressed('restart')) {
    state = createMatch((Math.random() * 1e9) | 0);
    paused = false;
    charge = 0;
    charging = false;
  }
  if (input.takePressed('clickPass')) unlockAudio();

  const me = controlledPlayer(state);
  for (const p of state.players) p.controlled = p === me;

  if (!paused && state.phase !== 'fulltime') {
    // Human intent for the controlled player.
    const mv = input.move();
    me.moveX = mv.x;
    me.moveY = mv.y;
    me.sprint = input.sprint();

    // Pass: Space sends it to the best runner; a click sends it there.
    const click = input.takeClick();
    if (click && state.ball.owner === me) {
      passBall(state, me, click.x, click.y);
    } else if (input.takePressed('pass') && state.ball.owner === me) {
      const target = bestPassTarget(me);
      if (target) passBall(state, me, target.x + target.faceX * 30, target.y + target.faceY * 30);
    }

    // Shoot: hold K to charge, release to strike. A tap is a weak shot.
    // Charging only counts while the carrier holds the ball: losing it
    // mid-charge must not leave a full-power shot waiting for the next touch.
    if (input.shootHeld() && state.ball.owner === me) {
      if (!charging) charging = true;
      charge = Math.min(1, charge + dt / SHOT.chargeSeconds);
    } else if (charging) {
      if (state.ball.owner === me) shootBall(state, me, Math.max(0.15, charge));
      charging = false;
      charge = 0;
    } else {
      charge = 0;
      charging = false;
    }

    updateAI(state, me, dt);
    stepWorld(state, dt);
  } else if (state.phase === 'fulltime') {
    // The whistle has gone: only the restart key does anything.
    updateAI(state, me, 0);
  }

  // Sounds: the world queues events, the loop plays them once.
  for (const event of state.events) playEvent(event);
  state.events.length = 0;

  draw(state, ctx, elapsed, { controlled: me, charge, paused, muted: isMuted() });
  const status = document.getElementById('status');
  if (status) {
    status.textContent = `Harbour Lights ${state.score[0]}, Ember Rovers ${state.score[1]}, ${Math.ceil(state.clock)} seconds left.`;
  }
  requestAnimationFrame(frame);
}

if (frozenShot) {
  // A screenshot stage: pose once, draw once, never advance. The frame the
  // camera takes is the frame the game posed, every single time.
  const me = controlledPlayer(state);
  for (const p of state.players) p.controlled = p === me;
  // Sound was never muted by a human in a frozen shot: report the real
  // state instead of stamping MUTED on every screenshot.
  draw(state, ctx, 0.6, { controlled: me, charge: 0, paused: false, muted: isMuted() });
} else {
  draw(state, ctx, 0, { controlled: controlledPlayer(state), charge: 0, paused: false, muted: isMuted() });
  requestAnimationFrame(frame);
}

window.addEventListener('pointerdown', unlockAudio, { once: true });
window.addEventListener('keydown', unlockAudio, { once: true });
