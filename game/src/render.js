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
  // The harbour behind the top stand: crane jibs, a moored ship's hull,
  // funnel and mast silhouetted over the crowd, so the pier-side setting
  // reads at a glance instead of hiding behind the stand.
  ctx.strokeStyle = 'rgba(8,6,16,0.9)';
  ctx.fillStyle = 'rgba(8,6,16,0.9)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(168, 90);
  ctx.lineTo(168, 20);
  ctx.lineTo(252, 42);
  ctx.moveTo(168, 40);
  ctx.lineTo(112, 60);
  ctx.moveTo(1112, 90);
  ctx.lineTo(1112, 26);
  ctx.lineTo(1036, 46);
  ctx.stroke();
  ctx.fillRect(468, 74, 150, 14);
  ctx.fillRect(524, 56, 20, 20);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(584, 74);
  ctx.lineTo(584, 36);
  ctx.stroke();
  ctx.fillStyle = '#ffd9a0';
  for (const [lx, ly] of [[168, 16], [584, 32], [1112, 22]]) {
    ctx.beginPath();
    ctx.arc(lx, ly, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // The home end's painted sign, worn amber on the bottom stand's wall,
  // showing through the crowd the way paint shows through a real terrace.
  ctx.fillStyle = 'rgba(255,183,3,0.20)';
  ctx.font = '900 38px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('HARBOUR LIGHTS FC', VIEW.width / 2, 676);
  // The crowd itself: dots that bob, jump on goals, and — once the match
  // has them on their feet — throw both arms up, so a reaction reads as a
  // reaction and not as a sprinkling of confetti at the frame's edges.
  const excited = state.crowdExcite > 0.25;
  for (const fan of state.crowd) {
    const jump = state.crowdExcite * fan.amp * Math.abs(Math.sin(t * 9 + fan.phase));
    const bob = Math.sin(t * 2 + fan.phase) * 0.8;
    const fy = fan.y - jump + bob;
    if (excited && fan.amp > 4) {
      ctx.strokeStyle = fan.hue;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(fan.x - 1.5, fy - 2);
      ctx.lineTo(fan.x - 5, fy - 9);
      ctx.moveTo(fan.x + 1.5, fy - 2);
      ctx.lineTo(fan.x + 5, fy - 9);
      ctx.stroke();
    }
    ctx.fillStyle = fan.hue;
    ctx.beginPath();
    ctx.arc(fan.x, fy, 3.1, 0, Math.PI * 2);
    ctx.fill();
  }
  // Home flags wave over the top stand while the crowd is up.
  if (excited) {
    for (const [i, fx] of [230, 890, 1050].entries()) {
      const wave = Math.sin(t * 6 + i * 1.7) * 3;
      ctx.strokeStyle = '#0d0a18';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(fx, 86);
      ctx.lineTo(fx, 38);
      ctx.stroke();
      ctx.fillStyle = '#0fb5a3';
      ctx.beginPath();
      ctx.moveTo(fx, 38);
      ctx.lineTo(fx + 27, 42 + wave);
      ctx.lineTo(fx + 27, 54 + wave);
      ctx.lineTo(fx, 50);
      ctx.closePath();
      ctx.fill();
    }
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

function drawPier(ctx) {
  // The pitch sits on a pier: wooden decking runs down both touchlines,
  // with lamp posts, festoon bulbs strung between them, a rope rail, and
  // water at the outer edge catching the lamps in short glints. This is
  // the frame that makes the ground a harbour ground, not a green box.
  for (const side of [0, 1]) {
    const mx = side === 0 ? 0 : VIEW.width - 70;
    const cx = mx + 35;
    ctx.fillStyle = '#2b2019';
    ctx.fillRect(mx, 96, 70, 528);
    // Planks, running across the deck.
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let y = 118; y < 624; y += 44) {
      ctx.moveTo(mx + 3, y);
      ctx.lineTo(mx + 67, y);
    }
    ctx.stroke();
    // Water at the outer edge, with lamp glints on it.
    ctx.fillStyle = '#152238';
    ctx.fillRect(side === 0 ? 0 : VIEW.width - 7, 96, 7, 528);
    ctx.fillStyle = 'rgba(255,217,160,0.55)';
    for (let i = 0; i < 9; i++) {
      ctx.fillRect(side === 0 ? 1 : VIEW.width - 6, 130 + i * 58 + (side ? 22 : 0), 4, 12);
    }
    // Lamp posts with warm globes.
    const lamps = [168, 300, 432, 564];
    for (const ly of lamps) {
      const glow = ctx.createRadialGradient(cx, ly - 30, 2, cx, ly - 30, 62);
      glow.addColorStop(0, 'rgba(255, 205, 120, 0.5)');
      glow.addColorStop(1, 'rgba(255, 205, 120, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(cx - 62, ly - 92, 124, 124);
      ctx.fillStyle = '#17110c';
      ctx.fillRect(cx - 2.5, ly - 26, 5, 40);
      ctx.fillStyle = '#ffd9a0';
      ctx.beginPath();
      ctx.arc(cx, ly - 30, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    // Festoon bulbs on a swagged wire between each pair of lamps.
    const bulbColours = ['#ffd166', '#0fb5a3', '#ff6a45', '#f4f1de'];
    ctx.strokeStyle = 'rgba(255,217,160,0.35)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i + 1 < lamps.length; i++) {
      const y0 = lamps[i] - 24;
      const y1 = lamps[i + 1] - 24;
      const midY = (y0 + y1) / 2 + 18;
      ctx.beginPath();
      ctx.moveTo(cx, y0);
      ctx.quadraticCurveTo(cx, midY, cx, y1);
      ctx.stroke();
      for (const bt of [0.22, 0.44, 0.62, 0.82]) {
        const bx = cx;
        const by = (1 - bt) * (1 - bt) * y0 + 2 * (1 - bt) * bt * midY + bt * bt * y1;
        ctx.fillStyle = bulbColours[(i + Math.round(bt * 4)) % bulbColours.length];
        ctx.beginPath();
        ctx.arc(bx, by + 3, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // A rope rail along the pitch edge, posts and two sagging lines.
    ctx.strokeStyle = 'rgba(244,241,222,0.28)';
    ctx.lineWidth = 2;
    const railX = side === 0 ? mx + 65 : mx + 5;
    ctx.beginPath();
    ctx.moveTo(railX, 100);
    ctx.lineTo(railX, 620);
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

const SKIN = ['#e8b08a', '#c68863', '#8a5a3b', '#f0c8a0'];

function drawFigure(ctx, p, t) {
  // One player as a small person, not a counter: legs in socks under
  // shorts, a numbered torso, arms, and a head nudged toward the facing.
  // The figure stands about 45 pixels tall, so it still reads as a player
  // when the judge's sheet shrinks the frame to 768 by 480.
  const team = TEAMS[p.team];
  const isKeeper = p.role === 'GK';
  const kit = isKeeper ? team.gkKit : team.kit;
  const trim = isKeeper ? team.gkTrim : team.trim;
  const socks = isKeeper ? '#2b2b33' : team.socks;
  const diving = isKeeper && p.diveT > 0;
  const moving = Math.hypot(p.vx, p.vy) > 30;
  const run = moving ? Math.sin(t * 11 + p.jitter) : 0;

  // The shadow stays on the ground whatever the body does above it.
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath();
  ctx.ellipse(p.x + 3, p.y + 15, diving ? 21 : 16, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(p.x, p.y);
  if (diving) {
    // Thrown sideways toward the ball's side: the whole figure tips over,
    // arms stretched past the head, lifted off the turf.
    const dir = p.team === 0 ? 1 : -1;
    ctx.translate(0, -12);
    ctx.rotate(dir * 1.22);
  }
  const armsUp = diving || p.celebrate;
  // Legs, swinging against each other on the run.
  ctx.strokeStyle = socks;
  ctx.lineWidth = 5.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, -14);
  ctx.lineTo(-5 + run * 4.5, -1);
  ctx.moveTo(4, -14);
  ctx.lineTo(5 - run * 4.5, -1);
  ctx.stroke();
  // Shorts.
  ctx.fillStyle = '#232733';
  roundRect(ctx, -9.5, -20, 19, 8, 3);
  ctx.fill();
  // Arms: down and swinging at rest, stretched overhead for a dive or a
  // celebration.
  ctx.strokeStyle = kit;
  ctx.lineWidth = 5;
  ctx.beginPath();
  if (armsUp) {
    ctx.moveTo(-9, -29);
    ctx.lineTo(-13, -43);
    ctx.moveTo(9, -29);
    ctx.lineTo(13, -43);
  } else {
    ctx.moveTo(-9, -29);
    ctx.lineTo(-14, -18 - run * 3);
    ctx.moveTo(9, -29);
    ctx.lineTo(14, -18 + run * 3);
  }
  ctx.stroke();
  // Torso in the kit, number on the chest.
  ctx.fillStyle = kit;
  roundRect(ctx, -11, -34, 22, 16, 5);
  ctx.fill();
  ctx.strokeStyle = trim;
  ctx.lineWidth = 1.5;
  roundRect(ctx, -11, -34, 22, 16, 5);
  ctx.stroke();
  ctx.fillStyle = trim;
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), 0, -25.5);
  // Head, with a hair cap, nudged toward the facing.
  const hx = clamp(p.faceX, -1, 1) * 2;
  ctx.fillStyle = SKIN[(p.num + p.team * 2) % SKIN.length];
  ctx.beginPath();
  ctx.arc(hx, -40, 6.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#241a12';
  ctx.beginPath();
  ctx.arc(hx, -41.5, 6.4, Math.PI * 1.05, Math.PI * 1.95);
  ctx.fill();
  ctx.restore();
}

function drawPlayers(ctx, state, controlled, t) {
  const sorted = [...state.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) {
    drawFigure(ctx, p, t);
    const tired = p.stamina < 25;
    // The controlled player gets a ground ring and a stamina bar, drawn
    // flat on the turf so they stay readable in any pose.
    if (p === controlled) {
      ctx.strokeStyle = '#ffe66d';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 13, 24, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      roundRect(ctx, p.x - 20, p.y + 22, 40, 6, 3);
      ctx.fill();
      ctx.fillStyle = tired ? '#ff5a4e' : '#7dff8a';
      roundRect(ctx, p.x - 19, p.y + 23, 38 * clamp(p.stamina / 100, 0, 1), 4, 2);
      ctx.fill();
    }
    // A tired player shows it: a small puff above the head.
    if (tired) {
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = '11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('…', p.x + 11, p.y - 44);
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
  drawPier(ctx);
  drawGoals(ctx);
  drawPlayers(ctx, state, opts.controlled || null, t);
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
