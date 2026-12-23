import { Tournament, Player, Match, Location } from './types';

export interface PlacementCounts {
  1: number;
  2: number;
  3: number;
  4: number;
  5: number;
  6: number; // 6º ou inferior
}

export interface TournamentStanding {
  id: string;
  teamName: string;
  players: Player[];
  playerIds: string[];
  gamesPlayed: number;
  wins: number;
  losses: number;
  pointsScored: number;
  pointsConceded: number;
  pointsDiff: number;
  position: number;
  placementPoints: number;
}

export interface TournamentHighlights {
  totalMatches: number;
  totalPoints: number;
  avgPointsPerMatch: number;
  closestMatch: (Match & { diff: number }) | null;
  biggestBlowout: (Match & { diff: number }) | null;
  highestScoringMatch: (Match & { total: number }) | null;
}

export interface RankingHistoryPoint {
  date: string;
  points: number;
  level: string;
}

export interface TournamentPointEntry {
  tournamentId: string;
  date: string;
  shortDate: string;
  locationName: string;
  playerId: string;
  player: Player;
  position: number;
  wins: number;
  losses: number;
  matchPointsDelta: number;
  placementPoints: number;
  totalDelta: number;
  pointsBefore: number;
  pointsAfter: number;
  rankAfter: number;
}

export interface PositionTimelineStep {
  tournamentId: string;
  date: string;
  shortDate: string;
  locationName: string;
  totalActive: number;
  ranks: Record<
    string,
    {
      position: number;
      points: number;
      delta: number;
      tournamentPos: number;
    }
  >;
}

export interface PlayerRankingData {
  current: number;
  history: RankingHistoryPoint[];
  matchPointsDelta: number;
  placementPointsTotal: number;
  placements: PlacementCounts;
  podiums: number;
  tournamentsCount: number;
  avgPosition: number | null;
}

export interface ArenaBlowoutMatch {
  matchId: string;
  tournamentId: string;
  date: string;
  locationName: string;
  round: number;
  winners: Player[];
  losers: Player[];
  scoreWin: number;
  scoreLose: number;
  diff: number;
}

export interface ArenaPlayerSummary {
  player: Player;
  tournaments: number;
  games: number;
  wins: number;
  losses: number;
  winRate: number;
  pointsScored: number;
  pointsConceded: number;
  pointsDiff: number;
  avgScored: number;
  avgConceded: number;
  avgDiff: number;
  placements: PlacementCounts;
  podiums: number;
  podiumRate: number;
  avgPosition: number | null;
  runnerUps: number;
  closeGames: number;
  closeWins: number;
  closeLosses: number;
  closeWinRate: number;
  maxWinStreak: number;
  maxLossStreak: number;
  rankingPoints: number;
  matchPointsDelta: number;
  placementPointsTotal: number;
  eloDelta: number;
  currentRank: number;
}

export interface ArenaRelationRow {
  player: Player;
  games: number;
  wins: number;
  losses: number;
  winRate: number;
  balance: number;
  pointsDiff: number;
}

export interface ArenaData {
  mode: RecapPeriodMode;
  periodValue: string;
  periodLabel: string;
  totalTournaments: number;
  totalMatches: number;
  ignoredEmptyMatches: number;
  activePlayers: ArenaPlayerSummary[];
  timeline: PositionTimelineStep[];
  playerLedgers: Map<string, TournamentPointEntry[]>;
  ledgersByTournament: Map<string, TournamentPointEntry[]>;
  biggestBlowouts: ArenaBlowoutMatch[];
  closestMatches: ArenaBlowoutMatch[];
  partnersMatrix: Map<string, ArenaRelationRow[]>;
  rivalsMatrix: Map<string, ArenaRelationRow[]>;
}

export type RecapPeriodMode = 'civil_year' | 'season' | 'global';

export interface RecapPartnerStat {
  player: Player;
  games: number;
  wins: number;
  losses: number;
  winRate: number;
}

export interface RecapRivalStat {
  player: Player;
  games: number;
  winsAgainst: number;
  lossesAgainst: number;
  balance: number;
  winRateAgainst: number;
}

export interface RecapMatchHighlight {
  scoreFor: number;
  scoreAgainst: number;
  won: boolean;
  diff: number;
  date: string;
  round: number;
  locationName: string;
  partnerName: string;
  opponentsName: string;
}

export interface RecapArchetype {
  title: string;
  subtitle: string;
  tagline: string;
  icon: string;
  accent: 'primary' | 'amber' | 'emerald' | 'rose' | 'violet' | 'cyan';
  extraBadges: string[];
}

export interface PlayerRecapData {
  player: Player;
  mode: RecapPeriodMode;
  periodValue: string;
  periodLabel: string;
  totalTournaments: number;
  totalMatches: number;
  totalWins: number;
  totalLosses: number;
  winRate: number;
  pointsScored: number;
  pointsConceded: number;
  pointsDiff: number;
  avgScoredPerGame: number;
  avgConcededPerGame: number;
  placements: PlacementCounts;
  podiums: number;
  podiumRate: number;
  avgPosition: number | null;
  eloStart: number;
  eloEnd: number;
  eloPeak: number;
  eloDelta: number;
  eloPosition: number;
  totalActivePlayers: number;
  matchPointsDelta: number;
  placementPointsTotal: number;
  rankHistory: RankingHistoryPoint[];
  mostPlayedPartner: RecapPartnerStat | null;
  bestPartner: RecapPartnerStat | null;
  biggestVictim: RecapRivalStat | null;
  biggestNemesis: RecapRivalStat | null;
  mostFacedOpponent: RecapRivalStat | null;
  maxWinStreak: number;
  maxLossStreak: number;
  closeGamesCount: number;
  closeGamesWon: number;
  closestMatch: RecapMatchHighlight | null;
  biggestWin: RecapMatchHighlight | null;
  worstLoss: RecapMatchHighlight | null;
  favoriteLocation: { name: string; tournaments: number; wins: number; games: number } | null;
  favoriteDayOfWeek: { day: string; games: number; wins: number; winRate: number } | null;
  archetype: RecapArchetype;
}

export const PLACEMENT_POINTS_RULES = [
  { position: 1, label: '1.º Lugar', short: '1.º', points: 50 },
  { position: 2, label: '2.º Lugar', short: '2.º', points: 25 },
  { position: 3, label: '3.º Lugar', short: '3.º', points: 10 },
  { position: 4, label: '4.º Lugar', short: '4.º', points: 5 },
  { position: 5, label: '5.º Lugar (5+ equipas)', short: '5.º', points: 2 },
  { position: 6, label: '6.º ou último (6+ equipas)', short: '6.º+', points: 0 },
] as const;

export const getPlacementPoints = (position: number): number => {
  if (position === 1) return 50;
  if (position === 2) return 25;
  if (position === 3) return 10;
  if (position === 4) return 5;
  if (position === 5) return 2;
  return 0;
};

export const createEmptyPlacements = (): PlacementCounts => ({
  1: 0,
  2: 0,
  3: 0,
  4: 0,
  5: 0,
  6: 0,
});

export const getPlacementBucket = (position: number): keyof PlacementCounts => {
  if (position >= 1 && position <= 5) return position as 1 | 2 | 3 | 4 | 5;
  return 6;
};

export const getLevelFromPoints = (pts: number): string => {
  if (pts >= 1600) return 'Pro';
  if (pts >= 1400) return 'Nível 3';
  if (pts >= 1200) return 'Nível 2';
  return 'Nível 1';
};

export const LEVEL_RING_LEGEND = [
  { level: 'Pro', minPts: '1600+', dot: 'bg-amber-400', ring: 'ring-amber-400/75' },
  { level: 'Nível 3', minPts: '1400+', dot: 'bg-purple-400', ring: 'ring-purple-400/70' },
  { level: 'Nível 2', minPts: '1200+', dot: 'bg-emerald-400', ring: 'ring-emerald-400/65' },
  { level: 'Nível 1', minPts: '<1200', dot: 'bg-slate-400', ring: 'ring-slate-400/45' },
] as const;

export const getLevelRingClasses = (level?: string, rankingPoints?: number): string => {
  const resolved =
    level ||
    (typeof rankingPoints === 'number' ? getLevelFromPoints(rankingPoints) : undefined);
  if (resolved === 'Pro') return 'ring-2 ring-amber-400/75 border-amber-300/60';
  if (resolved === 'Nível 3') return 'ring-2 ring-purple-400/70 border-purple-300/55';
  if (resolved === 'Nível 2') return 'ring-2 ring-emerald-400/65 border-emerald-300/50';
  return 'ring-1 ring-slate-400/40 border-white/15';
};

export const isValidMatch = (m: Match): boolean => {
  return (m.score1 || 0) > 0 || (m.score2 || 0) > 0;
};

export const filterValidMatches = (matches: Match[] = []): Match[] => {
  return matches.filter(isValidMatch);
};

export const countEmptyMatches = (matches: Match[] = []): number => {
  return matches.filter(m => !isValidMatch(m)).length;
};

export const getEmptyRoundNumbers = (matches: Match[] = []): number[] => {
  const byRound = new Map<number, Match[]>();
  matches.forEach(m => {
    const list = byRound.get(m.round) || [];
    list.push(m);
    byRound.set(m.round, list);
  });
  const emptyRounds: number[] = [];
  byRound.forEach((list, round) => {
    if (list.length > 0 && list.every(m => !isValidMatch(m))) {
      emptyRounds.push(round);
    }
  });
  return emptyRounds.sort((a, b) => a - b);
};

export const computeAttendanceMap = (history: Tournament[]): Map<string, number> => {
  const map = new Map<string, number>();
  history.forEach(t => {
    if (t.status !== 'finished') return;
    const valid = filterValidMatches(t.matches || []);
    const seen = new Set<string>();
    valid.forEach(m => [...m.team1, ...m.team2].forEach(p => seen.add(p.id)));
    seen.forEach(pid => map.set(pid, (map.get(pid) || 0) + 1));
  });
  return map;
};

export const getLatestPlayer = (hp: Player, players?: Player[]): Player => {
  if (!hp || !players || players.length === 0) return hp;
  return players.find(p => p.id === hp.id) || hp;
};

export const getSeason = (dateStr: string): string => {
  const d = new Date(dateStr);
  const year = d.getFullYear();
  const month = d.getMonth(); // 0 = Jan, 8 = Sep
  if (month >= 8) return `${year}/${year + 1}`;
  return `${year - 1}/${year}`;
};

export const getAllSeasons = (history: Tournament[]): string[] => {
  const seasons = new Set<string>();
  seasons.add(getSeason(new Date().toISOString()));
  history.forEach(t => {
    if (t.status === 'finished') {
      seasons.add(getSeason(t.date));
    }
  });
  return Array.from(seasons).sort().reverse();
};

export const getAllCivilYears = (history: Tournament[]): string[] => {
  const years = new Set<string>();
  years.add(new Date().getFullYear().toString());
  history.forEach(t => {
    if (t.status === 'finished') {
      const y = new Date(t.date).getFullYear();
      if (!Number.isNaN(y)) years.add(y.toString());
    }
  });
  return Array.from(years).sort().reverse();
};

export const getPreviousSeason = (season: string): string => {
  if (season === 'Global') return 'Global';
  const parts = season.split('/');
  if (parts.length === 2) {
    return `${parseInt(parts[0]) - 1}/${parseInt(parts[1]) - 1}`;
  }
  return season;
};

export const filterHistoryByPeriod = (
  history: Tournament[],
  mode: RecapPeriodMode,
  periodValue: string
): Tournament[] => {
  return history.filter(t => {
    if (t.status !== 'finished') return false;
    if (mode === 'global') return true;
    if (mode === 'season') return getSeason(t.date) === periodValue;
    if (mode === 'civil_year') {
      return new Date(t.date).getFullYear().toString() === periodValue;
    }
    return true;
  });
};

export const getTournamentStandings = (
  matches: Match[] = [],
  players?: Player[]
): TournamentStanding[] => {
  const stats = new Map<
    string,
    {
      id: string;
      teamName: string;
      players: Player[];
      playerIds: string[];
      gamesPlayed: number;
      wins: number;
      losses: number;
      pointsScored: number;
      pointsConceded: number;
      pointsDiff: number;
    }
  >();

  const getOrCreate = (team: Player[]) => {
    const key = team.map(p => p.id).sort().join('-');
    if (!stats.has(key)) {
      const resolvedPlayers = team.map(p => getLatestPlayer(p, players));
      stats.set(key, {
        id: key,
        teamName: resolvedPlayers.map(p => p.nickname || p.name.split(' ')[0]).join(' & '),
        players: resolvedPlayers,
        playerIds: team.map(p => p.id),
        gamesPlayed: 0,
        wins: 0,
        losses: 0,
        pointsScored: 0,
        pointsConceded: 0,
        pointsDiff: 0,
      });
    }
    return stats.get(key)!;
  };

  filterValidMatches(matches).forEach(m => {
    const s1 = getOrCreate(m.team1);
    const s2 = getOrCreate(m.team2);

    s1.gamesPlayed += 1;
    s2.gamesPlayed += 1;

    s1.pointsScored += m.score1;
    s1.pointsConceded += m.score2;
    s1.pointsDiff += m.score1 - m.score2;

    s2.pointsScored += m.score2;
    s2.pointsConceded += m.score1;
    s2.pointsDiff += m.score2 - m.score1;

    if (m.score1 > m.score2) {
      s1.wins += 1;
      s2.losses += 1;
    } else if (m.score2 > m.score1) {
      s2.wins += 1;
      s1.losses += 1;
    }
  });

  const sorted = Array.from(stats.values()).sort(
    (a, b) =>
      b.wins - a.wins ||
      b.pointsDiff - a.pointsDiff ||
      b.pointsScored - a.pointsScored
  );

  return sorted.map((team, idx) => ({
    ...team,
    position: idx + 1,
    placementPoints: getPlacementPoints(idx + 1),
  }));
};

export const getTournamentHighlights = (matches: Match[] = []): TournamentHighlights => {
  const valid = filterValidMatches(matches);
  if (valid.length === 0) {
    return {
      totalMatches: 0,
      totalPoints: 0,
      avgPointsPerMatch: 0,
      closestMatch: null,
      biggestBlowout: null,
      highestScoringMatch: null,
    };
  }

  let totalPoints = 0;
  let closestMatch: (Match & { diff: number }) | null = null;
  let biggestBlowout: (Match & { diff: number }) | null = null;
  let highestScoringMatch: (Match & { total: number }) | null = null;

  valid.forEach(m => {
    const total = m.score1 + m.score2;
    const diff = Math.abs(m.score1 - m.score2);
    totalPoints += total;

    if (!closestMatch || diff < closestMatch.diff) {
      closestMatch = { ...m, diff };
    }
    if (!biggestBlowout || diff > biggestBlowout.diff) {
      biggestBlowout = { ...m, diff };
    }
    if (!highestScoringMatch || total > highestScoringMatch.total) {
      highestScoringMatch = { ...m, total };
    }
  });

  return {
    totalMatches: valid.length,
    totalPoints,
    avgPointsPerMatch: Math.round((totalPoints / valid.length) * 10) / 10,
    closestMatch,
    biggestBlowout,
    highestScoringMatch,
  };
};

export const computeRankLedgerAndTimeline = (
  players: Player[],
  filteredHistory: Tournament[],
  locations: Location[] = []
): {
  rankings: Map<string, PlayerRankingData>;
  ledgersByTournament: Map<string, TournamentPointEntry[]>;
  playerLedgers: Map<string, TournamentPointEntry[]>;
  timeline: PositionTimelineStep[];
} => {
  const rankings = new Map<
    string,
    PlayerRankingData & { positionSum: number }
  >();
  const ledgersByTournament = new Map<string, TournamentPointEntry[]>();
  const playerLedgers = new Map<string, TournamentPointEntry[]>();
  const timeline: PositionTimelineStep[] = [];

  players.forEach(p => {
    rankings.set(p.id, {
      current: 1000,
      history: [{ date: 'Início', points: 1000, level: 'Nível 1' }],
      matchPointsDelta: 0,
      placementPointsTotal: 0,
      placements: createEmptyPlacements(),
      podiums: 0,
      tournamentsCount: 0,
      avgPosition: null,
      positionSum: 0,
    });
    playerLedgers.set(p.id, []);
  });

  const sortedHistory = [...filteredHistory]
    .filter(t => t.status === 'finished')
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  sortedHistory.forEach(t => {
    const validMatches = filterValidMatches(t.matches || []);
    if (validMatches.length === 0) return;

    const locationName =
      locations.find(l => l.id === t.locationId)?.name || 'Clube N/A';
    const shortDate = new Date(t.date).toLocaleDateString('pt-PT', {
      day: '2-digit',
      month: 'short',
    });

    const standings = getTournamentStandings(validMatches);
    const placementByPlayer = new Map<string, { position: number; bonus: number }>();

    standings.forEach(team => {
      team.playerIds.forEach(pid => {
        const existing = placementByPlayer.get(pid);
        if (!existing || team.position < existing.position) {
          placementByPlayer.set(pid, {
            position: team.position,
            bonus: team.placementPoints,
          });
        }
      });
    });

    // Rastrear pontos antes do torneio + V/D + delta só deste torneio
    const beforeMap = new Map<string, number>();
    const tMatchDelta = new Map<string, number>();
    const tWins = new Map<string, number>();
    const tLosses = new Map<string, number>();
    const affected = new Set<string>();

    validMatches.forEach(m => {
      [...m.team1, ...m.team2].forEach(p => {
        affected.add(p.id);
        if (!beforeMap.has(p.id)) {
          beforeMap.set(p.id, rankings.get(p.id)?.current ?? 1000);
        }
      });

      const updateP = (p: Player, won: boolean) => {
        const d = rankings.get(p.id);
        if (!d) return;
        const delta = won ? 20 : -12;
        const before = d.current;
        let next = before + delta;
        if (next < 800) next = 800;
        const applied = next - before;
        d.matchPointsDelta += applied;
        d.current = next;
        tMatchDelta.set(p.id, (tMatchDelta.get(p.id) || 0) + applied);
        if (won) tWins.set(p.id, (tWins.get(p.id) || 0) + 1);
        else tLosses.set(p.id, (tLosses.get(p.id) || 0) + 1);
      };
      m.team1.forEach(p => updateP(p, m.score1 > m.score2));
      m.team2.forEach(p => updateP(p, m.score2 > m.score1));
    });

    // Bónus retroativo de classificação final
    affected.forEach(pid => {
      const d = rankings.get(pid);
      if (!d) return;
      const placeInfo = placementByPlayer.get(pid);
      if (placeInfo) {
        d.current += placeInfo.bonus;
        d.placementPointsTotal += placeInfo.bonus;
        const bucket = getPlacementBucket(placeInfo.position);
        d.placements[bucket] += 1;
        if (placeInfo.position <= 3) d.podiums += 1;
        d.tournamentsCount += 1;
        d.positionSum += placeInfo.position;
        d.avgPosition = Math.round((d.positionSum / d.tournamentsCount) * 10) / 10;
      }
      d.history.push({
        date: shortDate,
        points: d.current,
        level: getLevelFromPoints(d.current),
      });
    });

    // Calcular ranking acumulado de todos os jogadores ativos após este torneio
    const activeSnapshot = Array.from(rankings.entries())
      .filter(([, data]) => data.tournamentsCount > 0)
      .sort((a, b) => b[1].current - a[1].current || b[1].podiums - a[1].podiums);

    const rankAfterMap = new Map<string, number>();
    const timelineRanks: PositionTimelineStep['ranks'] = {};

    activeSnapshot.forEach(([pid, data], idx) => {
      const pos = idx + 1;
      rankAfterMap.set(pid, pos);
      const before = beforeMap.get(pid) ?? data.current;
      timelineRanks[pid] = {
        position: pos,
        points: data.current,
        delta: affected.has(pid) ? data.current - before : 0,
        tournamentPos: placementByPlayer.get(pid)?.position || 0,
      };
    });

    timeline.push({
      tournamentId: t.id,
      date: t.date,
      shortDate,
      locationName,
      totalActive: activeSnapshot.length,
      ranks: timelineRanks,
    });

    const tournamentLedger: TournamentPointEntry[] = [];
    affected.forEach(pid => {
      const playerObj = players.find(p => p.id === pid);
      const d = rankings.get(pid);
      if (!playerObj || !d) return;
      const pointsBefore = beforeMap.get(pid) ?? 1000;
      const pointsAfter = d.current;
      const matchDelta = tMatchDelta.get(pid) || 0;
      const placementPoints = placementByPlayer.get(pid)?.bonus || 0;
      const entry: TournamentPointEntry = {
        tournamentId: t.id,
        date: t.date,
        shortDate,
        locationName,
        playerId: pid,
        player: playerObj,
        position: placementByPlayer.get(pid)?.position || 0,
        wins: tWins.get(pid) || 0,
        losses: tLosses.get(pid) || 0,
        matchPointsDelta: matchDelta,
        placementPoints,
        totalDelta: pointsAfter - pointsBefore,
        pointsBefore,
        pointsAfter,
        rankAfter: rankAfterMap.get(pid) || 0,
      };
      tournamentLedger.push(entry);
      const pList = playerLedgers.get(pid);
      if (pList) pList.push(entry);
    });

    tournamentLedger.sort(
      (a, b) => b.totalDelta - a.totalDelta || a.position - b.position
    );
    ledgersByTournament.set(t.id, tournamentLedger);
  });

  const cleanResult = new Map<string, PlayerRankingData>();
  rankings.forEach((value, key) => {
    const { positionSum: _omit, ...rest } = value;
    cleanResult.set(key, rest);
  });

  return {
    rankings: cleanResult,
    ledgersByTournament,
    playerLedgers,
    timeline,
  };
};

export const calculateRankingsFromFilteredHistory = (
  players: Player[],
  filteredHistory: Tournament[]
): Map<string, PlayerRankingData> => {
  return computeRankLedgerAndTimeline(players, filteredHistory).rankings;
};

export const calculateRankings = (
  players: Player[],
  tournamentHistory: Tournament[],
  selectedSeason: string
): Map<string, PlayerRankingData> => {
  const mode: RecapPeriodMode = selectedSeason === 'Global' ? 'global' : 'season';
  const filteredHistory = filterHistoryByPeriod(tournamentHistory, mode, selectedSeason);
  return computeRankLedgerAndTimeline(players, filteredHistory).rankings;
};

export const computeArenaData = (
  players: Player[],
  fullHistory: Tournament[],
  locations: Location[],
  mode: RecapPeriodMode,
  periodValue: string
): ArenaData => {
  const filteredHistory = filterHistoryByPeriod(fullHistory, mode, periodValue).sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  const periodLabel =
    mode === 'global'
      ? 'Carreira Global'
      : mode === 'season'
      ? `Época ${periodValue}`
      : `Ano ${periodValue}`;

  const { rankings, ledgersByTournament, playerLedgers, timeline } =
    computeRankLedgerAndTimeline(players, filteredHistory, locations);

  let totalMatches = 0;
  let ignoredEmptyMatches = 0;
  const blowoutCandidates: ArenaBlowoutMatch[] = [];

  const summaryMap = new Map<
    string,
    {
      tournaments: number;
      games: number;
      wins: number;
      losses: number;
      pointsScored: number;
      pointsConceded: number;
      closeGames: number;
      closeWins: number;
      closeLosses: number;
      curWin: number;
      curLoss: number;
      maxWinStreak: number;
      maxLossStreak: number;
    }
  >();

  const partnersMatrix = new Map<string, Map<string, ArenaRelationRow>>();
  const rivalsMatrix = new Map<string, Map<string, ArenaRelationRow>>();

  players.forEach(p => {
    summaryMap.set(p.id, {
      tournaments: 0,
      games: 0,
      wins: 0,
      losses: 0,
      pointsScored: 0,
      pointsConceded: 0,
      closeGames: 0,
      closeWins: 0,
      closeLosses: 0,
      curWin: 0,
      curLoss: 0,
      maxWinStreak: 0,
      maxLossStreak: 0,
    });
    partnersMatrix.set(p.id, new Map());
    rivalsMatrix.set(p.id, new Map());
  });

  filteredHistory.forEach(t => {
    const rawMatches = t.matches || [];
    const validMatches = filterValidMatches(rawMatches);
    ignoredEmptyMatches += rawMatches.length - validMatches.length;
    if (validMatches.length === 0) return;

    const locName = locations.find(l => l.id === t.locationId)?.name || 'Clube N/A';
    const seenInTournament = new Set<string>();

    const sortedMatches = [...validMatches].sort((a, b) => a.round - b.round);

    sortedMatches.forEach(m => {
      totalMatches += 1;
      const diff = Math.abs(m.score1 - m.score2);
      const t1Won = m.score1 > m.score2;
      const t1Latest = m.team1.map(p => getLatestPlayer(p, players));
      const t2Latest = m.team2.map(p => getLatestPlayer(p, players));

      blowoutCandidates.push({
        matchId: m.id,
        tournamentId: t.id,
        date: t.date,
        locationName: locName,
        round: m.round,
        winners: t1Won ? t1Latest : t2Latest,
        losers: t1Won ? t2Latest : t1Latest,
        scoreWin: t1Won ? m.score1 : m.score2,
        scoreLose: t1Won ? m.score2 : m.score1,
        diff,
      });

      const isClose = diff <= 2;

      const processTeam = (
        myTeam: Player[],
        oppTeam: Player[],
        scoreFor: number,
        scoreAgainst: number,
        won: boolean
      ) => {
        myTeam.forEach(p => {
          seenInTournament.add(p.id);
          const s = summaryMap.get(p.id);
          if (s) {
            s.games += 1;
            s.pointsScored += scoreFor;
            s.pointsConceded += scoreAgainst;
            if (won) {
              s.wins += 1;
              s.curWin += 1;
              s.curLoss = 0;
              if (s.curWin > s.maxWinStreak) s.maxWinStreak = s.curWin;
            } else {
              s.losses += 1;
              s.curLoss += 1;
              s.curWin = 0;
              if (s.curLoss > s.maxLossStreak) s.maxLossStreak = s.curLoss;
            }
            if (isClose) {
              s.closeGames += 1;
              if (won) s.closeWins += 1;
              else s.closeLosses += 1;
            }
          }

          // Parceiros
          const pMap = partnersMatrix.get(p.id);
          if (pMap) {
            myTeam.forEach(mate => {
              if (mate.id === p.id) return;
              const latestMate = getLatestPlayer(mate, players);
              if (!pMap.has(mate.id)) {
                pMap.set(mate.id, {
                  player: latestMate,
                  games: 0,
                  wins: 0,
                  losses: 0,
                  winRate: 0,
                  balance: 0,
                  pointsDiff: 0,
                });
              }
              const row = pMap.get(mate.id)!;
              row.games += 1;
              if (won) row.wins += 1;
              else row.losses += 1;
              row.balance = row.wins - row.losses;
              row.pointsDiff += scoreFor - scoreAgainst;
              row.winRate = Math.round((row.wins / row.games) * 100);
            });
          }

          // Rivais
          const rMap = rivalsMatrix.get(p.id);
          if (rMap) {
            oppTeam.forEach(opp => {
              const latestOpp = getLatestPlayer(opp, players);
              if (!rMap.has(opp.id)) {
                rMap.set(opp.id, {
                  player: latestOpp,
                  games: 0,
                  wins: 0,
                  losses: 0,
                  winRate: 0,
                  balance: 0,
                  pointsDiff: 0,
                });
              }
              const row = rMap.get(opp.id)!;
              row.games += 1;
              if (won) row.wins += 1;
              else row.losses += 1;
              row.balance = row.wins - row.losses;
              row.pointsDiff += scoreFor - scoreAgainst;
              row.winRate = Math.round((row.wins / row.games) * 100);
            });
          }
        });
      };

      processTeam(m.team1, m.team2, m.score1, m.score2, t1Won);
      processTeam(m.team2, m.team1, m.score2, m.score1, !t1Won);
    });

    seenInTournament.forEach(pid => {
      const s = summaryMap.get(pid);
      if (s) s.tournaments += 1;
    });
  });

  const activeRankSorted = Array.from(rankings.entries())
    .filter(([, r]) => r.tournamentsCount > 0)
    .sort((a, b) => b[1].current - a[1].current || b[1].podiums - a[1].podiums);

  const rankById = new Map<string, number>();
  activeRankSorted.forEach(([pid], i) => rankById.set(pid, i + 1));

  const activePlayers: ArenaPlayerSummary[] = [];
  players.forEach(p => {
    const s = summaryMap.get(p.id);
    const r = rankings.get(p.id);
    if (!s || !r || s.games === 0) return;
    const pointsDiff = s.pointsScored - s.pointsConceded;
    activePlayers.push({
      player: p,
      tournaments: s.tournaments,
      games: s.games,
      wins: s.wins,
      losses: s.losses,
      winRate: Math.round((s.wins / s.games) * 100),
      pointsScored: s.pointsScored,
      pointsConceded: s.pointsConceded,
      pointsDiff,
      avgScored: Math.round((s.pointsScored / s.games) * 10) / 10,
      avgConceded: Math.round((s.pointsConceded / s.games) * 10) / 10,
      avgDiff: Math.round((pointsDiff / s.games) * 10) / 10,
      placements: r.placements,
      podiums: r.podiums,
      podiumRate: s.tournaments > 0 ? Math.round((r.podiums / s.tournaments) * 100) : 0,
      avgPosition: r.avgPosition,
      runnerUps: r.placements[2],
      closeGames: s.closeGames,
      closeWins: s.closeWins,
      closeLosses: s.closeLosses,
      closeWinRate: s.closeGames > 0 ? Math.round((s.closeWins / s.closeGames) * 100) : 0,
      maxWinStreak: s.maxWinStreak,
      maxLossStreak: s.maxLossStreak,
      rankingPoints: r.current,
      matchPointsDelta: r.matchPointsDelta,
      placementPointsTotal: r.placementPointsTotal,
      eloDelta: r.current - 1000,
      currentRank: rankById.get(p.id) || 0,
    });
  });

  activePlayers.sort((a, b) => a.currentRank - b.currentRank);

  const cleanPartners = new Map<string, ArenaRelationRow[]>();
  partnersMatrix.forEach((m, pid) => {
    cleanPartners.set(
      pid,
      Array.from(m.values()).sort(
        (a, b) => b.games - a.games || b.winRate - a.winRate || b.wins - a.wins
      )
    );
  });

  const cleanRivals = new Map<string, ArenaRelationRow[]>();
  rivalsMatrix.forEach((m, pid) => {
    cleanRivals.set(
      pid,
      Array.from(m.values()).sort(
        (a, b) => b.games - a.games || b.balance - a.balance || b.winRate - a.winRate
      )
    );
  });

  return {
    mode,
    periodValue,
    periodLabel,
    totalTournaments: filteredHistory.filter(t => filterValidMatches(t.matches || []).length > 0).length,
    totalMatches,
    ignoredEmptyMatches,
    activePlayers,
    timeline,
    playerLedgers,
    ledgersByTournament,
    biggestBlowouts: [...blowoutCandidates].sort((a, b) => b.diff - a.diff || b.scoreWin - a.scoreWin).slice(0, 10),
    closestMatches: [...blowoutCandidates].sort((a, b) => a.diff - b.diff || b.scoreWin - a.scoreWin).slice(0, 10),
    partnersMatrix: cleanPartners,
    rivalsMatrix: cleanRivals,
  };
};

export const computePlayerRecap = (
  playerId: string,
  players: Player[],
  fullHistory: Tournament[],
  locations: Location[],
  mode: RecapPeriodMode,
  periodValue: string
): PlayerRecapData | null => {
  const basePlayer = players.find(p => p.id === playerId);
  if (!basePlayer) return null;

  const filteredHistory = filterHistoryByPeriod(fullHistory, mode, periodValue).sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  const rankingsMap = calculateRankingsFromFilteredHistory(players, filteredHistory);
  const myRanking = rankingsMap.get(playerId);

  const periodLabel =
    mode === 'global'
      ? 'Carreira Global'
      : mode === 'season'
      ? `Época ${periodValue}`
      : `Ano ${periodValue}`;

  const partnersMap = new Map<string, RecapPartnerStat>();
  const rivalsMap = new Map<string, RecapRivalStat>();
  const locationMap = new Map<string, { name: string; tournaments: number; wins: number; games: number }>();
  const dayMap = new Map<number, { games: number; wins: number }>();
  const dayNames = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

  const allMatches: (Match & { date: string; locationName: string })[] = [];
  let totalTournaments = 0;
  let totalWins = 0;
  let totalLosses = 0;
  let pointsScored = 0;
  let pointsConceded = 0;
  let closeGamesCount = 0;
  let closeGamesWon = 0;

  let closestMatch: RecapMatchHighlight | null = null;
  let biggestWin: RecapMatchHighlight | null = null;
  let worstLoss: RecapMatchHighlight | null = null;

  filteredHistory.forEach(t => {
    const tMatches =
      filterValidMatches(t.matches || []).filter(m =>
        [...m.team1, ...m.team2].some(p => p.id === playerId)
      );
    if (tMatches.length === 0) return;

    totalTournaments += 1;
    const locName = locations.find(l => l.id === t.locationId)?.name || 'Clube N/A';
    if (!locationMap.has(t.locationId)) {
      locationMap.set(t.locationId, { name: locName, tournaments: 0, wins: 0, games: 0 });
    }
    const locStat = locationMap.get(t.locationId)!;
    locStat.tournaments += 1;

    const dow = new Date(t.date).getDay();
    if (!dayMap.has(dow)) dayMap.set(dow, { games: 0, wins: 0 });
    const dStat = dayMap.get(dow)!;

    tMatches.forEach(m => {
      allMatches.push({ ...m, date: t.date, locationName: locName });

      const inTeam1 = m.team1.some(p => p.id === playerId);
      const myTeam = inTeam1 ? m.team1 : m.team2;
      const oppTeam = inTeam1 ? m.team2 : m.team1;
      const scoreFor = inTeam1 ? m.score1 : m.score2;
      const scoreAgainst = inTeam1 ? m.score2 : m.score1;
      const diff = scoreFor - scoreAgainst;
      const absDiff = Math.abs(diff);
      const won = scoreFor > scoreAgainst;

      pointsScored += scoreFor;
      pointsConceded += scoreAgainst;
      locStat.games += 1;
      dStat.games += 1;

      if (won) {
        totalWins += 1;
        locStat.wins += 1;
        dStat.wins += 1;
      } else {
        totalLosses += 1;
      }

      if (absDiff <= 2) {
        closeGamesCount += 1;
        if (won) closeGamesWon += 1;
      }

      const partnerObj = myTeam.find(p => p.id !== playerId);
      const partnerName = partnerObj
        ? (() => {
            const lp = getLatestPlayer(partnerObj, players);
            return lp.nickname || lp.name.split(' ')[0];
          })()
        : '—';
      const opponentsName = oppTeam
        .map(p => {
          const lp = getLatestPlayer(p, players);
          return lp.nickname || lp.name.split(' ')[0];
        })
        .join(' & ');

      const highlight: RecapMatchHighlight = {
        scoreFor,
        scoreAgainst,
        won,
        diff,
        date: t.date,
        round: m.round,
        locationName: locName,
        partnerName,
        opponentsName,
      };

      if (!closestMatch || absDiff < Math.abs(closestMatch.diff)) {
        closestMatch = highlight;
      }
      if (won && (!biggestWin || diff > biggestWin.diff)) {
        biggestWin = highlight;
      }
      if (!won && (!worstLoss || diff < worstLoss.diff)) {
        worstLoss = highlight;
      }

      myTeam.forEach(p => {
        if (p.id === playerId) return;
        const latestP = getLatestPlayer(p, players);
        if (!partnersMap.has(p.id)) {
          partnersMap.set(p.id, {
            player: latestP,
            games: 0,
            wins: 0,
            losses: 0,
            winRate: 0,
          });
        }
        const ps = partnersMap.get(p.id)!;
        ps.games += 1;
        if (won) ps.wins += 1;
        else ps.losses += 1;
        ps.winRate = Math.round((ps.wins / ps.games) * 100);
      });

      oppTeam.forEach(p => {
        const latestP = getLatestPlayer(p, players);
        if (!rivalsMap.has(p.id)) {
          rivalsMap.set(p.id, {
            player: latestP,
            games: 0,
            winsAgainst: 0,
            lossesAgainst: 0,
            balance: 0,
            winRateAgainst: 0,
          });
        }
        const rs = rivalsMap.get(p.id)!;
        rs.games += 1;
        if (won) rs.winsAgainst += 1;
        else rs.lossesAgainst += 1;
        rs.balance = rs.winsAgainst - rs.lossesAgainst;
        rs.winRateAgainst = Math.round((rs.winsAgainst / rs.games) * 100);
      });
    });
  });

  // Streaks
  const sortedMatches = [...allMatches].sort((a, b) => {
    const tA = new Date(a.date).getTime();
    const tB = new Date(b.date).getTime();
    if (tA !== tB) return tA - tB;
    return a.round - b.round;
  });

  let maxWinStreak = 0;
  let maxLossStreak = 0;
  let curWin = 0;
  let curLoss = 0;
  sortedMatches.forEach(m => {
    const inT1 = m.team1.some(p => p.id === playerId);
    const won = inT1 ? m.score1 > m.score2 : m.score2 > m.score1;
    if (won) {
      curWin += 1;
      curLoss = 0;
      if (curWin > maxWinStreak) maxWinStreak = curWin;
    } else {
      curLoss += 1;
      curWin = 0;
      if (curLoss > maxLossStreak) maxLossStreak = curLoss;
    }
  });

  const totalMatches = sortedMatches.length;
  const winRate = totalMatches > 0 ? Math.round((totalWins / totalMatches) * 100) : 0;
  const placements = myRanking?.placements || createEmptyPlacements();
  const podiums = myRanking?.podiums || 0;
  const podiumRate = totalTournaments > 0 ? Math.round((podiums / totalTournaments) * 100) : 0;

  // Parceiros
  const partnersList = Array.from(partnersMap.values());
  const mostPlayedPartner =
    [...partnersList].sort((a, b) => b.games - a.games || b.wins - a.wins)[0] || null;
  const multiGamePartners = partnersList.filter(p => p.games >= 2);
  const bestPartnerSource = multiGamePartners.length > 0 ? multiGamePartners : partnersList;
  const bestPartner =
    [...bestPartnerSource].sort(
      (a, b) => b.winRate - a.winRate || b.wins - a.wins || b.games - a.games
    )[0] || null;

  // Rivais
  const rivalsList = Array.from(rivalsMap.values());
  const biggestVictim =
    [...rivalsList]
      .filter(r => r.balance > 0)
      .sort((a, b) => b.balance - a.balance || b.winsAgainst - a.winsAgainst)[0] ||
    [...rivalsList].sort((a, b) => b.winsAgainst - a.winsAgainst)[0] ||
    null;

  const biggestNemesis =
    [...rivalsList]
      .filter(r => r.balance < 0)
      .sort((a, b) => a.balance - b.balance || b.lossesAgainst - a.lossesAgainst)[0] ||
    [...rivalsList].sort((a, b) => b.lossesAgainst - a.lossesAgainst)[0] ||
    null;

  const mostFacedOpponent =
    [...rivalsList].sort((a, b) => b.games - a.games)[0] || null;

  // Local favorito
  const favoriteLocation =
    Array.from(locationMap.values()).sort(
      (a, b) => b.tournaments - a.tournaments || b.games - a.games
    )[0] || null;

  // Dia favorito
  const favoriteDayEntry = Array.from(dayMap.entries())
    .map(([dayIdx, s]) => ({
      day: dayNames[dayIdx],
      games: s.games,
      wins: s.wins,
      winRate: Math.round((s.wins / s.games) * 100),
    }))
    .sort((a, b) => b.wins - a.wins || b.winRate - a.winRate)[0] || null;

  // Posição no ranking do período entre jogadores ativos
  const activeRankEntries = Array.from(rankingsMap.entries())
    .filter(([, data]) => data.tournamentsCount > 0)
    .sort((a, b) => b[1].current - a[1].current);
  const rankIdx = activeRankEntries.findIndex(([id]) => id === playerId);
  const eloPosition = rankIdx >= 0 ? rankIdx + 1 : 0;

  const rankHistory = myRanking?.history || [{ date: 'Início', points: 1000, level: 'Nível 1' }];
  const eloStart = 1000;
  const eloEnd = myRanking?.current || 1000;
  const eloPeak = Math.max(...rankHistory.map(h => h.points), eloStart);

  // Archetype divertido determinístico
  const buildArchetype = (): RecapArchetype => {
    const extraBadges: string[] = [];
    if (maxWinStreak >= 3) extraBadges.push(`Série de ${maxWinStreak}V seguidas`);
    if (closeGamesCount >= 2 && closeGamesWon / closeGamesCount >= 0.6) {
      extraBadges.push('Frio nos momentos quentes');
    }
    if (placements[1] >= 1) {
      extraBadges.push(`${placements[1]}x Campeão`);
    }
    if (placements[2] >= 2) {
      extraBadges.push(`${placements[2]}x Vice`);
    }
    if (biggestVictim && biggestVictim.balance >= 2) {
      extraBadges.push(`Pesadelo do ${biggestVictim.player.nickname || biggestVictim.player.name.split(' ')[0]}`);
    }
    if (totalTournaments >= 4) {
      extraBadges.push('Presença habitual');
    }

    const baseBadges = extraBadges.slice(0, 3);

    if (totalWins >= 3 && winRate >= 75) {
      return {
        title: 'Máquina de Vitórias',
        subtitle: 'Ninguém quis apanhar-te do outro lado da rede.',
        tagline: `Ganhar ${winRate}% dos jogos não é sorte, é aviso prévio.`,
        icon: 'bolt',
        accent: 'amber',
        extraBadges: baseBadges,
      };
    }
    if (placements[1] >= 2 && placements[1] >= Math.max(placements[2], placements[3])) {
      return {
        title: 'Rei do Ouro',
        subtitle: 'Já começaste a precisar de mais espaço para os troféus.',
        tagline: `${placements[1]} títulos conquistados em ${totalTournaments} torneios.`,
        icon: 'emoji_events',
        accent: 'amber',
        extraBadges: baseBadges,
      };
    }
    if (placements[2] >= 2 && placements[2] > placements[1]) {
      return {
        title: 'Eterno Vice',
        subtitle: 'A medalha de prata até já tem o teu nome gravado.',
        tagline: `${placements[2]} vezes em 2.º lugar — falta só aquele milímetro final!`,
        icon: 'workspace_premium',
        accent: 'cyan',
        extraBadges: baseBadges,
      };
    }
    if (closeGamesCount >= 3 && closeGamesWon / closeGamesCount >= 0.65) {
      return {
        title: 'Coração de Aço',
        subtitle: 'Adoras drama até ao último ponto e sais por cima.',
        tagline: `Venceste ${closeGamesWon} de ${closeGamesCount} jogos decididos por 1 ou 2 pontos.`,
        icon: 'favorite',
        accent: 'rose',
        extraBadges: baseBadges,
      };
    }
    if (maxWinStreak >= 5) {
      return {
        title: 'Bola de Fogo',
        subtitle: 'Quando aqueces, nem o vidro te consegue travar.',
        tagline: `Engataste uma sequência imparável de ${maxWinStreak} vitórias seguidas.`,
        icon: 'local_fire_department',
        accent: 'amber',
        extraBadges: baseBadges,
      };
    }
    if (podiumRate >= 65 && totalTournaments >= 2) {
      return {
        title: 'Turista do Pódio',
        subtitle: 'Já tens cadeira cativa no top 3.',
        tagline: `Subiste ao pódio em ${podiumRate}% dos torneios que jogaste.`,
        icon: 'military_tech',
        accent: 'emerald',
        extraBadges: baseBadges,
      };
    }
    if (placements[3] >= 2 && placements[3] >= placements[1]) {
      return {
        title: 'Rei do Bronze',
        subtitle: 'O pódio sabe sempre bem — e ninguém te tira o 3.º.',
        tagline: `${placements[3]} pódios de 3.º lugar acumulados no período.`,
        icon: 'workspace_premium',
        accent: 'violet',
        extraBadges: baseBadges,
      };
    }
    if (totalTournaments >= 4 && winRate >= 40 && winRate <= 60) {
      return {
        title: 'Senhor Equilíbrio',
        subtitle: 'Cada jogo contigo é emoção garantida até ao fim.',
        tagline: `${totalWins} vitórias e ${totalLosses} derrotas — puro espetáculo.`,
        icon: 'balance',
        accent: 'cyan',
        extraBadges: baseBadges,
      };
    }
    if (totalMatches >= 6 && winRate < 40) {
      return {
        title: 'Alma da Festa',
        subtitle: 'Resultados à parte, sem ti o grupo não era a mesma coisa.',
        tagline: `Jogaste ${totalMatches} partidas e nunca viraste a cara à luta!`,
        icon: 'celebration',
        accent: 'rose',
        extraBadges: baseBadges.length > 0 ? baseBadges : ['Espírito imparável'],
      };
    }
    if (totalTournaments >= 2 && podiums === 0) {
      return {
        title: 'Foco no Convívio',
        subtitle: 'O pódio é apenas um detalhe para quem joga pelo prazer.',
        tagline: 'Na próxima ronda o ouro não te escapa.',
        icon: 'sports_tennis',
        accent: 'emerald',
        extraBadges: baseBadges.length > 0 ? baseBadges : ['Puro fair-play'],
      };
    }
    return {
      title: 'Estrela em Ascensão',
      subtitle: 'O melhor ainda está para vir dentro do vidro.',
      tagline: `${totalWins} vitórias registadas em ${periodLabel}.`,
      icon: 'trending_up',
      accent: 'primary',
      extraBadges: baseBadges.length > 0 ? baseBadges : ['Pronto para o próximo'],
    };
  };

  return {
    player: basePlayer,
    mode,
    periodValue,
    periodLabel,
    totalTournaments,
    totalMatches,
    totalWins,
    totalLosses,
    winRate,
    pointsScored,
    pointsConceded,
    pointsDiff: pointsScored - pointsConceded,
    avgScoredPerGame: totalMatches > 0 ? Math.round((pointsScored / totalMatches) * 10) / 10 : 0,
    avgConcededPerGame: totalMatches > 0 ? Math.round((pointsConceded / totalMatches) * 10) / 10 : 0,
    placements,
    podiums,
    podiumRate,
    avgPosition: myRanking?.avgPosition ?? null,
    eloStart,
    eloEnd,
    eloPeak,
    eloDelta: eloEnd - eloStart,
    eloPosition,
    totalActivePlayers: activeRankEntries.length,
    matchPointsDelta: myRanking?.matchPointsDelta || 0,
    placementPointsTotal: myRanking?.placementPointsTotal || 0,
    rankHistory,
    mostPlayedPartner,
    bestPartner,
    biggestVictim,
    biggestNemesis,
    mostFacedOpponent,
    maxWinStreak,
    maxLossStreak,
    closeGamesCount,
    closeGamesWon,
    closestMatch,
    biggestWin,
    worstLoss,
    favoriteLocation,
    favoriteDayOfWeek: favoriteDayEntry,
    archetype: buildArchetype(),
  };
};

export const buildRecapShareText = (recap: PlayerRecapData): string => {
  const displayName = recap.player.nickname || recap.player.name;
  let text = `🎾 *PADEL RECAP — ${recap.periodLabel.toUpperCase()}*\n`;
  text += `👤 *${displayName}*\n`;
  text += `🏅 Título: *${recap.archetype.title}*\n\n`;
  text += `📊 *Números:*\n`;
  text += `• ${recap.totalTournaments} torneios | ${recap.totalMatches} jogos\n`;
  text += `• ${recap.totalWins}V / ${recap.totalLosses}D (${recap.winRate}% WR)\n`;
  text += `• Pódios: ${recap.podiums} (1.º:${recap.placements[1]} | 2.º:${recap.placements[2]} | 3.º:${recap.placements[3]})\n`;
  text += `• Ranking: ${recap.eloEnd} pts (${recap.eloDelta >= 0 ? '+' : ''}${recap.eloDelta})\n`;

  if (recap.bestPartner) {
    text += `\n🤝 Melhor dupla: *${recap.bestPartner.player.nickname || recap.bestPartner.player.name.split(' ')[0]}* (${recap.bestPartner.winRate}% WR)`;
  }
  if (recap.biggestVictim && recap.biggestVictim.balance > 0) {
    text += `\n😎 Freguês oficial: *${recap.biggestVictim.player.nickname || recap.biggestVictim.player.name.split(' ')[0]}* (+${recap.biggestVictim.balance})`;
  }
  if (recap.biggestNemesis && recap.biggestNemesis.balance < 0) {
    text += `\n😰 Pesadelo: *${recap.biggestNemesis.player.nickname || recap.biggestNemesis.player.name.split(' ')[0]}* (${recap.biggestNemesis.balance})`;
  }
  if (recap.maxWinStreak > 0) {
    text += `\n🔥 Maior série: *${recap.maxWinStreak} vitórias seguidas*`;
  }
  text += `\n\n🚀 _Padel Pro Manager_`;
  return text;
};
