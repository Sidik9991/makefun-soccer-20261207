[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/Sidik9991/makefun-soccer-20261207/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/Sidik9991/makefun-soccer-20261207/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

# Harbour Lights FC — dusk derby at the pier-side pitch

A 5-a-side soccer game played at dusk on a small harbour-side ground, under
floodlights, with a crowd in the stands. Harbour Lights (teal) host Ember
Rovers (coral) for a two-minute derby: pass to shape the move, press to win
it back, and strike rising shots past a diving keeper.

## How to play

- **WASD / arrows** — move (the ring marks the player you control; the game
  auto-switches to the teammate nearest the ball)
- **Space or click on the pitch** — ground pass; the receiver runs onto it
- **Shift** — sprint (drains stamina; tired players run slower and pass weaker)
- **Hold K / Enter, release to shoot** — charge the shot; the bar shows power
- **P** — pause, **M** — mute, **R** — restart after full time

Goals bring a GOAL! banner, confetti, a jumping crowd and a cheer; a shot
over the bar draws a groan and a goal kick. The clock counts down from 02:00
and the whistle blows at full time with the final score and a restart prompt.
The four screenshots tell the match in order: the late attack at the
Ember box (the cover), a rising shot and the keeper's dive, the goal
celebration, and full time.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network: plain static files under `game/`, Canvas 2D and
synthesised WebAudio (kick thump, whistle, crowd cheer/groan — no audio
files). The match lasts two minutes: the clock runs from 02:00 to 00:00 and
the whistle blows at full time. Screenshots are deterministic stages of the
game's own code: `?shot=attack|save|goal|end&seed=1`.

## Layout

- `game/src/config.js` — tuning and layout constants
- `game/src/random.js` — seeded random source
- `game/src/world.js` — match state, physics and rules
- `game/src/input.js` — keyboard and mouse
- `game/src/ai.js` — teammate runs, opponent pressing, keeper dives
- `game/src/render.js` — pitch, kits, ball trail, crowd, scoreboard
- `game/src/audio.js` — synthesised sound
- `game/src/shots.js` — deterministic screenshot stages
- `game/src/main.js` — the loop

Built for the [make.fun](https://make.fun/bounty/best-soccer-game-20261207-1600)
best soccer game bounty as `@crisp-gecko-23`. Original names, art and sounds
throughout — nothing copied from a commercial game.
