// Quay Lights Derby — match constants: pitch geometry, teams, rules, controls.
// One job: every number the rest of the game agrees on lives here.
export const VIEW_W = 1280;
export const VIEW_H = 800;

export const PITCH = { x: 90, y: 96, w: 1100, h: 560 };
export const GOAL = { depth: 26, mouth: 150 }; // goal mouth height on the pitch edge
export const HUD_H = 64;
export const TICKER_H = 40;

export const MATCH_SECONDS = 120;
export const BALL_R = 7;
export const PLAYER_R = 15;
export const PASS_SPEED = 620;
export const SHOT_SPEED = 880;
export const WALK_SPEED = 205;
export const SPRINT_SPEED = 300;
export const DRIBBLE_SPEED = 235;

export const TEAMS = {
  LAN: {
    key: 'LAN',
    name: 'Lantern Rovers',
    short: 'LAN',
    kit: '#f2b705',
    trim: '#7a4d00',
    attackDir: 1, // attacks the right-hand goal
    scorers: ['Sao Vang', 'Minh Chau', 'Bao Tran', 'Khanh Linh', 'Pip Marlowe'],
  },
  TID: {
    key: 'TID',
    name: 'Tidebreakers',
    short: 'TID',
    kit: '#12a5a5',
    trim: '#053f3f',
    attackDir: -1, // attacks the left-hand goal
    scorers: ['Rin Okafor', 'Tomas Hale', 'Juno Park', 'Felix Ade', 'Mara Voss'],
  },
};

// Formations as [forwards, midfielders, defenders] outfield counts, front-to-back.
export const FORMATIONS = [
  { id: 'attack', label: 'Tan cong 2-1-1', fwd: 2, mid: 1, def: 1, note: '2 tien dao, ep san' },
  { id: 'balanced', label: 'Can bang 1-2-1', fwd: 1, mid: 2, def: 1, note: '1-2-1, giu nhip' },
  { id: 'defense', label: 'Phong ngu 1-1-2', fwd: 1, mid: 1, def: 2, note: '2 hau ve, phan cong' },
];

export const CONTROLS = {
  move: 'WASD di chuyen',
  sprint: 'Shift chay nhanh (ton stamina)',
  pass: 'X chuyen / Space chuyen nhanh',
  through: 'Z chuyen xuyen tuyen',
  shoot: 'Giu C sut nap luc, tha de sut',
  tackle: 'K xoac bong',
  aim: 'Chuot: ngam diem roi da phat / click chuyen toi diem',
  formation: '1/2/3 chon doi hinh, T xem doi hinh giua tran, F da phat',
};

export function goalMouth() {
  const cy = PITCH.y + PITCH.h / 2;
  return { top: cy - GOAL.mouth / 2, bottom: cy + GOAL.mouth / 2, cy };
}

export function formatClock(secondsLeft) {
  const s = Math.max(0, Math.ceil(secondsLeft));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
