// Quay Lights Derby — ball physics: roll, friction, bounces, goal detection.
// One job: move the ball and say when it crosses a goal line inside the posts.
import { BALL_R, GOAL, PITCH } from './config.js';
import { goalCenter } from './teams.js';

export function makeBall() {
  return {
    x: PITCH.x + PITCH.w / 2,
    y: PITCH.y + PITCH.h / 2,
    vx: 0,
    vy: 0,
    free: true, // not glued to a carrier's feet
    owner: null, // player currently dribbling, or null
    trail: [],
  };
}

export function kickBall(ball, tx, ty, speed) {
  const dx = tx - ball.x;
  const dy = ty - ball.y;
  const d = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / d) * speed;
  ball.vy = (dy / d) * speed;
  ball.free = true;
  ball.owner = null;
}

export function stepBall(ball, dt) {
  if (!ball.free) return;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const drag = Math.pow(0.35, dt); // rolling friction
  ball.vx *= drag;
  ball.vy *= drag;
  if (Math.hypot(ball.vx, ball.vy) < 12) {
    ball.vx = 0;
    ball.vy = 0;
  }
  ball.trail.push({ x: ball.x, y: ball.y });
  if (ball.trail.length > 14) ball.trail.shift();

  // Touchlines and end lines bounce, except inside the goal mouths.
  const leftGoal = goalCenter('LAN');
  const rightGoal = goalCenter('TID');
  const inMouthY = (y) => y > leftGoal.top + 4 && y < leftGoal.bottom - 4;
  if (ball.y < PITCH.y + BALL_R) {
    ball.y = PITCH.y + BALL_R;
    ball.vy = Math.abs(ball.vy) * 0.55;
  }
  if (ball.y > PITCH.y + PITCH.h - BALL_R) {
    ball.y = PITCH.y + PITCH.h - BALL_R;
    ball.vy = -Math.abs(ball.vy) * 0.55;
  }
  if (ball.x < PITCH.x + BALL_R && !inMouthY(ball.y)) {
    ball.x = PITCH.x + BALL_R;
    ball.vx = Math.abs(ball.vx) * 0.55;
  }
  if (ball.x > PITCH.x + PITCH.w - BALL_R && !inMouthY(ball.y)) {
    ball.x = PITCH.x + PITCH.w - BALL_R;
    ball.vx = -Math.abs(ball.vx) * 0.55;
  }
}

// Returns 'LAN' | 'TID' when a goal is scored (the scoring team), else null.
export function checkGoal(ball) {
  const leftGoal = goalCenter('LAN');
  const rightGoal = goalCenter('TID');
  const inMouthY = (y) => y > leftGoal.top && y < leftGoal.bottom;
  if (ball.x < PITCH.x - GOAL.depth && inMouthY(ball.y)) return 'TID'; // into LAN's goal
  if (ball.x > PITCH.x + PITCH.w + GOAL.depth && inMouthY(ball.y)) return 'LAN'; // into TID's goal
  return null;
}

export function ballInNet(ball) {
  return ball.x < PITCH.x - 4 || ball.x > PITCH.x + PITCH.w + 4;
}
