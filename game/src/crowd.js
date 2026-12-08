// Quay Lights Derby — the crowd: little people around the pitch who react.
// One job: crowd members with calm/roar states, plus goal confetti.
import { PITCH } from './config.js';

const SHIRT_COLORS = ['#e5484d', '#f2b705', '#12a5a5', '#ffffff', '#ff8a3d', '#7c5cff', '#2fbf5a'];

export function makeCrowd() {
  const people = [];
  let seed = 20261208;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  // Top stand and bottom stand, two rows each.
  for (let side = 0; side < 2; side++) {
    for (let row = 0; row < 2; row++) {
      const y = side === 0 ? 72 + row * 11 : 700 + row * 12;
      for (let x = PITCH.x + 8; x < PITCH.x + PITCH.w - 8; x += 17) {
        people.push({
          x: x + rnd() * 6,
          baseY: y,
          color: SHIRT_COLORS[Math.floor(rnd() * SHIRT_COLORS.length)],
          phase: rnd() * Math.PI * 2,
          speed: 2 + rnd() * 2,
          jump: 0,
        });
      }
    }
  }
  return { people, confetti: [], roar: 0 };
}

export function triggerRoar(crowd) {
  crowd.roar = 1;
  for (const p of crowd.people) p.jump = 0.6 + Math.random() * 0.8;
  // Confetti burst from the stands.
  for (let i = 0; i < 160; i++) {
    crowd.confetti.push({
      x: PITCH.x + Math.random() * PITCH.w,
      y: 70 + Math.random() * 60,
      vx: (Math.random() - 0.5) * 60,
      vy: 60 + Math.random() * 140,
      color: SHIRT_COLORS[Math.floor(Math.random() * SHIRT_COLORS.length)],
      size: 4 + Math.random() * 5,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 6,
      life: 2.5 + Math.random(),
    });
  }
}

export function updateCrowd(crowd, dt, mood) {
  if (mood === 'roar') crowd.roar = Math.max(crowd.roar, 0.7);
  crowd.roar = Math.max(0, crowd.roar - dt * 0.35);
  for (const p of crowd.people) {
    p.phase += dt * p.speed * (crowd.roar > 0.3 ? 3 : 1);
    if (p.jump > 0) p.jump = Math.max(0, p.jump - dt * 0.9);
  }
  for (const c of crowd.confetti) {
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.rot += c.vr * dt;
    c.life -= dt;
  }
  crowd.confetti = crowd.confetti.filter((c) => c.life > 0 && c.y < 800);
}

export function drawCrowd(ctx, crowd) {
  ctx.save();
  // Stands.
  ctx.fillStyle = '#14242e';
  ctx.fillRect(0, 64, 1280, 32);
  ctx.fillRect(0, 688, 1280, 72);
  for (const p of crowd.people) {
    const excited = crowd.roar > 0.3 || p.jump > 0;
    const bob = excited ? Math.abs(Math.sin(p.phase)) * (4 + p.jump * 14) : Math.sin(p.phase) * 1;
    const y = p.baseY - bob;
    // Body: a little person, not a dot — head, torso, arms when cheering.
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - 3, y - 6, 6, 8);
    ctx.beginPath();
    ctx.fillStyle = '#f2c89b';
    ctx.arc(p.x, y - 9, 3.4, 0, Math.PI * 2);
    ctx.fill();
    if (excited) {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x - 3, y - 5);
      ctx.lineTo(p.x - 7, y - 13);
      ctx.moveTo(p.x + 3, y - 5);
      ctx.lineTo(p.x + 7, y - 13);
      ctx.stroke();
    }
  }
  // Confetti on top.
  for (const c of crowd.confetti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.fillStyle = c.color;
    ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
    ctx.restore();
  }
  ctx.restore();
}
