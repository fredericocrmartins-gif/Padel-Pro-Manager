import React, { useState, useMemo, useEffect } from 'react';
import { Player, Tournament, Location } from '../types';
import {
  RecapPeriodMode,
  getAllCivilYears,
  computeArenaData,
  ArenaRelationRow,
} from '../utils';
import { renderGlobalAvatar } from './ProfileScreen';

interface ArenaScreenProps {
  players: Player[];
  fullHistory: Tournament[];
  locations: Location[];
  onViewPlayer: (id: string) => void;
  onViewTournament: (t: Tournament) => void;
  selectedSeason: string;
  availableSeasons: string[];
  onSelectSeason: (season: string) => void;
}

type ArenaTab = 'timeline' | 'fun' | 'relations' | 'attendance';

export const ArenaScreen: React.FC<ArenaScreenProps> = ({
  players,
  fullHistory,
  locations,
  onViewPlayer,
  onViewTournament,
  selectedSeason,
  availableSeasons,
  onSelectSeason,
}) => {
  const [periodMode, setPeriodMode] = useState<RecapPeriodMode>(
    selectedSeason === 'Global' ? 'global' : 'season'
  );
  const availableYears = useMemo(() => getAllCivilYears(fullHistory), [fullHistory]);
  const [selectedYear, setSelectedYear] = useState<string>(
    () => availableYears[0] || new Date().getFullYear().toString()
  );
  const [localSeason, setLocalSeason] = useState<string>(() =>
    selectedSeason !== 'Global' ? selectedSeason : availableSeasons[0] || 'Global'
  );

  useEffect(() => {
    if (selectedSeason !== 'Global' && availableSeasons.includes(selectedSeason)) {
      setLocalSeason(selectedSeason);
    }
  }, [selectedSeason, availableSeasons]);

  const periodValue =
    periodMode === 'global'
      ? 'Global'
      : periodMode === 'season'
      ? localSeason
      : selectedYear;

  const arena = useMemo(
    () => computeArenaData(players, fullHistory, locations, periodMode, periodValue),
    [players, fullHistory, locations, periodMode, periodValue]
  );

  const [activeTab, setActiveTab] = useState<ArenaTab>('timeline');
  const [primaryPlayerId, setPrimaryPlayerId] = useState<string>('');
  const [comparePlayerId, setComparePlayerId] = useState<string>('');
  const [selectedStepIdx, setSelectedStepIdx] = useState<number | null>(null);
  const [relationMode, setRelationMode] = useState<'partners' | 'rivals'>('partners');
  const [relationPlayerId, setRelationPlayerId] = useState<string>('');
  const [ratioSort, setRatioSort] = useState<'winRate' | 'avgDiff' | 'closeWinRate' | 'podiumRate'>('winRate');

  useEffect(() => {
    if (arena.activePlayers.length === 0) return;
    const validIds = new Set(arena.activePlayers.map(p => p.player.id));
    if (!primaryPlayerId || !validIds.has(primaryPlayerId)) {
      setPrimaryPlayerId(arena.activePlayers[0].player.id);
    }
    if (comparePlayerId && !validIds.has(comparePlayerId)) {
      setComparePlayerId('');
    }
    if (!relationPlayerId || !validIds.has(relationPlayerId)) {
      setRelationPlayerId(arena.activePlayers[0].player.id);
    }
  }, [arena.activePlayers, primaryPlayerId, comparePlayerId, relationPlayerId]);

  useEffect(() => {
    setSelectedStepIdx(arena.timeline.length > 0 ? arena.timeline.length - 1 : null);
  }, [arena.timeline.length, periodMode, periodValue]);

  const activePlayerSummaries = arena.activePlayers;

  const handleModeChange = (mode: RecapPeriodMode) => {
    setPeriodMode(mode);
    if (mode === 'global') onSelectSeason('Global');
    else if (mode === 'season' && localSeason !== 'Global') onSelectSeason(localSeason);
  };

  const handleSeasonDropdown = (val: string) => {
    setLocalSeason(val);
    onSelectSeason(val);
  };

  // Dados ordenados para as listas divertidas
  const almostThere = useMemo(
    () =>
      [...activePlayerSummaries]
        .filter(p => p.runnerUps > 0 || p.closeLosses > 0)
        .sort(
          (a, b) =>
            b.runnerUps - a.runnerUps ||
            b.closeLosses - a.closeLosses ||
            a.wins - b.wins
        )
        .slice(0, 6),
    [activePlayerSummaries]
  );

  const clutchKings = useMemo(
    () =>
      [...activePlayerSummaries]
        .filter(p => p.closeGames >= 2)
        .sort(
          (a, b) =>
            b.closeWinRate - a.closeWinRate ||
            b.closeWins - a.closeWins ||
            b.closeGames - a.closeGames
        )
        .slice(0, 6),
    [activePlayerSummaries]
  );

  const winStreaks = useMemo(
    () =>
      [...activePlayerSummaries]
        .filter(p => p.maxWinStreak > 0)
        .sort((a, b) => b.maxWinStreak - a.maxWinStreak || b.winRate - a.winRate)
        .slice(0, 5),
    [activePlayerSummaries]
  );

  const lossStreaks = useMemo(
    () =>
      [...activePlayerSummaries]
        .filter(p => p.maxLossStreak > 0)
        .sort((a, b) => b.maxLossStreak - a.maxLossStreak || a.winRate - b.winRate)
        .slice(0, 5),
    [activePlayerSummaries]
  );

  const ratioRanked = useMemo(() => {
    return [...activePlayerSummaries]
      .filter(p => p.games >= 2)
      .sort((a, b) => {
        if (ratioSort === 'winRate') return b.winRate - a.winRate || b.wins - a.wins;
        if (ratioSort === 'avgDiff') return b.avgDiff - a.avgDiff || b.pointsDiff - a.pointsDiff;
        if (ratioSort === 'closeWinRate') return b.closeWinRate - a.closeWinRate || b.closeGames - a.closeGames;
        return b.podiumRate - a.podiumRate || b.podiums - a.podiums;
      });
  }, [activePlayerSummaries, ratioSort]);

  const attendanceRanked = useMemo(
    () =>
      [...activePlayerSummaries].sort(
        (a, b) =>
          b.tournaments - a.tournaments ||
          b.games - a.games ||
          b.rankingPoints - a.rankingPoints
      ),
    [activePlayerSummaries]
  );

  const maxAttendance = attendanceRanked[0]?.tournaments || 1;

  const relationRows: ArenaRelationRow[] = useMemo(() => {
    if (!relationPlayerId) return [];
    const matrix = relationMode === 'partners' ? arena.partnersMatrix : arena.rivalsMatrix;
    return matrix.get(relationPlayerId) || [];
  }, [arena, relationMode, relationPlayerId]);

  const renderBumpChart = () => {
    const steps = arena.timeline;
    if (steps.length < 1) {
      return (
        <div className="bg-card-dark rounded-3xl p-8 text-center border border-white/5">
          <span className="material-symbols-outlined text-4xl text-gray-600 mb-2">show_chart</span>
          <p className="text-sm font-bold text-gray-300">Sem torneios suficientes neste período</p>
          <p className="text-xs text-gray-500 mt-1">Altera o período para ver a evolução cronológica.</p>
        </div>
      );
    }

    const maxRank = Math.max(2, ...steps.map(s => s.totalActive));
    const width = 340;
    const height = 220;
    const padLeft = 28;
    const padRight = 14;
    const padTop = 18;
    const padBottom = 30;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const getX = (idx: number) =>
      steps.length === 1 ? padLeft + plotW / 2 : padLeft + (idx / (steps.length - 1)) * plotW;
    const getY = (pos: number) =>
      padTop + ((pos - 1) / Math.max(1, maxRank - 1)) * plotH;

    const buildPath = (pid: string) => {
      const segments: string[] = [];
      let started = false;
      steps.forEach((step, idx) => {
        const entry = step.ranks[pid];
        if (!entry) {
          started = false;
          return;
        }
        const cmd = started ? 'L' : 'M';
        segments.push(`${cmd}${getX(idx).toFixed(1)},${getY(entry.position).toFixed(1)}`);
        started = true;
      });
      return segments.join(' ');
    };

    const yTicks = Array.from(
      new Set([1, Math.ceil(maxRank / 2), maxRank].filter(n => n >= 1 && n <= maxRank))
    );

    const xTickIndices = Array.from(
      new Set([0, Math.floor((steps.length - 1) / 2), steps.length - 1])
    );

    const primarySummary = activePlayerSummaries.find(p => p.player.id === primaryPlayerId);
    const compareSummary = comparePlayerId
      ? activePlayerSummaries.find(p => p.player.id === comparePlayerId)
      : undefined;

    const activeStep =
      selectedStepIdx !== null && steps[selectedStepIdx]
        ? steps[selectedStepIdx]
        : steps[steps.length - 1];
    const primaryStepInfo = activeStep?.ranks[primaryPlayerId];
    const compareStepInfo = comparePlayerId ? activeStep?.ranks[comparePlayerId] : undefined;

    return (
      <div className="space-y-3">
        {/* Seletores de jogador */}
        <div className="grid grid-cols-2 gap-2">
          <div className="bg-card-dark rounded-2xl border border-primary/30 p-2.5">
            <label className="flex items-center gap-1.5 text-[9px] font-black text-primary uppercase tracking-wider mb-1">
              <span className="size-2 rounded-full bg-primary" />
              Jogador Principal
            </label>
            <select
              value={primaryPlayerId}
              onChange={e => setPrimaryPlayerId(e.target.value)}
              className="w-full bg-background-dark text-white text-xs font-bold rounded-xl px-2.5 py-2 border border-white/10 outline-none focus:border-primary/60"
            >
              {activePlayerSummaries.map(p => (
                <option key={p.player.id} value={p.player.id}>
                  {p.currentRank}º · {p.player.nickname || p.player.name}
                </option>
              ))}
            </select>
          </div>
          <div className="bg-card-dark rounded-2xl border border-amber-400/20 p-2.5">
            <label className="flex items-center gap-1.5 text-[9px] font-black text-amber-400 uppercase tracking-wider mb-1">
              <span className="size-2 rounded-full bg-amber-400" />
              Comparar (VS)
            </label>
            <select
              value={comparePlayerId}
              onChange={e => setComparePlayerId(e.target.value)}
              className="w-full bg-background-dark text-white text-xs font-bold rounded-xl px-2.5 py-2 border border-white/10 outline-none focus:border-amber-400/60"
            >
              <option value="">Nenhum</option>
              {activePlayerSummaries
                .filter(p => p.player.id !== primaryPlayerId)
                .map(p => (
                  <option key={p.player.id} value={p.player.id}>
                    {p.currentRank}º · {p.player.nickname || p.player.name}
                  </option>
                ))}
            </select>
          </div>
        </div>

        {/* Gráfico SVG cronológico */}
        <div className="bg-card-dark rounded-3xl p-4 border border-white/5 shadow-xl">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h3 className="text-sm font-black text-white">Evolução de Posições</h3>
              <p className="text-[10px] text-gray-400">
                1º no topo · toca num ponto para ver detalhes
              </p>
            </div>
            <span className="text-[10px] font-bold text-gray-400 tabular-nums">
              {steps.length} torneio{steps.length !== 1 ? 's' : ''}
            </span>
          </div>

          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-auto touch-manipulation select-none"
          >
            {/* Guias horizontais */}
            {yTicks.map(rank => (
              <g key={rank}>
                <line
                  x1={padLeft}
                  y1={getY(rank)}
                  x2={width - padRight}
                  y2={getY(rank)}
                  stroke="rgba(255,255,255,0.07)"
                  strokeDasharray="3 4"
                />
                <text
                  x={padLeft - 6}
                  y={getY(rank) + 3}
                  textAnchor="end"
                  className="fill-gray-500 text-[9px] font-bold tabular-nums"
                >
                  {rank}º
                </text>
              </g>
            ))}

            {/* Linha vertical do ponto selecionado */}
            {activeStep && selectedStepIdx !== null && (
              <line
                x1={getX(selectedStepIdx)}
                y1={padTop}
                x2={getX(selectedStepIdx)}
                y2={height - padBottom}
                stroke="rgba(96,122,251,0.28)"
                strokeWidth={1.5}
              />
            )}

            {/* Todos os outros jogadores em segundo plano */}
            {activePlayerSummaries.map(p => {
              const pid = p.player.id;
              if (pid === primaryPlayerId || pid === comparePlayerId) return null;
              const d = buildPath(pid);
              if (!d) return null;
              return (
                <path
                  key={pid}
                  d={d}
                  fill="none"
                  stroke="rgba(255,255,255,0.14)"
                  strokeWidth={1.25}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              );
            })}

            {/* Jogador de comparação (âmbar) */}
            {comparePlayerId && (
              <g>
                <path
                  d={buildPath(comparePlayerId)}
                  fill="none"
                  stroke="#fbbf24"
                  strokeWidth={2.25}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {steps.map((step, idx) => {
                  const info = step.ranks[comparePlayerId];
                  if (!info) return null;
                  const isSel = idx === selectedStepIdx;
                  return (
                    <circle
                      key={`c-${step.tournamentId}`}
                      cx={getX(idx)}
                      cy={getY(info.position)}
                      r={isSel ? 5.5 : 3}
                      fill={isSel ? '#fbbf24' : '#0f1323'}
                      stroke="#fbbf24"
                      strokeWidth={2}
                      onClick={() => setSelectedStepIdx(idx)}
                      className="cursor-pointer"
                    />
                  );
                })}
              </g>
            )}

            {/* Jogador principal (primary) */}
            {primaryPlayerId && (
              <g>
                <path
                  d={buildPath(primaryPlayerId)}
                  fill="none"
                  stroke="#607AFB"
                  strokeWidth={3}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {steps.map((step, idx) => {
                  const info = step.ranks[primaryPlayerId];
                  if (!info) return null;
                  const isSel = idx === selectedStepIdx;
                  return (
                    <g
                      key={`p-${step.tournamentId}`}
                      onClick={() => setSelectedStepIdx(idx)}
                      className="cursor-pointer"
                    >
                      <circle
                        cx={getX(idx)}
                        cy={getY(info.position)}
                        r={12}
                        fill="transparent"
                      />
                      <circle
                        cx={getX(idx)}
                        cy={getY(info.position)}
                        r={isSel ? 6 : 3.5}
                        fill={isSel ? '#607AFB' : '#0f1323'}
                        stroke="#607AFB"
                        strokeWidth={2.2}
                      />
                    </g>
                  );
                })}
              </g>
            )}

            {/* Labels do eixo X */}
            {xTickIndices.map(idx => (
              <text
                key={`x-${idx}`}
                x={getX(idx)}
                y={height - 10}
                textAnchor={idx === 0 ? 'start' : idx === steps.length - 1 ? 'end' : 'middle'}
                className="fill-gray-500 text-[9px] font-bold"
              >
                {steps[idx].shortDate}
              </text>
            ))}
          </svg>

          {/* Slider rápido para percorrer torneios no mobile */}
          {steps.length > 1 && (
            <div className="mt-1 px-1">
              <input
                type="range"
                min={0}
                max={steps.length - 1}
                value={selectedStepIdx ?? steps.length - 1}
                onChange={e => setSelectedStepIdx(Number(e.target.value))}
                className="w-full accent-primary h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer"
              />
            </div>
          )}

          {/* Tooltip card do ponto ativo */}
          {activeStep && (
            <div className="mt-3 bg-background-dark/80 border border-white/10 rounded-2xl p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[10px] font-black text-primary uppercase tracking-wider">
                    {activeStep.shortDate} · {activeStep.locationName}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const t = fullHistory.find(item => item.id === activeStep.tournamentId);
                    if (t) onViewTournament(t);
                  }}
                  className="text-[10px] font-bold text-gray-300 hover:text-white whitespace-nowrap flex items-center gap-0.5 min-h-[28px]"
                >
                  Ver torneio
                  <span className="material-symbols-outlined text-[14px]">chevron_right</span>
                </button>
              </div>

              <div className="space-y-1.5 tabular-nums">
                {primarySummary && primaryStepInfo ? (
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="size-2 rounded-full bg-primary shrink-0" />
                      <span className="font-bold text-white truncate">
                        {primarySummary.player.nickname || primarySummary.player.name}
                      </span>
                      {primaryStepInfo.tournamentPos > 0 && (
                        <span className="text-[10px] text-gray-400">
                          (ficou {primaryStepInfo.tournamentPos}º)
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-black text-white">
                        {primaryStepInfo.position}º/{activeStep.totalActive}
                      </span>
                      <span className="text-[10px] text-gray-400">
                        {primaryStepInfo.points} pts
                      </span>
                      {primaryStepInfo.delta !== 0 && (
                        <span
                          className={`text-[10px] font-black ${
                            primaryStepInfo.delta > 0 ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {primaryStepInfo.delta > 0 ? '+' : ''}
                          {primaryStepInfo.delta}
                        </span>
                      )}
                    </div>
                  </div>
                ) : primarySummary ? (
                  <p className="text-[11px] text-gray-500">
                    {primarySummary.player.nickname || primarySummary.player.name} ainda não tinha entrado no ranking.
                  </p>
                ) : null}

                {compareSummary && compareStepInfo ? (
                  <div className="flex items-center justify-between gap-2 text-xs pt-1 border-t border-white/5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="size-2 rounded-full bg-amber-400 shrink-0" />
                      <span className="font-bold text-white truncate">
                        {compareSummary.player.nickname || compareSummary.player.name}
                      </span>
                      {compareStepInfo.tournamentPos > 0 && (
                        <span className="text-[10px] text-gray-400">
                          (ficou {compareStepInfo.tournamentPos}º)
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-black text-amber-300">
                        {compareStepInfo.position}º/{activeStep.totalActive}
                      </span>
                      <span className="text-[10px] text-gray-400">
                        {compareStepInfo.points} pts
                      </span>
                      {compareStepInfo.delta !== 0 && (
                        <span
                          className={`text-[10px] font-black ${
                            compareStepInfo.delta > 0 ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {compareStepInfo.delta > 0 ? '+' : ''}
                          {compareStepInfo.delta}
                        </span>
                      )}
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          )}
        </div>

        {/* Resumo compacto do jogador selecionado */}
        {primarySummary && (
          <div className="bg-card-dark rounded-3xl p-4 border border-white/5 space-y-3">
            <button
              type="button"
              onClick={() => onViewPlayer(primarySummary.player.id)}
              className="w-full flex items-center justify-between text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                {renderGlobalAvatar(primarySummary.player, 'size-11')}
                <div className="min-w-0">
                  <p className="text-sm font-black text-white truncate">
                    {primarySummary.player.name} {primarySummary.player.lastName || ''}
                  </p>
                  <p className="text-[10px] text-gray-400 tabular-nums">
                    Atual: {primarySummary.currentRank}º lugar · {primarySummary.rankingPoints} pts ({primarySummary.eloDelta >= 0 ? '+' : ''}{primarySummary.eloDelta})
                  </p>
                </div>
              </div>
              <span className="material-symbols-outlined text-gray-500">chevron_right</span>
            </button>

            <div className="grid grid-cols-4 gap-2 text-center tabular-nums pt-2 border-t border-white/5">
              <div>
                <p className="text-[10px] text-gray-400">Jogos Δ</p>
                <p className={`text-sm font-black ${primarySummary.matchPointsDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {primarySummary.matchPointsDelta >= 0 ? '+' : ''}{primarySummary.matchPointsDelta}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-gray-400">Bónus</p>
                <p className="text-sm font-black text-amber-400">+{primarySummary.placementPointsTotal}</p>
              </div>
              <div>
                <p className="text-[10px] text-gray-400">Pódios</p>
                <p className="text-sm font-black text-white">{primarySummary.podiums}</p>
              </div>
              <div>
                <p className="text-[10px] text-gray-400">% WR</p>
                <p className="text-sm font-black text-primary">{primarySummary.winRate}%</p>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-4 px-4 pt-10 pb-28 animate-fade-in min-h-screen">
      {/* Cabeçalho */}
      <header className="space-y-3">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-black text-primary uppercase tracking-[0.2em]">
              Estatísticas Interativas
            </p>
            <h1 className="text-3xl font-black text-white leading-tight">Arena</h1>
          </div>
          <div className="text-right tabular-nums">
            <p className="text-xs font-black text-white">{arena.totalTournaments} torn.</p>
            <p className="text-[10px] text-gray-400">{arena.totalMatches} jogos válidos</p>
          </div>
        </div>

        {/* Filtro de Período: Época | Ano Civil | Global */}
        <div className="flex items-center gap-2">
          <div className="flex bg-card-dark rounded-2xl p-1 border border-white/5 flex-1">
            {[
              { id: 'season' as const, label: 'Época' },
              { id: 'civil_year' as const, label: 'Ano' },
              { id: 'global' as const, label: 'Global' },
            ].map(item => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleModeChange(item.id)}
                className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all whitespace-nowrap min-h-[38px] ${
                  periodMode === item.id
                    ? 'bg-primary text-background-dark shadow-md'
                    : 'text-gray-400'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {periodMode === 'season' && (
            <div className="relative shrink-0">
              <select
                value={localSeason}
                onChange={e => handleSeasonDropdown(e.target.value)}
                className="bg-card-dark border border-white/10 text-xs font-bold text-primary rounded-2xl pl-3 pr-7 py-2.5 appearance-none outline-none min-h-[46px]"
              >
                {availableSeasons.map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <span className="material-symbols-outlined absolute right-2 top-1/2 -translate-y-1/2 text-[14px] text-gray-500 pointer-events-none">expand_more</span>
            </div>
          )}

          {periodMode === 'civil_year' && (
            <div className="relative shrink-0">
              <select
                value={selectedYear}
                onChange={e => setSelectedYear(e.target.value)}
                className="bg-card-dark border border-white/10 text-xs font-bold text-primary rounded-2xl pl-3 pr-7 py-2.5 appearance-none outline-none min-h-[46px]"
              >
                {availableYears.map(y => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
              <span className="material-symbols-outlined absolute right-2 top-1/2 -translate-y-1/2 text-[14px] text-gray-500 pointer-events-none">expand_more</span>
            </div>
          )}
        </div>

        {arena.ignoredEmptyMatches > 0 && (
          <div className="flex items-center gap-2 bg-amber-400/10 border border-amber-400/20 rounded-2xl px-3 py-2 text-[11px] text-amber-200">
            <span className="material-symbols-outlined text-[16px] text-amber-400 shrink-0">info</span>
            <span className="tabular-nums">
              {arena.ignoredEmptyMatches} jogo{arena.ignoredEmptyMatches !== 1 ? 's' : ''} 0–0 ignorado{arena.ignoredEmptyMatches !== 1 ? 's' : ''} automaticamente.
            </span>
          </div>
        )}

        {/* Sub-separadores */}
        <div className="flex bg-card-dark rounded-2xl p-1 border border-white/5 gap-1">
          {[
            { id: 'timeline' as const, label: 'Evolução' },
            { id: 'fun' as const, label: 'Curios.' },
            { id: 'relations' as const, label: 'Relações' },
            { id: 'attendance' as const, label: 'Assid.' },
          ].map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 py-2.5 text-[11px] font-black rounded-xl transition-all whitespace-nowrap min-h-[40px] ${
                activeTab === tab.id
                  ? 'bg-white/10 text-white border border-white/10'
                  : 'text-gray-500'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      {/* ABA: EVOLUÇÃO */}
      {activeTab === 'timeline' && renderBumpChart()}

      {/* ABA: CURIOSIDADES */}
      {activeTab === 'fun' && (
        <div className="space-y-4">
          {/* Quase Lá */}
          <section className="bg-card-dark rounded-3xl p-4 border border-white/5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-white">Quase Lá</h3>
                <p className="text-[10px] text-gray-400">Mais 2.º lugares e derrotas por ≤2 pontos</p>
              </div>
              <span className="material-symbols-outlined text-amber-400">sentiment_dissatisfied</span>
            </div>
            {almostThere.length === 0 ? (
              <p className="text-xs text-gray-500">Sem dados neste período.</p>
            ) : (
              <div className="space-y-2.5">
                {almostThere.map(item => (
                  <button
                    key={item.player.id}
                    type="button"
                    onClick={() => onViewPlayer(item.player.id)}
                    className="w-full flex items-center justify-between gap-2 text-left py-1 active:opacity-75 min-h-[44px]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {renderGlobalAvatar(item.player, 'size-9')}
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white truncate">
                          {item.player.nickname || item.player.name}
                        </p>
                        <p className="text-[10px] text-gray-400 tabular-nums">
                          {item.runnerUps}× 2.º lugar · {item.closeLosses} derr. curtas
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0 tabular-nums">
                      <span className="text-sm font-black text-amber-400">{item.runnerUps}</span>
                      <span className="text-[10px] text-gray-500 ml-1">pratas</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Reis do Suspense */}
          <section className="bg-card-dark rounded-3xl p-4 border border-white/5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-white">Reis do Suspense</h3>
                <p className="text-[10px] text-gray-400">Melhor aproveitamento em jogos ≤2 pts (mín. 2)</p>
              </div>
              <span className="material-symbols-outlined text-emerald-400">bolt</span>
            </div>
            {clutchKings.length === 0 ? (
              <p className="text-xs text-gray-500">Sem jogos decididos por ≤2 pontos.</p>
            ) : (
              <div className="space-y-2.5">
                {clutchKings.map(item => (
                  <button
                    key={item.player.id}
                    type="button"
                    onClick={() => onViewPlayer(item.player.id)}
                    className="w-full space-y-1 text-left py-1 active:opacity-75"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {renderGlobalAvatar(item.player, 'size-8')}
                        <span className="text-xs font-bold text-white truncate">
                          {item.player.nickname || item.player.name}
                        </span>
                      </div>
                      <span className="text-xs font-black text-emerald-400 tabular-nums shrink-0">
                        {item.closeWinRate}% ({item.closeWins}/{item.closeGames})
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-400 rounded-full"
                        style={{ width: `${item.closeWinRate}%` }}
                      />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Maiores Goleadas */}
          <section className="bg-card-dark rounded-3xl p-4 border border-white/5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-white">Maiores Goleadas</h3>
                <p className="text-[10px] text-gray-400">Vitórias com maior diferença de pontos</p>
              </div>
              <span className="material-symbols-outlined text-rose-400">local_fire_department</span>
            </div>
            {arena.biggestBlowouts.length === 0 ? (
              <p className="text-xs text-gray-500">Sem jogos registados neste período.</p>
            ) : (
              <div className="divide-y divide-white/5">
                {arena.biggestBlowouts.slice(0, 5).map(match => (
                  <button
                    key={match.matchId}
                    type="button"
                    onClick={() => {
                      const t = fullHistory.find(item => item.id === match.tournamentId);
                      if (t) onViewTournament(t);
                    }}
                    className="w-full py-2.5 flex items-center justify-between gap-2 text-left active:opacity-75"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-white truncate">
                        {match.winners.map(p => p.nickname || p.name.split(' ')[0]).join(' / ')}
                      </p>
                      <p className="text-[10px] text-gray-400 truncate">
                        vs {match.losers.map(p => p.nickname || p.name.split(' ')[0]).join(' / ')} · {match.locationName}
                      </p>
                    </div>
                    <div className="text-right shrink-0 tabular-nums">
                      <p className="text-sm font-black text-rose-400">
                        {match.scoreWin}-{match.scoreLose}
                      </p>
                      <p className="text-[9px] text-gray-500">+{match.diff} pts</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Sequências (Vitórias / Derrotas) */}
          <div className="grid grid-cols-1 gap-3">
            <section className="bg-card-dark rounded-3xl p-4 border border-white/5 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-white">Maiores Sequências de Vitórias</h3>
                <span className="material-symbols-outlined text-primary text-[20px]">trending_up</span>
              </div>
              {winStreaks.map(item => (
                <div key={item.player.id} className="flex items-center justify-between gap-2 py-1">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {renderGlobalAvatar(item.player, 'size-8')}
                    <span className="text-xs font-bold text-white truncate">
                      {item.player.nickname || item.player.name}
                    </span>
                  </div>
                  <span className="text-xs font-black text-primary tabular-nums">{item.maxWinStreak} V seguidas</span>
                </div>
              ))}
            </section>

            <section className="bg-card-dark rounded-3xl p-4 border border-white/5 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-white">Piores Sequências</h3>
                <span className="material-symbols-outlined text-rose-400 text-[20px]">trending_down</span>
              </div>
              {lossStreaks.map(item => (
                <div key={item.player.id} className="flex items-center justify-between gap-2 py-1">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {renderGlobalAvatar(item.player, 'size-8')}
                    <span className="text-xs font-bold text-white truncate">
                      {item.player.nickname || item.player.name}
                    </span>
                  </div>
                  <span className="text-xs font-black text-rose-400 tabular-nums">{item.maxLossStreak} D seguidas</span>
                </div>
              ))}
            </section>
          </div>

          {/* Tabela de Rácios & Eficiência */}
          <section className="bg-card-dark rounded-3xl p-4 border border-white/5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-black text-white">Rácios & Eficiência</h3>
              <span className="text-[10px] text-gray-500">mín. 2 jogos</span>
            </div>
            <div className="flex gap-1.5 overflow-x-auto hide-scrollbar pb-1">
              {[
                { id: 'winRate' as const, label: '% WR' },
                { id: 'avgDiff' as const, label: 'Saldo/J' },
                { id: 'closeWinRate' as const, label: 'Suspense' },
                { id: 'podiumRate' as const, label: '% Pódio' },
              ].map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRatioSort(opt.id)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap border transition-all min-h-[34px] ${
                    ratioSort === opt.id
                      ? 'bg-primary text-background-dark border-primary'
                      : 'bg-white/5 text-gray-400 border-white/5'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <div className="divide-y divide-white/5 tabular-nums">
              {ratioRanked.slice(0, 10).map((item, idx) => (
                <button
                  key={item.player.id}
                  type="button"
                  onClick={() => onViewPlayer(item.player.id)}
                  className="w-full py-2.5 flex items-center justify-between gap-2 text-left active:opacity-75"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[10px] font-black text-gray-500 w-5">{idx + 1}º</span>
                    {renderGlobalAvatar(item.player, 'size-8')}
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">
                        {item.player.nickname || item.player.name}
                      </p>
                      <p className="text-[10px] text-gray-500">
                        PG {item.avgScored} · PS {item.avgConceded}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-black text-white">
                      {ratioSort === 'winRate' && `${item.winRate}%`}
                      {ratioSort === 'avgDiff' && `${item.avgDiff > 0 ? '+' : ''}${item.avgDiff}`}
                      {ratioSort === 'closeWinRate' && `${item.closeWinRate}%`}
                      {ratioSort === 'podiumRate' && `${item.podiumRate}%`}
                    </p>
                    <p className="text-[9px] text-gray-500">{item.games} jogos</p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ABA: RELAÇÕES (MATRIZ) */}
      {activeTab === 'relations' && (
        <div className="space-y-4">
          <div className="bg-card-dark rounded-3xl p-4 border border-white/5 space-y-3">
            <div className="flex bg-background-dark rounded-2xl p-1 border border-white/5">
              <button
                type="button"
                onClick={() => setRelationMode('partners')}
                className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all whitespace-nowrap min-h-[40px] ${
                  relationMode === 'partners'
                    ? 'bg-primary text-background-dark'
                    : 'text-gray-400'
                }`}
              >
                Com Quem (Duplas)
              </button>
              <button
                type="button"
                onClick={() => setRelationMode('rivals')}
                className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all whitespace-nowrap min-h-[40px] ${
                  relationMode === 'rivals'
                    ? 'bg-rose-500 text-white'
                    : 'text-gray-400'
                }`}
              >
                Contra Quem (Rivais)
              </button>
            </div>

            <div>
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1.5">
                Escolher Jogador
              </label>
              <select
                value={relationPlayerId}
                onChange={e => setRelationPlayerId(e.target.value)}
                className="w-full bg-background-dark text-white text-sm font-bold rounded-2xl px-3.5 py-3 border border-white/10 outline-none focus:border-primary/60"
              >
                {activePlayerSummaries.map(p => (
                  <option key={p.player.id} value={p.player.id}>
                    {p.player.name} {p.player.lastName || ''} ({p.games} jogos)
                  </option>
                ))}
              </select>
            </div>
          </div>

          <section className="bg-card-dark rounded-3xl p-4 border border-white/5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-white">
                {relationMode === 'partners' ? 'Parceiros' : 'Adversários'}
              </h3>
              <span className="text-[10px] text-gray-400 tabular-nums">
                {relationRows.length} jogador{relationRows.length !== 1 ? 'es' : ''}
              </span>
            </div>

            {relationRows.length === 0 ? (
              <p className="text-xs text-gray-500 py-4 text-center">
                Sem registos neste período.
              </p>
            ) : (
              <div className="space-y-2.5 tabular-nums">
                {relationRows.map(row => (
                  <button
                    key={row.player.id}
                    type="button"
                    onClick={() => onViewPlayer(row.player.id)}
                    className="w-full bg-background-dark/60 border border-white/5 rounded-2xl p-3 space-y-2 text-left active:bg-white/5 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {renderGlobalAvatar(row.player, 'size-9')}
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">
                            {row.player.name} {row.player.lastName || ''}
                          </p>
                          <p className="text-[10px] text-gray-400">
                            {row.games}J · {row.wins}V / {row.losses}D · Saldo {row.pointsDiff > 0 ? '+' : ''}{row.pointsDiff}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p
                          className={`text-sm font-black ${
                            row.winRate >= 50 ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {row.winRate}%
                        </p>
                        <p className="text-[9px] text-gray-500">WR</p>
                      </div>
                    </div>
                    <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          relationMode === 'partners'
                            ? 'bg-primary'
                            : row.winRate >= 50
                            ? 'bg-emerald-400'
                            : 'bg-rose-400'
                        }`}
                        style={{ width: `${row.winRate}%` }}
                      />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ABA: ASSIDUIDADE */}
      {activeTab === 'attendance' && (
        <section className="bg-card-dark rounded-3xl p-4 border border-white/5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-black text-white">Ranking de Assiduidade</h3>
              <p className="text-[10px] text-gray-400">
                Presenças em {arena.totalTournaments} torneios ({arena.periodLabel})
              </p>
            </div>
            <span className="material-symbols-outlined text-primary">calendar_month</span>
          </div>

          {attendanceRanked.length === 0 ? (
            <p className="text-xs text-gray-500 py-4 text-center">Sem presenças neste período.</p>
          ) : (
            <div className="space-y-3 tabular-nums">
              {attendanceRanked.map((item, idx) => {
                const pct =
                  arena.totalTournaments > 0
                    ? Math.round((item.tournaments / arena.totalTournaments) * 100)
                    : 0;
                const barWidth = Math.max(4, Math.round((item.tournaments / maxAttendance) * 100));
                return (
                  <button
                    key={item.player.id}
                    type="button"
                    onClick={() => onViewPlayer(item.player.id)}
                    className="w-full space-y-1.5 text-left active:opacity-75"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-[10px] font-black text-gray-500 w-5">{idx + 1}º</span>
                        {renderGlobalAvatar(item.player, 'size-8')}
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">
                            {item.player.name} {item.player.lastName || ''}
                          </p>
                          <p className="text-[10px] text-gray-400">
                            {item.games} jogos · {item.podiums} pódios
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs font-black text-white">
                          {item.tournaments} pres.
                        </p>
                        <p className="text-[9px] text-primary font-bold">{pct}%</p>
                      </div>
                    </div>
                    <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full"
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
