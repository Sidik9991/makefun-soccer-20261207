// Harbour Lights FC — everything the eye sees.
// One job: draw the dusk harbour ground, the pitch, the players, the ball
// and the scoreboard from the match state, nothing else.
import { BALL, GOAL, PITCH, TEAMS, VIEW } from './config.js';
import { clamp } from './random.js';
import { pitchCenterY } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, '#1b2340');
  sky.addColorStop(0.35, '#3a2f5e');
  sky.addColorStop(0.62, '#8a4a63');
  sky.addColorStop(1, '#2c1f3d');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Low sun sinking behind the harbour cranes.
  const sunX = 1080;
  const sunY = 88;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
  glow.addColorStop(0, 'rgba(255, 190, 110, 0.95)');
  glow.addColorStop(0.4, 'rgba(255, 140, 90, 0.45)');
  glow.addColorStop(1, 'rgba(255, 140, 90, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
  ctx.fillStyle = '#ffd9a0';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 26, 0, Math.PI * 2);
  ctx.fill();
  // Harbour cranes and masts on the horizon, silhouetted.
  ctx.strokeStyle = '#141126';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(120, 92);
  ctx.lineTo(120, 30);
  ctx.lineTo(190, 52);
  ctx.moveTo(120, 40);
  ctx.lineTo(70, 60);
  ctx.moveTo(1130, 92);
  ctx.lineTo(1130, 44);
  ctx.lineTo(1190, 66);
  ctx.stroke();
  void t;
}

function drawStands(ctx, state, t) {
  // Two stands, top and bottom, packed with crowd dots that jump on goals.
  for (const band of [{ y: 0, h: 88 }, { y: 632, h: 88 }]) {
    ctx.fillStyle = '#241d33';
    ctx.fillRect(0, band.y, VIEW.width, band.h);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(0, band.y + band.h - 6, VIEW.width, 6);
  }
  for (const fan of state.crowd) {
    const jump = state.crowdExcite * fan.amp * Math.abs(Math.sin(t * 9 + fan.phase));
    const bob = Math.sin(t * 2 + fan.phase) * 0.8;
    ctx.fillStyle = fan.hue;
    ctx.beginPath();
    ctx.arc(fan.x, fan.y - jump + bob, 3.1, 0, Math.PI * 2);
    ctx.fill();
  }
  // Floodlight pylons at the four corners, glowing over the pitch.
  for (const [fx, fy] of [[64, 92], [1216, 92], [64, 628], [1216, 628]]) {
    const glow = ctx.createRadialGradient(fx, fy, 2, fx, fy, 150);
    glow.addColorStop(0, 'rgba(255, 244, 200, 0.5)');
    glow.addColorStop(1, 'rgba(255, 244, 200, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(fx - 150, fy - 150, 300, 300);
    ctx.fillStyle = '#f5efc8';
    ctx.beginPath();
    ctx.arc(fx, fy, 7, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPitch(ctx) {
  const { x, y, width: w, height: h } = PITCH;
  const cy = pitchCenterY();
  // Mown stripes, alternating down the pitch.
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f8f4e' : '#2a8447';
    ctx.fillRect(x + (w / 12) * i, y, w / 12 + 1, h);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + w / 2, cy, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(x + w / 2, cy, 5, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes, six-yard boxes and spots, both ends.
  for (const side of [0, 1]) {
    const gx = side === 0 ? x : x + w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(gx, gx + dir * 150), cy - 150, 150, 300);
    ctx.strokeRect(Math.min(gx, gx + dir * 62), cy - 92, 62, 184);
    ctx.beginPath();
    ctx.arc(gx + dir * 104, cy, 4, 0, Math.PI * 2);
    ctx.fill();
    // Corner arcs.
    ctx.beginPath();
    ctx.arc(gx, side === 0 ? y : y, 14, side === 0 ? 0 : Math.PI / 2, side === 0 ? Math.PI / 2 : Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(gx, y + h, 14, side === 0 ? -Math.PI / 2 : Math.PI, side === 0 ? 0 : Math.PI * 1.5);
    ctx.stroke();
  }
}

function drawGoals(ctx) {
  const cy = pitchCenterY();
  for (const side of [0, 1]) {
    const gx = side === 0 ? PITCH.x : PITCH.x + PITCH.width;
    const dir = side === 0 ? -1 : 1;
    // Net: fine mesh behind the line.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(Math.min(gx, gx + dir * GOAL.depth), cy - GOAL.halfWidth, GOAL.depth, GOAL.halfWidth * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    for (let i = -GOAL.halfWidth; i <= GOAL.halfWidth; i += 12) {
      ctx.beginPath();
      ctx.moveTo(gx, cy + i);
      ctx.lineTo(gx + dir * GOAL.depth, cy + i);
      ctx.stroke();
    }
    // Posts and crossbar, thick white.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(gx, cy - GOAL.halfWidth);
    ctx.lineTo(gx, cy + GOAL.halfWidth);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(gx, cy - GOAL.halfWidth);
    ctx.lineTo(gx + dir * GOAL.depth, cy - GOAL.halfWidth);
    ctx.moveTo(gx, cy + GOAL.halfWidth);
    ctx.lineTo(gx + dir * GOAL.depth, cy + GOAL.halfWidth);
    ctx.stroke();
  }
}

function drawPlayers(ctx, state, controlled) {
  const sorted = [...state.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) {
    const team = TEAMS[p.team];
    const kit = p.role === 'GK' ? team.gkKit : team.kit;
    const trim = p.role === 'GK' ? team.gkTrim : team.trim;
    const tired = p.stamina < 25;
    // Shadow, then the body: a kit-coloured disc with a trim ring.
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(p.x + 3, p.y + 13, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = kit;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = trim;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
    ctx.stroke();
    // Facing tick, so the run direction reads at a glance.
    ctx.strokeStyle = trim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + p.faceX * 17, p.y + p.faceY * 17);
    ctx.stroke();
    // Shirt number.
    ctx.fillStyle = trim;
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.num), p.x, p.y + 0.5);
    // The controlled player gets a bright ring and a stamina bar.
    if (p === controlled) {
      ctx.strokeStyle = '#ffe66d';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 19, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      roundRect(ctx, p.x - 20, p.y + 21, 40, 6, 3);
      ctx.fill();
      ctx.fillStyle = tired ? '#ff5a4e' : '#7dff8a';
      roundRect(ctx, p.x - 19, p.y + 22, 38 * clamp(p.stamina / 100, 0, 1), 4, 2);
      ctx.fill();
    }
    // A tired player shows it: a small puff above the head.
    if (tired) {
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillText('…', p.x, p.y - 20);
    }
  }
}

function drawBall(ctx, state) {
  const ball = state.ball;
  // The trail: a fading line so the ball reads at speed.
  if (ball.trail.length > 1) {
    for (let i = 1; i < ball.trail.length; i++) {
      const a = i / ball.trail.length;
      ctx.strokeStyle = `rgba(255,255,255,${(a * 0.55).toFixed(2)})`;
      ctx.lineWidth = 2 + a * 4;
      ctx.beginPath();
      ctx.moveTo(ball.trail[i - 1].x, ball.trail[i - 1].y);
      ctx.lineTo(ball.trail[i].x, ball.trail[i].y);
      ctx.stroke();
    }
  }
  // The shadow shrinks as the ball rises: the arc reads without words.
  const shadowScale = clamp(1 - ball.z / 260, 0.35, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 4, BALL.radius * shadowScale + 2, 4.5 * shadowScale + 1, 0, 0, Math.PI * 2);
  ctx.fill();
  const by = ball.y - ball.z;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, by, BALL.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(ball.x, by, BALL.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(ball.x - 2.5, by - 2, 2.6, 0, Math.PI * 2);
  ctx.arc(ball.x + 3.5, by + 2.5, 2, 0, Math.PI * 2);
  ctx.fill();
}

function drawConfetti(ctx, state) {
  for (const c of state.confetti) {
    ctx.fillStyle = c.colour;
    ctx.fillRect(c.x - c.size / 2, c.y - c.size / 2, c.size, c.size * 0.6);
  }
}

function clockText(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function drawScoreboard(ctx, state) {
  const w = 470;
  const x = (VIEW.width - w) / 2;
  const y = 8;
  ctx.fillStyle = 'rgba(10, 12, 24, 0.88)';
  roundRect(ctx, x, y, w, 52, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, 52, 10);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 21px system-ui, sans-serif';
  ctx.fillStyle = TEAMS[0].kit;
  ctx.fillText('HBR', x + 52, y + 27);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 26px system-ui, sans-serif';
  ctx.fillText(`${state.score[0]}  –  ${state.score[1]}`, x + w / 2 - 30, y + 27);
  ctx.fillStyle = TEAMS[1].kit;
  ctx.font = '700 21px system-ui, sans-serif';
  ctx.fillText('EMB', x + w - 52, y + 27);
  // Clock, in its own amber chip.
  ctx.fillStyle = '#ffb703';
  roundRect(ctx, x + w / 2 + 52, y + 10, 92, 32, 7);
  ctx.fill();
  ctx.fillStyle = '#1a1200';
  ctx.font = '800 21px ui-monospace, monospace';
  ctx.fillText(clockText(state.clock), x + w / 2 + 98, y + 27);
  // Team names, small, under the bar.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillText('HARBOUR LIGHTS  •  EMBER ROVERS', x + w / 2, y + 66);
}

function drawBanners(ctx, state, charge) {
  const cx = VIEW.width / 2;
  if (state.phase === 'goal') {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, 300, VIEW.width, 96);
    ctx.fillStyle = '#ffe66d';
    ctx.font = '900 64px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GOAL!', cx, 342);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.fillText(`${TEAMS[state.goalTeam].name} score at the pier`, cx, 380);
  } else if (state.phase === 'fulltime') {
    ctx.fillStyle = 'rgba(8, 10, 22, 0.72)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 58px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FULL TIME', cx, 300);
    ctx.font = '700 30px system-ui, sans-serif';
    ctx.fillText(`${TEAMS[0].name} ${state.score[0]} – ${state.score[1]} ${TEAMS[1].name}`, cx, 356);
    ctx.fillStyle = '#ffe66d';
    ctx.font = '600 22px system-ui, sans-serif';
    ctx.fillText(state.winnerText, cx, 398);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 24px system-ui, sans-serif';
    ctx.fillText('Press R to play again', cx, 452);
  } else if (state.phase === 'kickoff' && state.message) {
    // High on the pitch, clear of the centre spot: the kickoff frame must
    // still show the ball and both forwards waiting for the whistle.
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    roundRect(ctx, cx - 130, 216, 260, 56, 12);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.message, cx, 245);
  }
  // Shot-charge bar, above the controlled player's head of steam.
  if (charge > 0.02) {
    const bw = 190;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    roundRect(ctx, cx - bw / 2, 636, bw, 16, 8);
    ctx.fill();
    ctx.fillStyle = charge > 0.66 ? '#ff5a4e' : charge > 0.33 ? '#ffb703' : '#7dff8a';
    roundRect(ctx, cx - bw / 2 + 2, 638, (bw - 4) * clamp(charge, 0, 1), 12, 6);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SHOT POWER — release K to shoot', cx, 664);
  }
}

function drawHints(ctx, muted) {
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('WASD move  •  Space / click pass  •  Shift sprint  •  hold K shoot  •  P pause  •  M mute', 16, 706);
  ctx.textAlign = 'right';
  ctx.fillText(muted ? 'MUTED' : 'SOUND ON', VIEW.width - 16, 706);
}

export function draw(state, ctx, t, opts = {}) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawSky(ctx, t);
  drawStands(ctx, state, t);
  drawPitch(ctx);
  drawGoals(ctx);
  drawPlayers(ctx, state, opts.controlled || null);
  drawBall(ctx, state);
  drawConfetti(ctx, state);
  drawBanners(ctx, state, opts.charge || 0);
  // The scoreboard draws last, above any banner or dimming: the score and
  // the clock must stay readable in every frame, full time included.
  drawScoreboard(ctx, state);
  if (opts.paused) {
    ctx.fillStyle = 'rgba(8, 10, 22, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 52px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2);
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillText('Press P to resume', VIEW.width / 2, VIEW.height / 2 + 44);
  }
  drawHints(ctx, !!opts.muted);
}

export { clockText };
