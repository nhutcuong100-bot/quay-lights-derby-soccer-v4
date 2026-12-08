// Quay Lights Derby — teams and players: who is on the pitch and where they stand.
// One job: build the two squads, their formation spots and their stamina numbers.
import { FORMATIONS, GOAL, PITCH, TEAMS } from './config.js';

const LAN_NUMBERS = [1, 4, 8, 10, 7];
const TID_NUMBERS = [1, 3, 6, 9, 11];

function laneY(frac) {
  return PITCH.y + PITCH.h * frac;
}

// Spots are fractions across the pitch from the team's own goal (0) to the
// opponent's goal (1), plus a lane across the width. Rows: GK, DEF, MID, FWD.
function formationSpots(formationId, attackDir) {
  const f = FORMATIONS.find((x) => x.id === formationId) ?? FORMATIONS[1];
  const rows = [{ lane: 0.5, back: 0.06, kind: 'GK' }];
  const defLanes = [0.3, 0.7];
  const midLanes = [0.25, 0.5, 0.75];
  const fwdLanes = [0.3, 0.7];
  for (let i = 0; i < f.def; i++) rows.push({ lane: defLanes[i] ?? 0.5, back: 0.26, kind: 'DF' });
  for (let i = 0; i < f.mid; i++) rows.push({ lane: midLanes[i] ?? 0.5, back: 0.5, kind: 'MF' });
  for (let i = 0; i < f.fwd; i++) rows.push({ lane: fwdLanes[i] ?? 0.5, back: 0.74, kind: 'FW' });
  return rows.map((r) => {
    const along = attackDir === 1 ? r.back : 1 - r.back;
    // Mirror the lane for the team attacking left, so opposing forwards and
    // defenders never share a kickoff spot.
    const lane = r.kind === 'GK' || attackDir === 1 ? r.lane : 1 - r.lane;
    return {
      x: PITCH.x + PITCH.w * along,
      y: laneY(lane),
      kind: r.kind,
    };
  });
}

export function makePlayer(teamKey, index, spot) {
  const team = TEAMS[teamKey];
  const numbers = teamKey === 'LAN' ? LAN_NUMBERS : TID_NUMBERS;
  return {
    team: teamKey,
    number: numbers[index] ?? index + 1,
    name: team.scorers[index] ?? `Player ${index + 1}`,
    kind: spot.kind,
    x: spot.x,
    y: spot.y,
    homeX: spot.x,
    homeY: spot.y,
    vx: 0,
    vy: 0,
    stamina: 62 + ((index * 13 + (teamKey === 'LAN' ? 15 : 0)) % 38),
    hasBall: false,
    tackleCooldown: 0,
    flash: 0, // highlight timer (roar / captain rally)
  };
}

export function makeTeams(formationId) {
  const squads = {};
  for (const key of ['LAN', 'TID']) {
    const spots = formationSpots(formationId, TEAMS[key].attackDir);
    squads[key] = spots.map((spot, i) => makePlayer(key, i, spot));
  }
  return squads;
}

export function allPlayers(squads) {
  return [...squads.LAN, ...squads.TID];
}

export function goalkeeper(squads, teamKey) {
  return squads[teamKey][0];
}

export function repositionForFormation(squads, formationId) {
  for (const key of ['LAN', 'TID']) {
    const spots = formationSpots(formationId, TEAMS[key].attackDir);
    squads[key].forEach((p, i) => {
      p.homeX = spots[i].x;
      p.homeY = spots[i].y;
      p.x = spots[i].x;
      p.y = spots[i].y;
    });
  }
}

export function goalLineX(teamKey) {
  // The goal a team defends: LAN defends left, TID defends right.
  return teamKey === 'LAN' ? PITCH.x : PITCH.x + PITCH.w;
}

export function goalCenter(teamKey) {
  const cy = PITCH.y + PITCH.h / 2;
  return { x: goalLineX(teamKey), y: cy, top: cy - GOAL.mouth / 2, bottom: cy + GOAL.mouth / 2 };
}
