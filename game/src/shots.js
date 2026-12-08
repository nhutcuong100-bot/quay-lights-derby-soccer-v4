// Quay Lights Derby — shooting: charge a shot, aim it, release it.
// One job: the power bar, the dashed aim line and the shot itself.
import { SHOT_SPEED } from './config.js';
import { kickBall } from './physics.js';
import { goalCenter } from './teams.js';
import { recordShot } from './match.js';

export function startCharge(match) {
  match.shotCharging = true;
  match.shotCharge = 0;
}

export function updateCharge(match, dt) {
  if (!match.shotCharging) return;
  match.shotCharge = Math.min(1, match.shotCharge + dt * 1.4);
}

export function releaseShot(match) {
  if (!match.shotCharging) return;
  match.shotCharging = false;
  const carrier = match.ball.owner;
  if (!carrier) {
    match.shotCharge = 0;
    return;
  }
  const targetGoal = goalCenter(carrier.team === 'LAN' ? 'TID' : 'LAN');
  const power = 0.45 + match.shotCharge * 0.55;
  // Aim slightly inside the far post; fuller charge lifts the ball higher/faster.
  const aimY = targetGoal.y + (carrier.y < targetGoal.y ? -38 : 38) * (0.4 + power * 0.6);
  const aimX = targetGoal.x + (carrier.team === 'LAN' ? 6 : -6);
  kickBall(match.ball, aimX, aimY, SHOT_SPEED * power);
  recordShot(match, carrier.team);
  match.shotCharge = 0;
}

export function drawShotAim(ctx, match) {
  if (!match.shotCharging || !match.ball.owner) return;
  const carrier = match.ball.owner;
  const targetGoal = goalCenter(carrier.team === 'LAN' ? 'TID' : 'LAN');
  const aimY = targetGoal.y + (carrier.y < targetGoal.y ? -38 : 38);
  ctx.save();
  ctx.setLineDash([9, 7]);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(carrier.x, carrier.y);
  ctx.lineTo(targetGoal.x, aimY);
  ctx.stroke();
  ctx.setLineDash([]);
  // Power bar above the shooter.
  const bw = 74;
  const bx = carrier.x - bw / 2;
  const by = carrier.y - 46;
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(bx - 2, by - 2, bw + 4, 12);
  ctx.fillStyle = '#2fbf5a';
  ctx.fillRect(bx, by, bw * 0.33, 8);
  ctx.fillStyle = '#ffd94d';
  ctx.fillRect(bx + bw * 0.33, by, bw * 0.34 * Math.max(0, match.shotCharge - 0.33) * 3, 8);
  ctx.fillStyle = '#e5484d';
  ctx.fillRect(bx + bw * 0.67, by, bw * 0.33 * Math.max(0, match.shotCharge - 0.67) * 3, 8);
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('LUC SUT', carrier.x, by - 6);
  ctx.restore();
}
