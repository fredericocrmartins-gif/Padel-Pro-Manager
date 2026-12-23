
import React, { useMemo } from 'react';
import { Screen, Tournament, Match, Player, Location } from '../types';
import { renderGlobalAvatar } from './ProfileScreen';
import {
  getTournamentStandings,
  getTournamentHighlights,
  countEmptyMatches,
  isValidMatch,
  TournamentPointEntry,
} from '../utils';

interface HistoryDetailProps {
  setScreen: (screen: Screen) => void;
  tournament: Tournament;
  locations: Location[];
  players: Player[];
  pointLedger?: TournamentPointEntry[];
  onDeleteTournament?: (id: string) => void;
  onCleanEmptyMatches?: (tournamentId: string) => void;
}

export const HistoryDetailScreen: React.FC<HistoryDetailProps> = ({
  setScreen,
  tournament,
  locations,
  players,
  pointLedger = [],
  onDeleteTournament,
  onCleanEmptyMatches,
}) => {
  const matches = tournament.matches || [];
  const emptyCount = countEmptyMatches(matches);
  const loc = locations.find(l => l.id === tournament.locationId);

  // Encontrar os objetos de jogador completos para os IDs confirmados
  const confirmedPlayers = useMemo(() => {
    return tournament.confirmedPlayerIds
      .map(id => players.find(p => p.id === id))
      .filter((p): p is Player => p !== undefined);
  }, [tournament.confirmedPlayerIds, players]);

  const standings = useMemo(() => {
    return getTournamentStandings(matches, players);
  }, [matches, players]);

  const highlights = useMemo(() => getTournamentHighlights(matches), [matches]);

  const rounds = Array.from(new Set(matches.map(m => m.round))).sort((a: number, b: number) => a - b);

  const handleShare = async () => {
    if (!loc || standings.length === 0) return;

    const winner = standings[0];
    const dateStr = new Date(tournament.date).toLocaleDateString('pt-PT');
    
    let shareText = `🏆 *RESULTADOS PADEL PRO*\n\n`;
    shareText += `📍 ${loc.name}\n`;
    shareText += `📅 ${dateStr}\n\n`;
    shareText += `🥇 *VENCEDORES:* ${winner.teamName}\n`;
    shareText += `📊 (${winner.wins} Vitórias | Saldo ${winner.pointsDiff})\n\n`;
    
    shareText += `--- CLASSIFICAÇÃO ---\n`;
    standings.forEach((team, idx) => {
        shareText += `${idx + 1}º ${team.teamName} (${team.wins}V/${team.gamesPlayed - team.wins}D | +${team.placementPoints} pts)\n`;
    });

    shareText += `\n--- JOGOS ---\n`;
    rounds.forEach(r => {
        shareText += `\n*RONDA ${r}*\n`;
        matches.filter(m => m.round === r).forEach(m => {
            const t1 = m.team1.map(p => p.nickname || p.name.split(' ')[0]).join('/');
            const t2 = m.team2.map(p => p.nickname || p.name.split(' ')[0]).join('/');
            shareText += `• ${t1} ${m.score1}-${m.score2} ${t2}\n`;
        });
    });

    try {
        if (navigator.share) {
            await navigator.share({
                title: 'Resultados Padel',
                text: shareText
            });
        } else {
            await navigator.clipboard.writeText(shareText);
            alert('Resultados copiados para o clipboard!');
        }
    } catch (err) {
        console.error('Erro ao partilhar:', err);
    }
  };

  return (
    <div className="flex-1 flex flex-col gap-6 p-4 pb-32 animate-fade-in bg-background-dark min-h-screen">
        <header className="flex items-center justify-between py-2">
            <button 
              onClick={() => setScreen(Screen.TOURNAMENT_HISTORY)} 
              className="size-11 rounded-full flex items-center justify-center bg-white/5 border border-white/10 hover:bg-white/10 transition-colors"
            >
              <span className="material-symbols-outlined text-white">arrow_back</span>
            </button>
            <div className="flex flex-col items-center">
              <span className="text-[10px] font-black text-primary uppercase tracking-[0.2em]">{new Date(tournament.date).toLocaleDateString('pt-PT', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
              <h2 className="text-lg font-black text-white truncate max-w-[200px]">{loc?.name}</h2>
            </div>
            <button 
              onClick={() => onDeleteTournament?.(tournament.id)}
              className="size-11 rounded-full flex items-center justify-center bg-red-500/10 text-red-500 border border-red-500/20 hover:bg-red-500 hover:text-white transition-colors"
            >
              <span className="material-symbols-outlined">delete</span>
            </button>
        </header>

        {/* Lista de Jogadores Confirmados (Grelha 2x4) */}
        <section className="flex flex-col gap-3 bg-card-dark/30 p-4 rounded-3xl border border-white/5">
             <h3 className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] px-1">Convocados ({confirmedPlayers.length})</h3>
             <div className="grid grid-cols-4 gap-y-4 gap-x-2">
                {confirmedPlayers.map(p => (
                    <div key={p.id} className="flex flex-col items-center gap-1.5 shrink-0">
                        {renderGlobalAvatar(p, 'size-11')}
                        <span className="text-[8px] font-bold text-gray-400 truncate w-full text-center uppercase tracking-tighter">
                            {p.nickname || p.name.split(' ')[0]}
                        </span>
                    </div>
                ))}
                {Array.from({ length: Math.max(0, 8 - confirmedPlayers.length) }).map((_, i) => (
                    <div key={`empty-${i}`} className="flex flex-col items-center gap-1.5 opacity-20">
                        <div className="size-11 rounded-full border-2 border-dashed border-white/20"></div>
                        <div className="h-2 w-8 bg-white/10 rounded"></div>
                    </div>
                ))}
             </div>
        </section>

        {standings.length > 0 && (
            <section className="bg-gradient-to-br from-primary/30 to-card-dark rounded-[2.5rem] p-6 border border-primary/20 shadow-2xl relative overflow-hidden">
                <div className="absolute -right-6 -top-6 size-32 bg-primary/10 blur-3xl rounded-full"></div>
                <div className="flex flex-col items-center gap-4 relative z-10">
                    <div className="flex flex-col items-center gap-2">
                        <span className="material-symbols-outlined text-primary text-5xl drop-shadow-[0_0_15px_rgba(96,122,251,0.5)]">emoji_events</span>
                        <div className="text-center">
                            <p className="text-[10px] font-black text-primary uppercase tracking-[0.3em] mb-1">Grande Vencedor</p>
                            <h3 className="text-2xl font-black text-white leading-tight">{standings[0].teamName}</h3>
                        </div>
                    </div>

                    {/* Imagens dos Vencedores */}
                    <div className="flex -space-x-3 mb-2">
                        {standings[0].players.map(p => (
                            <div key={p.id} className="ring-4 ring-card-dark rounded-full">
                                {renderGlobalAvatar(p, 'size-16')}
                            </div>
                        ))}
                    </div>

                    <div className="flex gap-4 w-full justify-center">
                        <div className="flex flex-col items-center bg-black/20 px-4 py-2 rounded-2xl border border-white/5 min-w-[80px] tabular-nums">
                            <span className="text-lg font-black text-white">{standings[0].wins}</span>
                            <span className="text-[8px] font-bold text-gray-500 uppercase">Vitórias</span>
                        </div>
                        <div className="flex flex-col items-center bg-black/20 px-4 py-2 rounded-2xl border border-white/5 min-w-[80px] tabular-nums">
                            <span className="text-lg font-black text-primary">+{standings[0].pointsDiff}</span>
                            <span className="text-[8px] font-bold text-gray-500 uppercase">Saldo</span>
                        </div>
                        <div className="flex flex-col items-center bg-black/20 px-4 py-2 rounded-2xl border border-white/5 min-w-[80px] tabular-nums">
                            <span className="text-lg font-black text-amber-400">+{standings[0].placementPoints}</span>
                            <span className="text-[8px] font-bold text-gray-500 uppercase">Bónus</span>
                        </div>
                    </div>
                </div>
            </section>
        )}

        {highlights.totalMatches > 0 && (
          <section className="grid grid-cols-3 gap-2.5 tabular-nums">
            <div className="bg-card-dark rounded-2xl p-3 border border-white/5 text-center">
              <p className="text-[10px] text-gray-400">Pontos</p>
              <p className="text-base font-black text-white mt-0.5">{highlights.totalPoints}</p>
              <p className="text-[9px] text-gray-500">{highlights.avgPointsPerMatch}/jogo</p>
            </div>
            <div className="bg-card-dark rounded-2xl p-3 border border-white/5 text-center">
              <p className="text-[10px] text-gray-400">+ Renhido</p>
              <p className="text-base font-black text-emerald-400 mt-0.5">
                {highlights.closestMatch ? `${highlights.closestMatch.score1}-${highlights.closestMatch.score2}` : '—'}
              </p>
              <p className="text-[9px] text-gray-500">
                {highlights.closestMatch ? `Ronda ${highlights.closestMatch.round}` : ''}
              </p>
            </div>
            <div className="bg-card-dark rounded-2xl p-3 border border-white/5 text-center">
              <p className="text-[10px] text-gray-400">+ Desequil.</p>
              <p className="text-base font-black text-rose-400 mt-0.5">
                {highlights.biggestBlowout ? `${highlights.biggestBlowout.score1}-${highlights.biggestBlowout.score2}` : '—'}
              </p>
              <p className="text-[9px] text-gray-500">
                {highlights.biggestBlowout ? `Ronda ${highlights.biggestBlowout.round}` : ''}
              </p>
            </div>
          </section>
        )}

        {emptyCount > 0 && (
          <section className="bg-amber-400/10 border border-amber-400/25 rounded-3xl p-4 flex flex-col gap-3">
            <div className="flex items-start gap-2.5 text-xs text-amber-200">
              <span className="material-symbols-outlined text-amber-400 text-[18px] shrink-0 mt-0.5">info</span>
              <p className="tabular-nums">
                Este torneio tem <strong>{emptyCount}</strong> jogo{emptyCount > 1 ? 's' : ''} com resultado <strong>0–0</strong>, já ignorado{emptyCount > 1 ? 's' : ''} automaticamente nas estatísticas e rankings.
              </p>
            </div>
            {onCleanEmptyMatches && (
              <button
                type="button"
                onClick={() => onCleanEmptyMatches(tournament.id)}
                className="w-full py-2.5 rounded-2xl bg-amber-400/20 border border-amber-400/35 text-amber-200 text-xs font-black flex items-center justify-center gap-2 active:scale-95 transition-transform"
              >
                <span className="material-symbols-outlined text-[16px]">cleaning_services</span>
                Limpar Rondas Vazias (0–0)
              </button>
            )}
          </section>
        )}

        <div className="space-y-8">
            {rounds.map(round => (
                <div key={round} className="space-y-4">
                    <div className="flex items-center gap-4 px-2">
                        <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Ronda {round}</span>
                        <div className="h-px flex-1 bg-white/5"></div>
                    </div>
                    <div className="flex flex-col gap-4">
                        {matches.filter(m => m.round === round).map(match => {
                            const team1Wins = match.score1 > match.score2;
                            const team2Wins = match.score2 > match.score1;
                            const emptyMatch = !isValidMatch(match);
                            
                            return (
                                <div key={match.id} className={`bg-card-dark rounded-3xl border p-5 shadow-lg flex flex-col gap-4 relative overflow-hidden group ${emptyMatch ? 'border-amber-400/30 opacity-65' : 'border-white/5'}`}>
                                    <div className="flex items-center justify-between text-[9px] font-bold text-gray-600 uppercase tracking-widest border-b border-white/5 pb-3">
                                        <span>Campo {match.court}</span>
                                        <span className={emptyMatch ? 'text-amber-400' : 'text-primary'}>
                                          {emptyMatch ? '0–0 · Ignorado' : 'Finalizado'}
                                        </span>
                                    </div>

                                    <div className="flex items-center justify-between gap-2">
                                        <div className={`flex flex-col items-center gap-2 flex-1 transition-all duration-500 ${team2Wins ? 'opacity-40 grayscale' : 'scale-105'}`}>
                                            <div className="flex -space-x-2">
                                                {match.team1.map(p => {
                                                  const latest = players.find(pl => pl.id === p.id) || p;
                                                  return <div key={p.id}>{renderGlobalAvatar(latest, 'size-8')}</div>;
                                                })}
                                            </div>
                                            <span className={`text-[9px] font-black text-center leading-tight ${team1Wins ? 'text-primary' : 'text-white'}`}>
                                                {match.team1.map(p => p.nickname || p.name.split(' ')[0]).join('/')}
                                            </span>
                                        </div>

                                        <div className="flex items-center gap-3 bg-background-dark/50 px-4 py-2 rounded-2xl border border-white/5">
                                            <span className={`text-2xl font-black ${team1Wins ? 'text-primary' : 'text-gray-600'}`}>{match.score1}</span>
                                            <span className="text-gray-800 font-black">-</span>
                                            <span className={`text-2xl font-black ${team2Wins ? 'text-primary' : 'text-gray-600'}`}>{match.score2}</span>
                                        </div>

                                        <div className={`flex flex-col items-center gap-2 flex-1 transition-all duration-500 ${team1Wins ? 'opacity-40 grayscale' : 'scale-105'}`}>
                                            <div className="flex -space-x-2">
                                                {match.team2.map(p => {
                                                  const latest = players.find(pl => pl.id === p.id) || p;
                                                  return <div key={p.id}>{renderGlobalAvatar(latest, 'size-8')}</div>;
                                                })}
                                            </div>
                                            <span className={`text-[9px] font-black text-center leading-tight ${team2Wins ? 'text-primary' : 'text-white'}`}>
                                                {match.team2.map(p => p.nickname || p.name.split(' ')[0]).join('/')}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            ))}
        </div>

        {/* Tabela de Classificação Final */}
        {standings.length > 0 && (
            <section className="bg-card-dark rounded-[2rem] border border-white/5 p-5 shadow-xl mt-2 tabular-nums">
                <h3 className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] mb-5 px-1">Classificação Final</h3>
                <div className="flex flex-col gap-3">
                    {/* Cabeçalho da Tabela */}
                    <div className="grid grid-cols-[28px_1fr_24px_24px_34px_36px] gap-1.5 px-2 mb-1 opacity-70 text-[8px] font-black uppercase tracking-widest text-center text-gray-400">
                        <span>Pos</span>
                        <span className="text-left">Equipa</span>
                        <span>V</span>
                        <span>D</span>
                        <span>Sal</span>
                        <span className="text-amber-400">Pts</span>
                    </div>
                    
                    {standings.map((team, idx) => {
                        const losses = team.gamesPlayed - team.wins;
                        let medal = null;
                        if (idx === 0) medal = '🥇';
                        else if (idx === 1) medal = '🥈';
                        else if (idx === 2) medal = '🥉';

                        return (
                            <div key={team.id} className="grid grid-cols-[28px_1fr_24px_24px_34px_36px] gap-1.5 items-center bg-white/5 rounded-xl p-2 border border-white/5 relative overflow-hidden">
                                {/* Posição / Medalha */}
                                <div className="flex items-center justify-center text-sm">
                                    {medal ? <span className="text-lg filter drop-shadow-md">{medal}</span> : <span className="text-[10px] font-black text-gray-500">{idx + 1}º</span>}
                                </div>

                                {/* Equipa (Avatares + Nomes) */}
                                <div className="flex items-center gap-1.5 overflow-hidden">
                                    <div className="flex -space-x-2 shrink-0">
                                        {team.players.map(p => (
                                            <div key={p.id}>{renderGlobalAvatar(p, 'size-6')}</div>
                                        ))}
                                    </div>
                                    <span className={`text-[9px] font-black truncate leading-tight ${idx === 0 ? 'text-white' : 'text-gray-300'}`}>
                                        {team.teamName}
                                    </span>
                                </div>

                                {/* Vitórias */}
                                <div className="text-center text-[10px] font-black text-emerald-400">{team.wins}</div>

                                {/* Derrotas */}
                                <div className="text-center text-[10px] font-black text-red-400">{losses}</div>

                                {/* Saldo */}
                                <div className={`text-center text-[10px] font-black ${team.pointsDiff > 0 ? 'text-primary' : team.pointsDiff < 0 ? 'text-gray-500' : 'text-white'}`}>
                                    {team.pointsDiff > 0 ? '+' : ''}{team.pointsDiff}
                                </div>

                                {/* Bónus de Lugar */}
                                <div className={`text-center text-[10px] font-black ${team.placementPoints > 0 ? 'text-amber-400' : 'text-gray-500'}`}>
                                    +{team.placementPoints}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </section>
        )}

        {pointLedger.length > 0 && (
          <section className="bg-card-dark rounded-[2rem] border border-white/5 p-5 shadow-xl space-y-3 tabular-nums">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Extrato de Pontos</h3>
              <span className="text-[10px] text-gray-500">Antes → Depois</span>
            </div>
            <div className="divide-y divide-white/5">
              {pointLedger.map(entry => (
                <div key={entry.playerId} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {renderGlobalAvatar(entry.player, 'size-8')}
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">
                        {entry.player.nickname || entry.player.name}
                      </p>
                      <p className="text-[10px] text-gray-400">
                        {entry.position}º · {entry.wins}V/{entry.losses}D · Jogos {entry.matchPointsDelta >= 0 ? '+' : ''}{entry.matchPointsDelta} · Lugar +{entry.placementPoints}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className={`text-xs font-black ${entry.totalDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {entry.totalDelta >= 0 ? '+' : ''}{entry.totalDelta}
                    </p>
                    <p className="text-[10px] text-gray-500">
                      {entry.pointsBefore} → {entry.pointsAfter}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Botão de Partilha no Final */}
        <section className="mt-4 pb-12">
            <button 
                onClick={handleShare}
                className="w-full bg-primary text-background-dark font-black py-5 rounded-3xl shadow-xl flex items-center justify-center gap-3 active:scale-95 transition-all"
            >
                <span className="material-symbols-outlined">share</span>
                PARTILHAR RESULTADOS
            </button>
            <p className="text-center text-[9px] text-gray-600 font-bold uppercase mt-4 tracking-widest">Padel Pro Manager v1.0</p>
        </section>
    </div>
  );
};
