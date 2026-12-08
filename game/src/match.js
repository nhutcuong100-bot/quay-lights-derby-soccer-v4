// Quay Lights Derby — the match: clock, score, phases, stats, kickoffs.
// One job: own the match state machine (formation -> play -> goal -> fulltime)
// and everything the scoreboard and the full-time screen read from it.
import { FORMATIONS, MATCH_SECONDS, PITCH, TEAMS } from './config.js';
import { makeBall } from './physics.js';
import { allPlayers, makeTeams, repositionForFormation } from './teams.js';

export function makeMatch() {
  return {
    phase: 'formation', // formation | play | goal | setpiece | fulltime
    formationId: 'balanced',
    formationIndex: 1,
    squads: makeTeams('balanced'),
    ball: makeBall(),
    score: { LAN: 0, TID: 0 },
    clock: MATCH_SECONDS,
    goalTimer: 0,
    lastScorer: null,
    lastScoringTeam: null,
    stats: {
      passes: { LAN: 0, TID: 0 },
      passesDone: { LAN: 0, TID: 0 },
      shots: { LAN: 0, TID: 0 },
      setPieces: { LAN: 0, TID: 0 },
      saves: { LAN: 0, TID: 0 },
    },
    ticker: 'Chao mung den Quay Lights Derby — Lantern Rovers gap Tidebreakers!',
    tickerTimer: 0,
    controlledIndex: 4, // LAN forward by default
    setPiece: null, // { team, x, y, aimX, aimY, timing, phase }
    crowdMood: 'calm', // calm | roar
    crowdTimer: 0,
    shotCharge: 0,
    shotCharging: false,
    passLine: null, // { x1, y1, x2, y2, timer } dashed through-ball line
    playAgainHint: false,
  };
}

export function kickoff(match) {
  match.ball = makeBall();
  match.ball.free = false;
  const lan = match.squads.LAN;
  const carrier = lan[4] ?? lan[0];
  carrier.hasBall = true;
  match.ball.owner = carrier;
  match.ball.x = carrier.x;
  match.ball.y = carrier.y;
  match.controlledIndex = 4;
  match.shotCharge = 0;
  match.shotCharging = false;
  match.passLine = null;
}

export function startMatch(match) {
  match.phase = 'play';
  match.clock = MATCH_SECONDS;
  match.score = { LAN: 0, TID: 0 };
  match.stats = {
    passes: { LAN: 0, TID: 0 },
    passesDone: { LAN: 0, TID: 0 },
    shots: { LAN: 0, TID: 0 },
    setPieces: { LAN: 0, TID: 0 },
    saves: { LAN: 0, TID: 0 },
  };
  repositionForFormation(match.squads, match.formationId);
  kickoff(match);
  setTicker(match, 'Tran dau bat dau! Lantern Rovers giao bong giua san.');
}

export function setTicker(match, text) {
  match.ticker = text;
  match.tickerTimer = 0;
}

export function cycleTicker(match, dt) {
  match.tickerTimer += dt;
  if (match.tickerTimer < 6) return;
  match.tickerTimer = 0;
  const lines = [
    'Sao Vang dan truoc — phan cong ben canh phai!',
    'Khan gia tren khan dai Quay dang hat vang!',
    'Tidebreakers ep san, hang thu Lantern cang nhu day dan.',
    'Den long treo khap ben cang, dem hoi toi roi!',
    'Mot duong chuyen xuyen tuyen co the mo toang khung thanh.',
  ];
  const next = lines[Math.floor(Math.random() * lines.length)];
  if (next !== match.ticker) match.ticker = next;
}

export function scoreGoal(match, scoringTeam, scorer) {
  match.score[scoringTeam] += 1;
  match.lastScoringTeam = scoringTeam;
  match.lastScorer = scorer;
  match.phase = 'goal';
  match.goalTimer = 3.2;
  match.crowdMood = 'roar';
  match.crowdTimer = 3.2;
  match.ball.owner = null;
  match.ball.free = true;
  match.ball.vx = 0;
  match.ball.vy = 0;
  const teamName = TEAMS[scoringTeam].name;
  setTicker(
    match,
    `${scorer.name} ghi ban cho ${teamName}! Khan gia nhay len an mung!`,
  );
}

export function endGoalCelebration(match) {
  match.phase = 'play';
  repositionForFormation(match.squads, match.formationId);
  kickoff(match);
  setTicker(match, 'Tran dau tiep tuc — doi bi dan dang day cao doi hinh.');
}

export function endMatch(match) {
  match.phase = 'fulltime';
  match.playAgainHint = true;
  const s = match.score;
  const winner =
    s.LAN === s.TID ? 'Hoa! Hai doi chia diem tren san Quay.' : `${TEAMS[s.LAN > s.TID ? 'LAN' : 'TID'].name} thang tran derby!`;
  setTicker(match, `Het gio! ${winner}`);
}

export function restartMatch(match) {
  match.phase = 'formation';
  match.squads = makeTeams(match.formationId);
  match.ball = makeBall();
  match.score = { LAN: 0, TID: 0 };
  match.clock = MATCH_SECONDS;
  match.lastScorer = null;
  match.lastScoringTeam = null;
  match.crowdMood = 'calm';
  match.setPiece = null;
}

export function pickFormation(match, index) {
  const list = FORMATIONS;
  match.formationIndex = ((index % list.length) + list.length) % list.length;
  match.formationId = list[match.formationIndex].id;
  repositionForFormation(match.squads, match.formationId);
}

export function controlledPlayer(match) {
  return match.squads.LAN[match.controlledIndex] ?? match.squads.LAN[0];
}

export function nearestToBall(match, teamKey) {
  const squad = match.squads[teamKey];
  let best = squad[0];
  let bestD = Infinity;
  for (const p of squad) {
    const d = Math.hypot(p.x - match.ball.x, p.y - match.ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

export function switchControlToBall(match) {
  // Control passes to the LAN player nearest the ball (keeps the game flowing).
  const squad = match.squads.LAN;
  let best = 0;
  let bestD = Infinity;
  squad.forEach((p, i) => {
    const d = Math.hypot(p.x - match.ball.x, p.y - match.ball.y);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  });
  match.controlledIndex = best;
}

export function recordPass(match, teamKey, completed) {
  match.stats.passes[teamKey] += 1;
  if (completed) match.stats.passesDone[teamKey] += 1;
}

export function recordShot(match, teamKey) {
  match.stats.shots[teamKey] += 1;
}

export function recordSetPiece(match, teamKey) {
  match.stats.setPieces[teamKey] += 1;
}

export function recordSave(match, teamKey) {
  match.stats.saves[teamKey] += 1;
}

export function allMatchPlayers(match) {
  return allPlayers(match.squads);
}
