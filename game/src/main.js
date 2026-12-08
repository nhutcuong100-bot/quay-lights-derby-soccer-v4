// Quay Lights Derby — main loop: play, AI, passing, tackling, screenshots.
// One job: wire every module together, run the match, and stage the four shots.
import { FORMATIONS, PITCH, PLAYER_R, SHOT_SPEED, TEAMS } from './config.js';
import {
  endGoalCelebration,
  endMatch,
  makeMatch,
  nearestToBall,
  pickFormation,
  recordPass,
  restartMatch,
  scoreGoal,
  setTicker,
  startMatch,
  switchControlToBall,
} from './match.js';
import { formationList } from './formations.js';
import { checkGoal, kickBall, stepBall } from './physics.js';
import { allPlayers, goalCenter, repositionForFormation } from './teams.js';
import { makeCrowd, triggerRoar, updateCrowd } from './crowd.js';
import { render } from './render.js';
import { attachInput, endFrameInput, isDown, makeInput, moveVector, wasPressed } from './input.js';
import { makeSound, playSound, unlockSound } from './sound.js';
import { releaseShot, startCharge, updateCharge } from './shots.js';
import { startSetPiece, takeSetPiece, updateSetPiece } from './setpiece.js';
import { DRIBBLE_SPEED, SPRINT_SPEED, WALK_SPEED } from './config.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot') ?? '';
const seed = Number(params.get('seed') ?? '7');

const match = makeMatch();
match.formationList = formationList();
const crowd = makeCrowd();
const input = makeInput();
const sound = makeSound();
attachInput(input, canvas);

let lastTime = performance.now();
let demoSetPiece = false;

function clampToPitch(p, margin) {
  p.x = Math.max(PITCH.x + margin, Math.min(PITCH.x + PITCH.w - margin, p.x));
  p.y = Math.max(PITCH.y + margin, Math.min(PITCH.y + PITCH.h - margin, p.y));
}

function moveToward(p, tx, ty, speed, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 2) return;
  const step = Math.min(d, speed * dt);
  p.x += (dx / d) * step;
  p.y += (dy / d) * step;
}

function stealCheck(match, tackler) {
  const carrier = match.ball.owner;
  if (!carrier || carrier.team === tackler.team) return;
  const d = Math.hypot(tackler.x - carrier.x, tackler.y - carrier.y);
  if (d < PLAYER_R * 2 + 4) {
    carrier.hasBall = false;
    tackler.hasBall = true;
    match.ball.owner = tackler;
    match.ball.free = false;
    switchControlToBall(match);
    if (tackler.team === 'LAN') setTicker(match, 'Xoac bong thanh cong! Lantern Rovers lay lai bong.');
    // Small foul chance: a mistimed tackle gives a free kick away.
    if (Math.random() < 0.12) {
      const fouled = carrier;
      match.ball.x = fouled.x;
      match.ball.y = fouled.y;
      match.ball.owner = null;
      match.ball.free = true;
      match.ball.vx = 0;
      match.ball.vy = 0;
      startSetPiece(match, carrier.team, fouled.x, fouled.y);
      setTicker(match, 'Pham loi! Da phat cho ' + TEAMS[carrier.team].name + '.');
    }
  }
}

function passBall(match, kind) {
  const carrier = match.ball.owner;
  if (!carrier) return;
  const mates = match.squads[carrier.team].filter((p) => p !== carrier);
  if (mates.length === 0) return;
  let target = mates[0];
  if (kind === 'quick') {
    target = mates.reduce((a, b) =>
      Math.hypot(a.x - carrier.x, a.y - carrier.y) < Math.hypot(b.x - carrier.x, b.y - carrier.y) ? a : b,
    );
    kickBall(match.ball, target.x, target.y, 620);
  } else if (kind === 'through') {
    // Lead the furthest-forward mate: the ball lands ahead of their run.
    const dir = TEAMS[carrier.team].attackDir;
    target = mates.reduce((a, b) => (dir * b.x > dir * a.x ? b : a));
    const lx = target.x + dir * 90;
    const ly = target.y + (Math.random() - 0.5) * 40;
    match.passLine = { x1: carrier.x, y1: carrier.y, x2: lx, y2: ly, timer: 0.7 };
    kickBall(match.ball, lx, ly, 680);
  } else if (kind === 'click') {
    const mx = input.mouse.x;
    const my = input.mouse.y;
    target = mates.reduce((a, b) =>
      Math.hypot(a.x - mx, a.y - my) < Math.hypot(b.x - mx, b.y - my) ? a : b,
    );
    kickBall(match.ball, target.x, target.y, 620);
  } else {
    // Plain pass: best mate roughly in the movement direction.
    const mv = moveVector(input);
    target = mates.reduce((best, p) => {
      const score =
        Math.hypot(p.x - carrier.x, p.y - carrier.y) -
        (mv.x * (p.x - carrier.x) + mv.y * (p.y - carrier.y)) * 0.6;
      const bestScore =
        Math.hypot(best.x - carrier.x, best.y - carrier.y) -
        (mv.x * (best.x - carrier.x) + mv.y * (best.y - carrier.y)) * 0.6;
      return score < bestScore ? p : best;
    });
    kickBall(match.ball, target.x, target.y, 620);
  }
  carrier.hasBall = false;
  recordPass(match, carrier.team, false);
  match.passTarget = target;
  playSound(sound, 'kick');
}

function receiveCheck(match) {
  if (match.ball.owner || !match.ball.free) return;
  const speed = Math.hypot(match.ball.vx, match.ball.vy);
  if (speed > 500) return; // too hot to trap
  for (const p of allPlayers(match.squads)) {
    const d = Math.hypot(p.x - match.ball.x, p.y - match.ball.y);
    if (d < PLAYER_R + 9) {
      p.hasBall = true;
      match.ball.owner = p;
      match.ball.free = false;
      match.ball.vx = 0;
      match.ball.vy = 0;
      if (match.passTarget === p) {
        recordPass(match, p.team, true);
        match.passTarget = null;
      }
      if (p.team === 'LAN') switchControlToBall(match);
      return;
    }
  }
}

function updateAI(match, dt) {
  const ball = match.ball;
  for (const teamKey of ['LAN', 'TID']) {
    for (const p of match.squads[teamKey]) {
      if (p.tackleCooldown > 0) p.tackleCooldown -= dt;
      if (p.flash > 0) p.flash -= dt;
      if (p.hasBall) continue;
      if (teamKey === 'LAN' && p === match.squads.LAN[match.controlledIndex]) continue;
      const isGK = p.kind === 'GK';
      let tx;
      let ty;
      let speed = WALK_SPEED;
      if (isGK) {
        // Keeper shuffles on the goal line tracking the ball.
        tx = p.homeX;
        ty = PITCH.y + PITCH.h / 2 + (ball.y - (PITCH.y + PITCH.h / 2)) * 0.35;
        speed = WALK_SPEED * 0.9;
      } else if (ball.owner && ball.owner.team !== teamKey) {
        // Press: nearest outfielder closes the carrier, the rest hold shape.
        const nearest = nearestToBall(match, teamKey);
        if (p === nearest && p.kind !== 'GK') {
          tx = ball.x;
          ty = ball.y;
          speed = SPRINT_SPEED * 0.92;
          stealCheck(match, p);
        } else {
          tx = p.homeX + (ball.x - (PITCH.x + PITCH.w / 2)) * 0.22;
          ty = p.homeY + (ball.y - (PITCH.y + PITCH.h / 2)) * 0.22;
        }
      } else if (ball.owner && ball.owner.team === teamKey) {
        // Support the carrier: spread into space ahead.
        tx = p.homeX + (ball.x - (PITCH.x + PITCH.w / 2)) * 0.3;
        ty = p.homeY + (ball.y - (PITCH.y + PITCH.h / 2)) * 0.3;
      } else {
        // Loose ball: nearest chases it.
        const nearest = nearestToBall(match, teamKey);
        if (p === nearest) {
          tx = ball.x;
          ty = ball.y;
          speed = SPRINT_SPEED * 0.95;
        } else {
          tx = p.homeX;
          ty = p.homeY;
        }
      }
      moveToward(p, tx, ty, speed, dt);
      clampToPitch(p, PLAYER_R);
    }
  }
  // AI carrier: dribble at goal and shoot when close.
  const carrier = ball.owner;
  if (carrier && carrier.team === 'TID') {
    const goal = goalCenter('LAN');
    moveToward(carrier, goal.x + 120, goal.y + (carrier.y < goal.y ? -30 : 30), DRIBBLE_SPEED * 0.9, dt);
    if (Math.abs(carrier.x - goal.x) < 260 && Math.random() < dt * 0.9) {
      carrier.hasBall = false;
      kickBall(ball, goal.x, goal.y + (Math.random() - 0.5) * 90, SHOT_SPEED * 0.9);
      match.stats.shots.TID += 1;
    }
  }
}

function updatePlay(match, dt) {
  match.clock -= dt;
  if (match.clock <= 0) {
    match.clock = 0;
    playSound(sound, 'whistle');
    endMatch(match);
    return;
  }
  const controlled = match.squads.LAN[match.controlledIndex];
  const carrier = match.ball.owner;
  // Player movement.
  const mv = moveVector(input);
  const sprinting = isDown(input, 'Shift') && (mv.x !== 0 || mv.y !== 0) && controlled.stamina > 5;
  const speed = sprinting ? SPRINT_SPEED : controlled.hasBall ? DRIBBLE_SPEED : WALK_SPEED;
  if (mv.x !== 0 || mv.y !== 0) {
    controlled.x += mv.x * speed * dt;
    controlled.y += mv.y * speed * dt;
    clampToPitch(controlled, PLAYER_R);
  }
  if (sprinting) controlled.stamina = Math.max(0, controlled.stamina - dt * 14);
  else controlled.stamina = Math.min(100, controlled.stamina + dt * 5);
  for (const p of allPlayers(match.squads)) {
    if (p !== controlled && !p.hasBall) p.stamina = Math.min(100, p.stamina + dt * 2);
  }
  // Ball follows its carrier.
  if (carrier) {
    match.ball.x = carrier.x + (carrier.team === 'LAN' ? 16 : -16);
    match.ball.y = carrier.y + 8;
    match.ball.trail = [];
  }
  // Actions.
  if (wasPressed(input, 'x')) passBall(match, 'pass');
  if (wasPressed(input, 'z')) passBall(match, 'through');
  if (wasPressed(input, ' ')) passBall(match, 'quick');
  if (wasPressed(input, 'c') && carrier === controlled) startCharge(match);
  if (wasPressed(input, 'k') && controlled.tackleCooldown <= 0) {
    controlled.tackleCooldown = 1.2;
    stealCheck(match, controlled);
    // Lunge toward the ball.
    const dx = match.ball.x - controlled.x;
    const dy = match.ball.y - controlled.y;
    const d = Math.hypot(dx, dy) || 1;
    controlled.x += (dx / d) * 26;
    controlled.y += (dy / d) * 26;
    clampToPitch(controlled, PLAYER_R);
  }
  if (input.mouse.clicked && match.phase === 'play') passBall(match, 'click');
  if (wasPressed(input, 'f')) {
    const fx = controlled.x;
    const fy = controlled.y;
    match.ball.owner = null;
    match.ball.free = true;
    match.ball.vx = 0;
    match.ball.vy = 0;
    startSetPiece(match, 'LAN', fx, fy);
    setTicker(match, 'Da phat cho Lantern Rovers — ngam diem roi, canh vung xanh!');
    return;
  }
  if (wasPressed(input, 't')) {
    match.phase = 'formation';
    return;
  }
  updateCharge(match, dt);
  if (!isDown(input, 'c') && match.shotCharging) {
    releaseShot(match);
    playSound(sound, 'kick');
  }
  updateAI(match, dt);
  stepBall(match.ball, dt);
  receiveCheck(match);
  // Keeper save: a fast ball near the keeper inside the box is parried.
  if (match.ball.free && Math.hypot(match.ball.vx, match.ball.vy) > 300) {
    for (const teamKey of ['LAN', 'TID']) {
      const gk = match.squads[teamKey][0];
      const d = Math.hypot(gk.x - match.ball.x, gk.y - match.ball.y);
      if (d < 34) {
        const goal = goalCenter(teamKey);
        kickBall(match.ball, goal.x + (teamKey === 'LAN' ? 200 : -200), match.ball.y + (Math.random() - 0.5) * 120, 420);
        match.stats.saves[teamKey] += 1;
        setTicker(match, `Thu mon ${TEAMS[teamKey].name} cuu thua xuat sac!`);
        break;
      }
    }
  }
  const scorer = checkGoal(match.ball);
  if (scorer) {
    const team = match.squads[scorer];
    const scorerPlayer = team.reduce((a, b) =>
      Math.hypot(a.x - match.ball.x, a.y - match.ball.y) < Math.hypot(b.x - match.ball.x, b.y - match.ball.y) ? a : b,
    );
    playSound(sound, 'cheer');
    playSound(sound, 'whistle');
    triggerRoar(crowd);
    scoreGoal(match, scorer, scorerPlayer);
    return;
  }
  if (match.passLine) {
    match.passLine.timer -= dt;
    if (match.passLine.timer <= 0) match.passLine = null;
  }
  // Ticker cycles.
  match.tickerTimer += dt;
  if (match.tickerTimer > 6) {
    match.tickerTimer = 0;
    const lines = [
      'Sao Vang dan truoc — phan cong ben canh phai!',
      'Khan gia tren khan dai Quay dang hat vang!',
      'Tidebreakers ep san, hang thu Lantern cang nhu day dan.',
      'Den long treo khap ben cang, dem hoi toi roi!',
      'Mot duong chuyen xuyen tuyen co the mo toang khung thanh.',
    ];
    match.ticker = lines[Math.floor(Math.random() * lines.length)];
  }
}

function update(dt) {
  updateCrowd(crowd, dt, match.crowdMood);
  if (match.crowdTimer > 0) {
    match.crowdTimer -= dt;
    if (match.crowdTimer <= 0) match.crowdMood = 'calm';
  }
  if (match.phase === 'formation') {
    if (wasPressed(input, '1', '2', '3')) {
      const n = wasPressed(input, '1') ? 0 : wasPressed(input, '2') ? 1 : 2;
      pickFormation(match, n);
    }
    if (input.mouse.clicked) {
      const layout = { x0: (1280 - (300 * 3 + 26 * 2)) / 2, y: 200, cardW: 300, cardH: 210, gap: 26 };
      for (let i = 0; i < 3; i++) {
        const cx = layout.x0 + i * (layout.cardW + layout.gap);
        if (
          input.mouse.clickedX >= cx && input.mouse.clickedX <= cx + layout.cardW &&
          input.mouse.clickedY >= layout.y && input.mouse.clickedY <= layout.y + layout.cardH
        ) {
          pickFormation(match, i);
        }
      }
    }
    if (wasPressed(input, ' ') || wasPressed(input, 'Enter')) {
      unlockSound(sound);
      playSound(sound, 'whistle');
      startMatch(match);
    }
    if (wasPressed(input, 'f')) {
      match.phase = 'play';
      startMatch(match);
    }
  } else if (match.phase === 'play') {
    updatePlay(match, dt);
  } else if (match.phase === 'goal') {
    match.goalTimer -= dt;
    stepBall(match.ball, dt);
    if (match.goalTimer <= 0) endGoalCelebration(match);
  } else if (match.phase === 'setpiece') {
    updateSetPiece(match, dt, input.mouse);
    if (wasPressed(input, ' ') || input.mouse.clicked) {
      takeSetPiece(match);
      playSound(sound, 'kick');
    }
  } else if (match.phase === 'fulltime') {
    if (wasPressed(input, ' ') || wasPressed(input, 'Enter') || input.mouse.clicked) {
      restartMatch(match);
    }
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (match.staged) {
    // A staged screenshot pose: the crowd still moves, the match does not.
    updateCrowd(crowd, dt, match.crowdMood);
  } else {
    update(dt);
  }
  render(ctx, match, crowd, demoSetPiece);
  endFrameInput(input);
  requestAnimationFrame(frame);
}

// ---- Screenshot staging: the same renderers, posed by query (?shot=...&seed=7).
// Every staged scene is a real state of the game, not a mock drawing.
function stageShot() {
  if (!shot) return;
  match.staged = true; // freeze the pose; live play (no ?shot=) is unaffected
  if (shot === 'cover') {
    // GOAL! celebration: LAN 2-1, clock 1:12, ball in the net, crowd roaring.
    startMatch(match);
    match.score = { LAN: 2, TID: 1 };
    match.clock = 72;
    match.ball.x = PITCH.x + PITCH.w + 14;
    match.ball.y = PITCH.y + PITCH.h / 2 + 8;
    match.ball.free = true;
    match.ball.owner = null;
    match.ball.vx = 0;
    match.ball.vy = 0;
    const scorer = match.squads.LAN[4];
    scorer.x = PITCH.x + PITCH.w - 120;
    scorer.y = PITCH.y + PITCH.h / 2 - 40;
    scorer.hasBall = false;
    const mate = match.squads.LAN[3];
    mate.x = PITCH.x + PITCH.w - 370;
    mate.y = PITCH.y + PITCH.h / 2 + 145;
    triggerRoar(crowd);
    scoreGoal(match, 'LAN', scorer);
    match.score = { LAN: 2, TID: 1 };
    match.goalTimer = 99; // hold the celebration still for the shot
    match.crowdTimer = 99;
    match.ticker = 'Pip Marlowe ghi ban cho Lantern Rovers! Khan gia nhay len an mung!';
  } else if (shot === 'pass') {
    // Through-ball: dashed line to a runner, stamina numbers visible, press closing in.
    startMatch(match);
    match.clock = 96;
    match.score = { LAN: 1, TID: 1 };
    const carrier = match.squads.LAN[4];
    carrier.x = PITCH.x + PITCH.w * 0.42;
    carrier.y = PITCH.y + PITCH.h * 0.55;
    carrier.hasBall = true;
    match.ball.owner = carrier;
    match.ball.free = false;
    match.ball.x = carrier.x + 16;
    match.ball.y = carrier.y + 8;
    const runner = match.squads.LAN[3];
    runner.x = PITCH.x + PITCH.w * 0.74;
    runner.y = PITCH.y + PITCH.h * 0.2;
    const presser = match.squads.TID[2];
    presser.x = carrier.x + 55;
    presser.y = carrier.y - 30;
    const presser2 = match.squads.TID[3];
    presser2.x = carrier.x - 110;
    presser2.y = carrier.y + 120;
    match.passLine = { x1: carrier.x, y1: carrier.y, x2: runner.x, y2: runner.y, timer: 99 };
    match.ticker = 'Sao Vang dan truoc — phan cong ben canh phai!';
  } else if (shot === 'setpiece') {
    // Formation panel over a dimmed pitch that also shows the free-kick aim + timing bar.
    match.phase = 'formation';
    match.score = { LAN: 1, TID: 0 };
    match.clock = 100;
    match.formationIndex = 0;
    match.formationId = FORMATIONS[0].id;
    repositionForFormation(match.squads, match.formationId);
    demoSetPiece = true;
    match.ticker = 'Chon doi hinh tan cong 2-1-1 — roi ngam diem roi da phat!';
  } else if (shot === 'end') {
    // Full time 2-1 with the four stat lines.
    startMatch(match);
    match.score = { LAN: 2, TID: 1 };
    match.clock = 0;
    match.stats = {
      passes: { LAN: 48, TID: 41 },
      passesDone: { LAN: 30, TID: 26 },
      shots: { LAN: 6, TID: 5 },
      setPieces: { LAN: 5, TID: 3 },
      saves: { LAN: 4, TID: 2 },
    };
    match.phase = 'fulltime';
    match.ticker = 'Het gio! Lantern Rovers thang tran derby 2-1!';
  }
}

stageShot();
requestAnimationFrame(frame);
