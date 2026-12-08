// Quay Lights Derby — formations: the three shapes and their mini diagrams.
// One job: describe each formation and draw its little pitch diagram.
import { FORMATIONS } from './config.js';

export function formationList() {
  return FORMATIONS;
}

// Formation spots in mini-diagram space (fractions of the mini pitch).
export function miniSpots(formationId) {
  const f = FORMATIONS.find((x) => x.id === formationId) ?? FORMATIONS[1];
  const spots = [{ x: 0.08, y: 0.5, kind: 'GK' }];
  const defX = [0.3, 0.3];
  const midX = [0.52, 0.52, 0.52];
  const fwdX = [0.76, 0.76];
  const lanes2 = [0.32, 0.68];
  const lanes3 = [0.25, 0.5, 0.75];
  for (let i = 0; i < f.def; i++) spots.push({ x: defX[i], y: lanes2[i] ?? 0.5, kind: 'DF' });
  for (let i = 0; i < f.mid; i++) spots.push({ x: midX[i], y: lanes3[i] ?? 0.5, kind: 'MF' });
  for (let i = 0; i < f.fwd; i++) spots.push({ x: fwdX[i], y: lanes2[i] ?? 0.5, kind: 'FW' });
  return spots;
}

export function drawFormationCard(ctx, formation, x, y, w, h, selected, teamColor) {
  ctx.save();
  ctx.fillStyle = selected ? 'rgba(242,183,5,0.16)' : 'rgba(10,24,32,0.72)';
  ctx.strokeStyle = selected ? '#f2b705' : 'rgba(255,255,255,0.35)';
  ctx.lineWidth = selected ? 3 : 1.5;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.stroke();

  // Mini pitch.
  const px = x + 14;
  const py = y + 44;
  const pw = w - 28;
  const ph = h - 84;
  ctx.fillStyle = '#1d7a3a';
  ctx.fillRect(px, py, pw, ph);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 1;
  ctx.strokeRect(px, py, pw, ph);
  ctx.beginPath();
  ctx.moveTo(px + pw / 2, py);
  ctx.lineTo(px + pw / 2, py + ph);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(px + pw / 2, py + ph / 2, 10, 0, Math.PI * 2);
  ctx.stroke();
  for (const s of miniSpots(formation.id)) {
    ctx.beginPath();
    ctx.fillStyle = s.kind === 'GK' ? '#e8e8e8' : teamColor;
    ctx.arc(px + pw * s.x, py + ph * s.y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.stroke();
  }

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(formation.label, x + w / 2, y + 26);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = selected ? '#ffd94d' : 'rgba(255,255,255,0.75)';
  ctx.fillText(formation.note, x + w / 2, y + h - 12);
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function formationPanelLayout() {
  const cardW = 300;
  const cardH = 210;
  const gap = 26;
  const totalW = cardW * 3 + gap * 2;
  const x0 = (1280 - totalW) / 2;
  return { x0, y: 200, cardW, cardH, gap };
}
