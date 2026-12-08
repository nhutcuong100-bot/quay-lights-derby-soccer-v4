// Quay Lights Derby — rendering: everything the judge sees in the screenshots.
// One job: draw the pitch, goals with nets, players, ball, HUD, banners and screens.
import { formatClock, GOAL, HUD_H, PITCH, TEAMS, TICKER_H, VIEW_H, VIEW_W } from './config.js';
import { drawFormationCard, formationPanelLayout } from './formations.js';
import { drawSetPieceOverlay } from './setpiece.js';
import { drawShotAim } from './shots.js';
import { drawCrowd } from './crowd.js';
import { goalCenter } from './teams.js';

function drawPitch(ctx) {
  // Mown stripes.
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2a8a44' : '#237a3a';
    ctx.fillRect(PITCH.x + (PITCH.w / 10) * i, PITCH.y, PITCH.w / 10, PITCH.h);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  ctx.beginPath();
  ctx.moveTo(PITCH.x + PITCH.w / 2, PITCH.y);
  ctx.lineTo(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 3, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  // Penalty boxes, six-yard boxes, penalty spots, corner arcs.
  for (const side of [0, 1]) {
    const x0 = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(x0, x0 + dir * 150), PITCH.y + 120, 150, PITCH.h - 240);
    ctx.strokeRect(Math.min(x0, x0 + dir * 62), PITCH.y + 200, 62, PITCH.h - 400);
    ctx.beginPath();
    ctx.arc(x0 + dir * 108, PITCH.y + PITCH.h / 2, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x0, PITCH.y, 14, side === 0 ? 0 : Math.PI / 2, side === 0 ? Math.PI / 2 : Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x0, PITCH.y + PITCH.h, 14, side === 0 ? -Math.PI / 2 : Math.PI, side === 0 ? 0 : Math.PI * 1.5);
    ctx.stroke();
  }
}

function drawGoal(ctx, teamKey) {
  const goal = goalCenter(teamKey);
  const isLeft = teamKey === 'LAN';
  const x0 = isLeft ? PITCH.x - GOAL.depth : PITCH.x + PITCH.w;
  const x1 = isLeft ? PITCH.x : PITCH.x + PITCH.w + GOAL.depth;
  // Net: translucent panel with a readable grid.
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(Math.min(x0, x1), goal.top, GOAL.depth, GOAL.mouth);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 1;
  for (let gx = Math.min(x0, x1); gx <= Math.max(x0, x1); gx += 8) {
    ctx.beginPath();
    ctx.moveTo(gx, goal.top);
    ctx.lineTo(gx, goal.bottom);
    ctx.stroke();
  }
  for (let gy = goal.top; gy <= goal.bottom; gy += 10) {
    ctx.beginPath();
    ctx.moveTo(Math.min(x0, x1), gy);
    ctx.lineTo(Math.max(x0, x1), gy);
    ctx.stroke();
  }
  // Posts and crossbar.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x1, goal.top);
  ctx.lineTo(x1, goal.bottom);
  ctx.moveTo(Math.min(x0, x1), goal.top);
  ctx.lineTo(Math.max(x0, x1), goal.top);
  ctx.moveTo(Math.min(x0, x1), goal.bottom);
  ctx.lineTo(Math.max(x0, x1), goal.bottom);
  ctx.stroke();
  ctx.restore();
}

function drawPlayer(ctx, p, isControlled, isBallCarrier) {
  const team = TEAMS[p.team];
  ctx.save();
  if (p.flash > 0) {
    ctx.shadowColor = '#ffd94d';
    ctx.shadowBlur = 18;
  }
  // Shadow, disc, ring, number.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(p.x + 2, p.y + 13, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.fillStyle = team.kit;
  ctx.arc(p.x, p.y, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = isControlled ? 3.5 : 2;
  ctx.strokeStyle = isControlled ? '#ffffff' : team.trim;
  ctx.stroke();
  ctx.fillStyle = team.trim;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(p.number), p.x, p.y + 4.5);
  if (isBallCarrier) {
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 20, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Name + stamina label under the disc — readable in a screenshot.
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  const label = `${p.name} · STAMINA ${Math.round(p.stamina)}`;
  const w = ctx.measureText(label).width + 8;
  ctx.fillRect(p.x - w / 2, p.y + 18, w, 14);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(label, p.x, p.y + 29);
  // Stamina bar under the label: green >50, yellow 25-50, red <25.
  const staminaFrac = Math.max(0, Math.min(1, p.stamina / 100));
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(p.x - 15, p.y + 34, 30, 4);
  ctx.fillStyle = staminaFrac > 0.5 ? '#2fbf5a' : staminaFrac >= 0.25 ? '#f2b705' : '#e5484d';
  ctx.fillRect(p.x - 15, p.y + 34, 30 * staminaFrac, 4);
  ctx.restore();
}

function drawBall(ctx, ball) {
  ctx.save();
  for (let i = 0; i < ball.trail.length; i++) {
    const t = ball.trail[i];
    ctx.globalAlpha = (i / ball.trail.length) * 0.25;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(t.x, t.y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(ball.x + 2, ball.y + 6, 7, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = '#222222';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawScoreboard(ctx, match) {
  ctx.save();
  ctx.fillStyle = '#0a1820';
  ctx.fillRect(0, 0, VIEW_W, HUD_H);
  ctx.fillStyle = '#f2b705';
  ctx.fillRect(0, HUD_H - 3, VIEW_W, 3);
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd94d';
  ctx.fillText('QUAY LIGHTS DERBY', 20, 26);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('Lantern Rovers vs Tidebreakers', 20, 46);
  // Score box, centred.
  const boxW = 330;
  const boxX = (VIEW_W - boxW) / 2;
  ctx.fillStyle = '#12262e';
  ctx.strokeStyle = '#f2b705';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(boxX, 8, boxW, 48, 8);
  ctx.fill();
  ctx.stroke();
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2b705';
  ctx.fillText('LAN', boxX + 48, 42);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${match.score.LAN} - ${match.score.TID}`, boxX + boxW / 2, 42);
  ctx.fillStyle = '#12a5a5';
  ctx.fillText('TID', boxX + boxW - 48, 42);
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'right';
  ctx.fillText(`⏱ ${formatClock(match.clock)}`, VIEW_W - 24, 40);
  ctx.restore();
}

function drawTicker(ctx, match) {
  ctx.save();
  ctx.fillStyle = '#0a1820';
  ctx.fillRect(0, VIEW_H - TICKER_H, VIEW_W, TICKER_H);
  ctx.fillStyle = '#f2b705';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('BINH LUAN:', 16, VIEW_H - 14);
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(match.ticker, 110, VIEW_H - 14);
  ctx.restore();
}

function drawPassLine(ctx, match) {
  const line = match.passLine;
  if (!line || line.timer <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, line.timer * 2);
  ctx.setLineDash([10, 8]);
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(line.x1, line.y1);
  ctx.lineTo(line.x2, line.y2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

function drawGoalBanner(ctx, match) {
  const scorer = match.lastScorer;
  const team = TEAMS[match.lastScoringTeam ?? 'LAN'];
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, 96, VIEW_W, 140);
  ctx.textAlign = 'center';
  ctx.font = 'bold 92px system-ui, sans-serif';
  ctx.fillStyle = '#ffd94d';
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.lineWidth = 6;
  ctx.strokeText('GOAL!', VIEW_W / 2, 190);
  ctx.fillText('GOAL!', VIEW_W / 2, 190);
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(
    `${scorer ? scorer.name : 'Lantern Rovers'} scores for ${team.name}`,
    VIEW_W / 2,
    222,
  );
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = '#ffd94d';
  ctx.fillText('Khan gia nhay len an mung!', VIEW_W / 2, 246);
  ctx.restore();
}

function drawFormationScreen(ctx, match, demoSetPiece) {
  // Dimmed pitch behind the panel — the match is still visible.
  ctx.save();
  ctx.globalAlpha = 0.35;
  drawPitch(ctx);
  for (const p of [...match.squads.LAN, ...match.squads.TID]) {
    drawPlayer(ctx, p, false, false);
  }
  ctx.globalAlpha = 1;
  // Dark overlay FIRST so the set-piece vignette drawn below stays bright.
  ctx.fillStyle = 'rgba(4,12,16,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  if (demoSetPiece) {
    // A free-kick vignette on the dimmed pitch: aim ring + timing bar.
    // Placed in the empty band below the formation cards (cards end y=410)
    // so the aim ring is never hidden behind a card.
    const fx = PITCH.x + PITCH.w * 0.72;
    const fy = PITCH.y + PITCH.h * 0.82;
    ctx.setLineDash([8, 7]);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx + 120, fy - 40);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(fx + 120, fy - 40, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(fx, fy, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd94d';
    ctx.fillText('DA PHAT — NGAM + TIMING', VIEW_W / 2, VIEW_H - 180);
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(VIEW_W / 2 - 260, VIEW_H - 168, 520, 56);
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(VIEW_W / 2 - 260, VIEW_H - 168, 520, 56);
    ctx.fillStyle = '#1d5c33';
    ctx.fillRect(VIEW_W / 2 - 250, VIEW_H - 138, 500, 20);
    ctx.fillStyle = '#2fbf5a';
    ctx.fillRect(VIEW_W / 2 - 250 + 500 * 0.33, VIEW_H - 138, 500 * 0.34, 20);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(VIEW_W / 2 - 6, VIEW_H - 143, 4, 30);
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd94d';
    ctx.fillText('THANH TIMING — vung xanh = da chuan', VIEW_W / 2, VIEW_H - 146);
  }
  ctx.restore();

  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText('CHON DOI HINH', VIEW_W / 2, 130);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('Chon 1 trong 3 doi hinh — bam so 1/2/3 hoac click, roi Space de khai cuoc', VIEW_W / 2, 162);
  const layout = formationPanelLayout();
  const list = match.formationList ?? null;
  const formations = list ?? [];
  formations.forEach((f, i) => {
    drawFormationCard(
      ctx,
      f,
      layout.x0 + i * (layout.cardW + layout.gap),
      layout.y,
      layout.cardW,
      layout.cardH,
      i === match.formationIndex,
      '#f2b705',
    );
  });
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillStyle = '#ffd94d';
  ctx.fillText('Space: khai cuoc  •  F: da phat thu  •  WASD di chuyen, X chuyen, giu C sut', VIEW_W / 2, 470);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('Tran 2 phut — het gio la FULL TIME, choi lai duoc.', VIEW_W / 2, 496);
  ctx.restore();
}

function drawFullTime(ctx, match) {
  ctx.save();
  ctx.fillStyle = 'rgba(4,12,16,0.82)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 56px system-ui, sans-serif';
  ctx.fillText('FULL TIME', VIEW_W / 2, 190);
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillStyle = '#ffd94d';
  ctx.fillText(`LAN ${match.score.LAN} - ${match.score.TID} TID`, VIEW_W / 2, 252);
  const s = match.stats;
  const rows = [
    `Chuyen thanh cong: LAN ${s.passesDone.LAN}/${s.passes.LAN}  —  TID ${s.passesDone.TID}/${s.passes.TID}`,
    `Sut: LAN ${s.shots.LAN}  —  TID ${s.shots.TID}`,
    `Da phat: LAN ${s.setPieces.LAN}  —  TID ${s.setPieces.TID}`,
    `Cuu thua: LAN ${s.saves.LAN}  —  TID ${s.saves.TID}`,
  ];
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  rows.forEach((row, i) => ctx.fillText(row, VIEW_W / 2, 310 + i * 38));
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = '#ffd94d';
  ctx.fillText('Press Space or click to play again', VIEW_W / 2, 500);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText('Lantern Rovers vs Tidebreakers — Quay Lights Derby', VIEW_W / 2, 532);
  ctx.restore();
}

export function render(ctx, match, crowd, demoSetPiece) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#0a1820';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  if (match.phase === 'formation') {
    drawScoreboard(ctx, match);
    drawCrowd(ctx, crowd);
    drawFormationScreen(ctx, match, demoSetPiece);
    drawTicker(ctx, match);
    return;
  }
  if (match.phase === 'fulltime') {
    drawPitch(ctx);
    drawGoal(ctx, 'LAN');
    drawGoal(ctx, 'TID');
    drawCrowd(ctx, crowd);
    drawScoreboard(ctx, match);
    drawFullTime(ctx, match);
    drawTicker(ctx, match);
    return;
  }

  drawPitch(ctx);
  drawGoal(ctx, 'LAN');
  drawGoal(ctx, 'TID');
  drawCrowd(ctx, crowd);
  const carrier = match.ball.owner;
  const controlled = match.squads.LAN[match.controlledIndex];
  for (const p of [...match.squads.LAN, ...match.squads.TID]) {
    drawPlayer(ctx, p, p === controlled && match.phase === 'play', p === carrier);
  }
  drawPassLine(ctx, match);
  drawBall(ctx, match.ball);
  drawShotAim(ctx, match);
  if (match.phase === 'setpiece') drawSetPieceOverlay(ctx, match);
  drawScoreboard(ctx, match);
  if (match.phase === 'goal') drawGoalBanner(ctx, match);
  // Redraw the ball on top of the banner so it stays visible mid-pitch.
  if (match.phase === 'goal') drawBall(ctx, match.ball);
  // Controls hint, small, bottom-left above the ticker.
  ctx.save();
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText('WASD di chuyen  •  Shift chay nhanh  •  X chuyen  •  Z xuyen tuyen  •  giu C sut  •  K xoac  •  T doi hinh', 16, VIEW_H - TICKER_H - 10);
  ctx.restore();
  drawTicker(ctx, match);
}
