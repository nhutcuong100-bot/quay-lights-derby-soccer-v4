// Quay Lights Derby — set pieces: free kicks and corners with aim + timing.
// One job: the aim circle, the landing-spot marker and the green-zone timing bar.
import { PITCH } from './config.js';
import { kickBall } from './physics.js';
import { recordSetPiece } from './match.js';

export function startSetPiece(match, teamKey, x, y) {
  match.phase = 'setpiece';
  match.setPiece = {
    team: teamKey,
    x,
    y,
    aimX: x + (teamKey === 'LAN' ? 260 : -260),
    aimY: PITCH.y + PITCH.h / 2,
    timing: 0,
    timingDir: 1,
    timingSpeed: 1.6,
    taken: false,
  };
  recordSetPiece(match, teamKey);
}

export function updateSetPiece(match, dt, mouse) {
  const sp = match.setPiece;
  if (!sp) return;
  // Timing needle sweeps; the green zone is the middle third.
  sp.timing += sp.timingDir * sp.timingSpeed * dt;
  if (sp.timing > 1) {
    sp.timing = 1;
    sp.timingDir = -1;
  }
  if (sp.timing < 0) {
    sp.timing = 0;
    sp.timingDir = 1;
  }
  if (mouse && mouse.x !== undefined) {
    sp.aimX = Math.max(PITCH.x + 10, Math.min(PITCH.x + PITCH.w - 10, mouse.x));
    sp.aimY = Math.max(PITCH.y + 10, Math.min(PITCH.y + PITCH.h - 10, mouse.y));
  }
}

export function setPieceAccuracy(sp) {
  // 1.0 dead centre of the green zone, falling off to 0 at the bar ends.
  return Math.max(0, 1 - Math.abs(sp.timing - 0.5) / 0.5);
}

export function takeSetPiece(match) {
  const sp = match.setPiece;
  if (!sp || sp.taken) return;
  sp.taken = true;
  const acc = setPieceAccuracy(sp);
  const spread = (1 - acc) * 130;
  const missX = (Math.random() - 0.5) * spread;
  const missY = (Math.random() - 0.5) * spread;
  match.ball.x = sp.x;
  match.ball.y = sp.y;
  kickBall(match.ball, sp.aimX + missX, sp.aimY + missY, 700);
  match.setPiece = null;
  match.phase = 'play';
  if (acc > 0.75) {
    match.ticker = 'Da phat chuan xac! Bong di dung diem ngam!';
  } else {
    match.ticker = 'Da phat lech diem roi — bong chech khoi diem ngam.';
  }
}

export function drawSetPieceOverlay(ctx, match) {
  const sp = match.setPiece;
  if (!sp) return;
  // Dashed aim line from the ball to the landing spot.
  ctx.save();
  ctx.setLineDash([8, 7]);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(sp.x, sp.y);
  ctx.lineTo(sp.aimX, sp.aimY);
  ctx.stroke();
  ctx.setLineDash([]);
  // Landing-spot ring.
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(sp.aimX, sp.aimY, 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(sp.aimX, sp.aimY, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#ffd94d';
  ctx.fill();
  // Timing bar with the green zone.
  const bx = 1280 / 2 - 260;
  const by = 800 - 118;
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fillRect(bx - 10, by - 64, 540, 108);
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.fillText('SET PIECE — DA PHAT', 1280 / 2, by - 40);
  ctx.fillStyle = '#12351f';
  ctx.fillRect(bx, by, 520, 26);
  ctx.fillStyle = '#2fbf5a';
  ctx.fillRect(bx + 520 * 0.33, by, 520 * 0.34, 26);
  const needleX = bx + sp.timing * 520;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(needleX - 3, by - 5, 6, 36);
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('THANH TIMING — bam dung vung xanh de da chuan', 1280 / 2, by - 14);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText('Chuot ngam diem roi  •  Click hoac Space de da', 1280 / 2, by + 44);
  ctx.restore();
}
