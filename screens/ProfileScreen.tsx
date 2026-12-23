
import React, { useMemo, useState, useEffect } from 'react';
import { Screen, Player, Tournament, Match, Location } from '../types';
import {
  calculateRankings,
  getPreviousSeason,
  getTournamentStandings,
  createEmptyPlacements,
  getPlacementBucket,
  PLACEMENT_POINTS_RULES,
  filterValidMatches,
  getLevelRingClasses,
  LEVEL_RING_LEGEND,
  TournamentPointEntry,
} from '../utils';
import { PlayerRecapModal } from '../components/PlayerRecapModal';

interface ProfileProps {
  playerId: string | null;
  players: Player[];
  history: Tournament[];
  fullHistory?: Tournament[];
  currentMatches: Match[];
  locations?: Location[];
  setScreen: (screen: Screen) => void;
  onUpdatePlayer?: (player: Player) => void;
  rankingHistory?: { date: string, points: number, level: string }[];
  pointLedger?: TournamentPointEntry[];
  onViewTournament?: (tournament: Tournament) => void;
  selectedSeason?: string;
  availableSeasons?: string[];
  onSelectSeason?: (season: string) => void;
}

type TabType = 'overview' | 'ranking' | 'relations' | 'activity';

const PRESET_COLORS = [
  'bg-blue-600', 'bg-emerald-600', 'bg-purple-600', 
  'bg-orange-600', 'bg-rose-600', 'bg-cyan-600', 
  'bg-amber-600', 'bg-indigo-600', 'bg-lime-600',
  'bg-pink-600'
];

const getColorForId = (id: string) => {
  const sum = id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return PRESET_COLORS[sum % PRESET_COLORS.length];
};

const getInitials = (player: { name: string, lastName?: string }) => {
  const first = player.name?.[0] || '';
  const last = player.lastName?.[0] || '';
  return (first + last).toUpperCase();
};

export const renderGlobalAvatar = (
  p: { id: string, name: string, lastName?: string, image?: string, backgroundColor?: string, level?: string, rankingPoints?: number },
  sizeClass: string = 'size-10'
) => {
  const usePlaceholder = !p.image || p.image.trim() === '';
  const levelRing = getLevelRingClasses(p.level, p.rankingPoints);
  
  if (usePlaceholder) {
    const initials = getInitials(p);
    const bgColor = p.backgroundColor || getColorForId(p.id);
    
    return (
      <div className={`${sizeClass} rounded-full ${bgColor} flex items-center justify-center border ${levelRing} text-white shadow-lg shrink-0 relative overflow-hidden group transition-all duration-300`}>
        <span className="material-symbols-outlined absolute text-[350%] opacity-30 pointer-events-none rotate-[-15deg] translate-x-2 translate-y-2 select-none">
          sports_tennis
        </span>
        <span className="relative z-10 text-[60%] font-black tracking-tighter select-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]">
          {initials}
        </span>
      </div>
    );
  }
  
  return (
    <img 
      src={p.image} 
      className={`${sizeClass} rounded-full object-cover border ${levelRing} shadow-md shrink-0`} 
      alt={`${p.name} Avatar`} 
    />
  );
};

export const ProfileScreen: React.FC<ProfileProps> = ({ playerId, players, history, fullHistory = [], locations = [], setScreen, onUpdatePlayer, rankingHistory = [], pointLedger = [], onViewTournament, selectedSeason, availableSeasons, onSelectSeason }) => {
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [isEditing, setIsEditing] = useState(false);
  const [showRecap, setShowRecap] = useState(false);
  const [drillDown, setDrillDown] = useState<{ title: string; type: 'matches' | 'tournaments'; items: any[] } | null>(null);
  
  const [activePerfIndex, setActivePerfIndex] = useState<number | null>(null);
  const [activeRankIndex, setActiveRankIndex] = useState<number | null>(null);

  const player = players.find(p => p.id === playerId);

  const [editFirstName, setEditFirstName] = useState('');
  const [editLastName, setEditLastName] = useState('');
  const [editNickname, setEditNickname] = useState('');
  const [editHand, setEditHand] = useState<'Destro' | 'Canhoto'>('Destro');
  const [editImage, setEditImage] = useState('');
  const [editColor, setEditColor] = useState('');

  useEffect(() => {
    if (player) {
        setEditFirstName(player.name);
        setEditLastName(player.lastName || '');
        setEditNickname(player.nickname || '');
        setEditHand(player.hand || 'Destro');
        setEditImage(player.image);
        setEditColor(player.backgroundColor || getColorForId(player.id));
    }
  }, [player, isEditing]);

  const stats = useMemo(() => {
    if (!playerId) return null;
    const myMatches: (Match & { date: string })[] = [];
    const myWonMatches: Match[] = [];
    const myTournaments: Tournament[] = [];
    const myWonTournaments: Tournament[] = [];
    
    const partners = new Map<string, { id: string, name: string, lastName?: string, image: string, backgroundColor?: string, level?: string, rankingPoints?: number, wins: number, games: number, matches: Match[] }>();
    const rivals = new Map<string, { id: string, name: string, lastName?: string, image: string, backgroundColor?: string, level?: string, rankingPoints?: number, winsAgainst: number, lossesAgainst: number, games: number, matches: Match[] }>();

    let pointsScored = 0;
    let pointsConceded = 0;
    const placements = createEmptyPlacements();
    let positionSum = 0;
    let placedTournaments = 0;

    const finishedHistory = history.filter(t => t.status === 'finished');

    finishedHistory.forEach(t => {
        const validMatches = filterValidMatches(t.matches || []);
        const tMatches = validMatches.filter(m => [...m.team1, ...m.team2].some(p => p.id === playerId));
        if (tMatches.length > 0) {
            myTournaments.push(t);
            
            const standings = getTournamentStandings(validMatches);
            const myBestStanding = standings
              .filter(s => s.playerIds.includes(playerId))
              .sort((a, b) => a.position - b.position)[0];

            if (myBestStanding) {
              const bucket = getPlacementBucket(myBestStanding.position);
              placements[bucket] += 1;
              positionSum += myBestStanding.position;
              placedTournaments += 1;
              if (myBestStanding.position === 1) myWonTournaments.push(t);
            }

            tMatches.forEach(m => {
                myMatches.push({ ...m, date: t.date });
                const inTeam1 = m.team1.some(p => p.id === playerId);
                const won = inTeam1 ? m.score1 > m.score2 : m.score2 > m.score1;
                
                pointsScored += inTeam1 ? m.score1 : m.score2;
                pointsConceded += inTeam1 ? m.score2 : m.score1;

                if (won) myWonMatches.push(m);

                const myTeam = inTeam1 ? m.team1 : m.team2;
                const oppTeam = inTeam1 ? m.team2 : m.team1;

                const getLatestPlayer = (pId: string, fallback: Player) => {
                    return players.find(p => p.id === pId) || fallback;
                };

                myTeam.forEach(p => {
                    if (p.id === playerId) return;
                    const latestP = getLatestPlayer(p.id, p);
                    if (!partners.has(p.id)) partners.set(p.id, { id: p.id, name: latestP.nickname || latestP.name, lastName: latestP.lastName, image: latestP.image, backgroundColor: latestP.backgroundColor, level: latestP.level, rankingPoints: latestP.rankingPoints, wins: 0, games: 0, matches: [] });
                    const pd = partners.get(p.id)!;
                    pd.games++; pd.matches.push(m); if (won) pd.wins++;
                });

                oppTeam.forEach(p => {
                    const latestP = getLatestPlayer(p.id, p);
                    if (!rivals.has(p.id)) rivals.set(p.id, { id: p.id, name: latestP.nickname || latestP.name, lastName: latestP.lastName, image: latestP.image, backgroundColor: latestP.backgroundColor, level: latestP.level, rankingPoints: latestP.rankingPoints, winsAgainst: 0, lossesAgainst: 0, games: 0, matches: [] });
                    const rd = rivals.get(p.id)!;
                    rd.games++; rd.matches.push(m); if (won) rd.winsAgainst++; else rd.lossesAgainst++;
                });
            });
        }
    });

    const rivalsList = Array.from(rivals.values()).map(r => ({ ...r, balance: r.winsAgainst - r.lossesAgainst }));

    const sortedMatches = [...myMatches].sort((a, b) => {
        const timeA = new Date(a.date).getTime();
        const timeB = new Date(b.date).getTime();
        if (timeA !== timeB) return timeA - timeB;
        return a.round - b.round;
    });

    let maxWinStreak = 0;
    let currentStreak = 0;
    sortedMatches.forEach(m => {
        const inT1 = m.team1.some(p => p.id === playerId);
        const won = inT1 ? m.score1 > m.score2 : m.score2 > m.score1;
        if (won) {
            currentStreak++;
            maxWinStreak = Math.max(maxWinStreak, currentStreak);
        } else {
            currentStreak = 0;
        }
    });

    const podiums = placements[1] + placements[2] + placements[3];
    const totalGames = myMatches.length;

    return {
        totalMatches: totalGames,
        totalWins: myWonMatches.length,
        winRate: totalGames > 0 ? Math.round((myWonMatches.length / totalGames) * 100) : 0,
        myTournaments,
        myWonTournaments,
        myMatches: sortedMatches,
        pointsScored,
        pointsConceded,
        avgPointsScored: totalGames > 0 ? Math.round((pointsScored / totalGames) * 10) / 10 : 0,
        avgPointsConceded: totalGames > 0 ? Math.round((pointsConceded / totalGames) * 10) / 10 : 0,
        avgPointsDiff: totalGames > 0 ? Math.round(((pointsScored - pointsConceded) / totalGames) * 10) / 10 : 0,
        placements,
        podiums,
        podiumRate: placedTournaments > 0 ? Math.round((podiums / placedTournaments) * 100) : 0,
        avgPosition: placedTournaments > 0 ? Math.round((positionSum / placedTournaments) * 10) / 10 : null,
        maxWinStreak,
        partners: Array.from(partners.values()).sort((a,b) => b.wins - a.wins || b.games - a.games),
        victims: rivalsList.filter(r => r.balance > 0).sort((a,b) => b.balance - a.balance).slice(0, 10),
        blackBeasts: rivalsList.filter(r => r.balance < 0).sort((a,b) => a.balance - b.balance).slice(0, 10)
    };
  }, [playerId, history, players]);

  const comparisonStats = useMemo(() => {
    if (!playerId || !selectedSeason || !fullHistory || fullHistory.length === 0) return null;
    
    const globalRankingsMap = calculateRankings(players, fullHistory, 'Global');
    const globalPoints = globalRankingsMap.get(playerId)?.current || 1000;
    
    const globalArray = Array.from(globalRankingsMap.entries()).sort((a,b) => b[1].current - a[1].current);
    const globalPosition = globalArray.findIndex(r => r[0] === playerId) + 1;

    let prevSeasonPoints = null;
    let prevSeasonPosition = null;
    let prevSeasonName = null;
    
    if (selectedSeason !== 'Global') {
        const prevSeason = getPreviousSeason(selectedSeason);
        if (prevSeason && prevSeason !== selectedSeason) {
            prevSeasonName = prevSeason;
            const prevRankingsMap = calculateRankings(players, fullHistory, prevSeason);
            prevSeasonPoints = prevRankingsMap.get(playerId)?.current || 1000;
            const prevArray = Array.from(prevRankingsMap.entries()).sort((a,b) => b[1].current - a[1].current);
            prevSeasonPosition = prevArray.findIndex(r => r[0] === playerId) + 1;
        }
    }

    const currentPoints = player?.rankingPoints || 1000;
    const currentRankingsMap = calculateRankings(players, fullHistory, selectedSeason);
    const currentRankingData = currentRankingsMap.get(playerId);
    const currentArray = Array.from(currentRankingsMap.entries()).sort((a,b) => b[1].current - a[1].current);
    const currentPosition = currentArray.findIndex(r => r[0] === playerId) + 1;

    return {
        globalPoints,
        globalPosition,
        prevSeasonPoints,
        prevSeasonPosition,
        prevSeasonName,
        currentPosition,
        currentPoints,
        matchPointsDelta: currentRankingData?.matchPointsDelta || 0,
        placementPointsTotal: currentRankingData?.placementPointsTotal || 0,
    };
  }, [playerId, selectedSeason, fullHistory, players, player]);

  if (!player || !stats) return null;

  const renderPerformanceChart = () => {
    const last10 = stats.myMatches.slice(-10);
    if (last10.length === 0) return null;

    return (
      <div className="bg-card-dark p-6 rounded-3xl border border-white/5 space-y-4 shadow-lg animate-fade-in">
        <div className="flex justify-between items-center">
          <div>
            <p className="text-[10px] font-black text-primary uppercase tracking-widest">Performance</p>
            <h3 className="text-sm font-black text-white uppercase">Últimos 10 Jogos</h3>
          </div>
          <div className="flex gap-1">
             {last10.map((m, i) => {
               const inT1 = m.team1.some(p => p.id === playerId);
               const won = inT1 ? m.score1 > m.score2 : m.score2 > m.score1;
               return (
                 <div key={i} className={`size-1.5 rounded-full ${won ? 'bg-emerald-500 shadow-[0_0_5px_rgba(16,185,129,0.5)]' : 'bg-red-500 shadow-[0_0_5px_rgba(239,68,68,0.5)]'}`}></div>
               );
             })}
          </div>
        </div>

        <div className="grid grid-cols-10 gap-1.5 h-14 relative">
          {last10.map((m, idx) => {
            const inT1 = m.team1.some(p => p.id === playerId);
            const won = inT1 ? m.score1 > m.score2 : m.score2 > m.score1;
            const isActive = activePerfIndex === idx;
            const partner = (inT1 ? m.team1 : m.team2).find(p => p.id !== playerId)?.nickname || 'N/A';
            const opponents = (inT1 ? m.team2 : m.team1).map(p => p.nickname || p.name.split(' ')[0]).join(' & ');

            return (
              <div key={idx} className="relative">
                <button
                  onClick={() => setActivePerfIndex(isActive ? null : idx)}
                  className={`w-full h-full rounded-lg transition-all transform active:scale-95 flex flex-col items-center justify-center border-2 ${won ? 'bg-emerald-500/10 border-emerald-500/40' : 'bg-red-500/10 border-red-500/40'} ${isActive ? 'ring-2 ring-primary scale-110 z-10' : 'opacity-80'}`}
                >
                  <span className={`text-[11px] font-black ${won ? 'text-emerald-400' : 'text-red-400'}`}>
                    {won ? 'V' : 'D'}
                  </span>
                  <span className="text-[7px] font-black text-gray-600">R{m.round}</span>
                </button>
                
                {isActive && (
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 z-50 animate-fade-in-up">
                    <div className="bg-primary text-background-dark p-3 rounded-2xl shadow-2xl whitespace-nowrap border border-white/20 min-w-[140px]">
                      <div className="flex justify-between items-center mb-1">
                          <span className="text-[8px] font-black uppercase tracking-widest opacity-70">{new Date(m.date).toLocaleDateString('pt-PT')}</span>
                          <span className="text-[8px] font-black bg-background-dark/20 px-1.5 py-0.5 rounded-full">RONDA {m.round}</span>
                      </div>
                      <p className="text-sm font-black text-center my-1">{m.score1} — {m.score2}</p>
                      <div className="space-y-0.5 mt-2 border-t border-background-dark/10 pt-1">
                          <p className="text-[7px] font-bold uppercase truncate">Com: {partner}</p>
                          <p className="text-[7px] font-bold uppercase truncate opacity-70">Vs: {opponents}</p>
                      </div>
                      <div className="absolute top-full left-1/2 -translate-x-1/2 border-8 border-transparent border-t-primary"></div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <div className="flex justify-between px-1 text-[8px] font-black text-gray-600 uppercase tracking-widest">
            <span>Mais Antigo</span>
            <span>Mais Recente</span>
        </div>
      </div>
    );
  };

  const renderRankingChart = () => {
    if (rankingHistory.length < 2) return (
        <div className="h-48 flex flex-col items-center justify-center text-gray-600 bg-white/5 rounded-3xl border border-white/5">
            <span className="material-symbols-outlined text-4xl mb-2">monitoring</span>
            <p className="text-[10px] font-black uppercase tracking-widest">Aguardando mais jogos...</p>
        </div>
    );

    const width = 340;
    const height = 180;
    const paddingX = 30;
    const paddingY = 20;
    
    const pts = rankingHistory.map(h => h.points);
    const maxPts = Math.max(...pts) + 50;
    const minPts = Math.min(...pts) - 50;
    const range = Math.max(100, maxPts - minPts);

    const points = rankingHistory.map((h, i) => ({
        x: paddingX + (i * ((width - (paddingX * 2)) / (rankingHistory.length - 1))),
        y: (height - paddingY) - ((h.points - minPts) * ((height - paddingY * 2) / range)),
        data: h
    }));

    const d = points.reduce((acc, p, i) => i === 0 ? `M ${p.x},${p.y}` : `${acc} L ${p.x},${p.y}`, '');

    return (
        <div className="bg-card-dark p-6 rounded-3xl border border-white/5 shadow-xl relative overflow-hidden">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <p className="text-[10px] font-black text-primary uppercase tracking-widest">Evolução do Ranking</p>
                    <h3 className="text-sm font-black text-white uppercase">{player.level} — {player.rankingPoints} pts</h3>
                </div>
                <div className="text-right">
                    <span className="material-symbols-outlined text-primary/30 animate-pulse">trending_up</span>
                </div>
            </div>
            
            <div className="relative h-[220px]">
                <svg width="100%" height="100%" viewBox={`0 0 ${width} ${height + 40}`} className="overflow-visible">
                    <line x1={paddingX} y1={paddingY} x2={width-paddingX} y2={paddingY} stroke="white" strokeOpacity="0.05" strokeDasharray="4" />
                    <line x1={paddingX} y1={height/2} x2={width-paddingX} y2={height/2} stroke="white" strokeOpacity="0.05" strokeDasharray="4" />
                    <line x1={paddingX} y1={height-paddingY} x2={width-paddingX} y2={height-paddingY} stroke="white" strokeOpacity="0.05" strokeDasharray="4" />
                    <path d={d} fill="none" stroke="#607AFB" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                    {points.map((p, i) => {
                      const isSelected = activeRankIndex === i;
                      return (
                        <g key={i}>
                           <circle 
                              cx={p.x} cy={p.y} r={isSelected ? "8" : "5"} 
                              fill={isSelected ? "#607AFB" : "#0f1323"} 
                              stroke="#607AFB" strokeWidth="2"
                              className="cursor-pointer transition-all duration-300"
                              onClick={() => setActiveRankIndex(isSelected ? null : i)}
                           />
                           {isSelected && (
                             <foreignObject x={p.x - 45} y={p.y - 70} width="90" height="60" className="overflow-visible pointer-events-none">
                                <div className="bg-white text-background-dark p-2 rounded-2xl shadow-2xl flex flex-col items-center animate-fade-in-up border border-primary/20">
                                   <span className="text-[8px] font-black uppercase tracking-tighter opacity-70 leading-none mb-1">{p.data.date}</span>
                                   <span className="text-xs font-black">{p.data.points} pts</span>
                                   <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 border-4 border-transparent border-t-white"></div>
                                </div>
                             </foreignObject>
                           )}
                        </g>
                      );
                    })}
                    {points.length > 0 && (
                      <>
                        <text x={points[0].x} y={height + 25} textAnchor="start" fontSize="8" fontWeight="900" fill="#4b5563" className="uppercase tracking-tighter">{points[0].data.date}</text>
                        {points.length > 2 && (
                          <text x={points[Math.floor(points.length/2)].x} y={height + 25} textAnchor="middle" fontSize="8" fontWeight="900" fill="#4b5563" className="uppercase tracking-tighter opacity-50">{points[Math.floor(points.length/2)].data.date}</text>
                        )}
                        <text x={points[points.length-1].x} y={height + 25} textAnchor="end" fontSize="8" fontWeight="900" fill="#4b5563" className="uppercase tracking-tighter">{points[points.length-1].data.date}</text>
                      </>
                    )}
                </svg>
            </div>
            <p className="text-[8px] text-gray-500 font-bold text-center uppercase tracking-widest mt-2 opacity-50">Toca num ponto para ver detalhes da data</p>
        </div>
    );
  };

  return (
    <div className="flex flex-col gap-6 pb-32 animate-fade-in bg-background-dark min-h-screen">
      <header className="px-4 pt-8 flex flex-col items-center relative">
        <button onClick={() => setIsEditing(true)} className="absolute top-8 right-6 size-10 rounded-full bg-white/5 flex items-center justify-center text-gray-400 border border-white/10">
          <span className="material-symbols-outlined text-[20px]">edit</span>
        </button>
        {selectedSeason && availableSeasons && onSelectSeason && (
          <div className="absolute top-8 left-4 z-30">
            <select 
                value={selectedSeason} 
                onChange={(e) => onSelectSeason(e.target.value)}
                className="bg-card-dark/80 backdrop-blur-sm border border-white/10 text-[10px] font-bold text-primary rounded-xl pl-3 pr-8 py-2 appearance-none outline-none focus:border-primary/50 shadow-lg uppercase tracking-wider"
            >
                <option value="Global">Global</option>
                {availableSeasons.map(s => <option key={s} value={s}>Época {s}</option>)}
            </select>
            <span className="material-symbols-outlined absolute right-2 top-1/2 -translate-y-1/2 text-[14px] text-gray-500 pointer-events-none">expand_more</span>
          </div>
        )}
        <div className="relative mb-4 mt-8">
          <div className="absolute inset-0 bg-primary/20 blur-2xl rounded-full scale-110"></div>
          {renderGlobalAvatar(player, 'size-24')}
          <div className="absolute -bottom-1 -right-1 bg-primary text-background-dark text-[10px] font-black px-2 py-0.5 rounded-md border-2 border-background-dark shadow-lg">
             {player.level.toUpperCase()}
          </div>
        </div>
        <h1 className="text-2xl font-black text-white leading-tight">{player.name} {player.lastName}</h1>
        <div className="flex items-center gap-2 mt-1">
            {player.nickname && <p className="text-gray-400 text-xs font-bold">"{player.nickname}"</p>}
            <span className="text-gray-600 text-[10px]">•</span>
            <p className="text-primary text-[10px] font-bold uppercase tracking-widest">{player.hand || 'Destro'}</p>
        </div>
        <button
          onClick={() => setShowRecap(true)}
          className="mt-4 min-h-[44px] px-5 rounded-2xl bg-gradient-to-r from-primary to-indigo-500 text-white font-black text-xs tracking-wide flex items-center gap-2 shadow-lg shadow-primary/25 active:scale-95 transition-transform"
        >
          <span className="material-symbols-outlined text-lg">auto_stories</span>
          <span className="whitespace-nowrap">Ver Recap do Ano / Época</span>
        </button>
      </header>

      <div className="px-4">
          <div className="flex bg-card-dark/50 p-1 rounded-2xl border border-white/5 overflow-x-auto hide-scrollbar">
              {[
                { id: 'overview', label: 'Geral', icon: 'dashboard' },
                { id: 'ranking', label: 'Ranking', icon: 'monitoring' },
                { id: 'relations', label: 'Relações', icon: 'groups' },
                { id: 'activity', label: 'Histórico', icon: 'history' }
              ].map(tab => (
                <button 
                  key={tab.id} 
                  onClick={() => setActiveTab(tab.id as TabType)} 
                  className={`flex-1 min-w-[80px] py-3 flex flex-col items-center gap-1 rounded-xl transition-all ${activeTab === tab.id ? 'bg-primary text-background-dark shadow-lg' : 'text-gray-500'}`}
                >
                    <span className="material-symbols-outlined text-sm">{tab.icon}</span>
                    <span className="text-[8px] font-black uppercase">{tab.label}</span>
                </button>
              ))}
          </div>
      </div>

      <div className="px-4 space-y-6">
          {activeTab === 'overview' && (
              <div className="space-y-4 animate-fade-in">
                  <div className="grid grid-cols-3 gap-3">
                      <div className="bg-card-dark p-4 rounded-2xl border border-white/5 flex flex-col items-center shadow-sm">
                          <span className="text-xl font-black text-white">{stats.totalMatches}</span>
                          <span className="text-[8px] font-bold text-gray-500 uppercase">Jogos</span>
                      </div>
                      <div className="bg-card-dark p-4 rounded-2xl border border-white/5 flex flex-col items-center shadow-sm">
                          <span className="text-xl font-black text-primary">{stats.totalWins}</span>
                          <span className="text-[8px] font-bold text-gray-500 uppercase">Vitórias</span>
                      </div>
                      <div className="bg-card-dark p-4 rounded-2xl border border-white/5 flex flex-col items-center shadow-sm">
                          <span className="text-xl font-black text-emerald-400">{stats.winRate}%</span>
                          <span className="text-[8px] font-bold text-gray-500 uppercase">WR</span>
                      </div>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="bg-card-dark border border-white/5 p-4 rounded-2xl flex flex-col items-center shadow-sm">
                        <span className="material-symbols-outlined text-primary text-xl mb-1">local_fire_department</span>
                        <span className="text-xl font-black text-white tabular-nums">{stats.maxWinStreak}</span>
                        <span className="text-[8px] text-gray-500 uppercase font-bold">Streak Max</span>
                    </div>
                    <div className="bg-card-dark border border-white/5 p-4 rounded-2xl flex flex-col items-center shadow-sm">
                        <span className="material-symbols-outlined text-yellow-500 text-xl mb-1">emoji_events</span>
                        <span className="text-xl font-black text-white tabular-nums">{stats.myWonTournaments.length}</span>
                        <span className="text-[8px] text-gray-500 uppercase font-bold">Títulos</span>
                    </div>
                    <div className="bg-card-dark border border-white/5 p-4 rounded-2xl flex flex-col items-center shadow-sm">
                        <span className="material-symbols-outlined text-blue-400 text-xl mb-1">event_available</span>
                        <span className="text-xl font-black text-white tabular-nums">{stats.myTournaments.length}</span>
                        <span className="text-[8px] text-gray-500 uppercase font-bold">Presença</span>
                    </div>
                  </div>

                  {/* Distribuição de Lugares & Pódios */}
                  <div className="bg-card-dark p-5 rounded-3xl border border-white/5 space-y-4 shadow-sm">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-[10px] font-black text-primary uppercase tracking-widest">Classificações</p>
                        <h3 className="text-sm font-black text-white">Lugares & Pódios</h3>
                      </div>
                      <div className="text-right tabular-nums">
                        <p className="text-xs font-black text-amber-400">{stats.podiums} pódios ({stats.podiumRate}%)</p>
                        {stats.avgPosition !== null && (
                          <p className="text-[10px] text-gray-400">Média {stats.avgPosition}.º lugar</p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-6 gap-1.5 tabular-nums">
                      {[
                        { label: '1.º', count: stats.placements[1], color: 'text-amber-400', bg: 'bg-amber-400/10 border-amber-400/20' },
                        { label: '2.º', count: stats.placements[2], color: 'text-slate-200', bg: 'bg-slate-200/10 border-slate-200/20' },
                        { label: '3.º', count: stats.placements[3], color: 'text-orange-400', bg: 'bg-orange-400/10 border-orange-400/20' },
                        { label: '4.º', count: stats.placements[4], color: 'text-primary', bg: 'bg-primary/10 border-primary/20' },
                        { label: '5.º', count: stats.placements[5], color: 'text-cyan-400', bg: 'bg-cyan-400/10 border-cyan-400/20' },
                        { label: '6.º+', count: stats.placements[6], color: 'text-gray-400', bg: 'bg-white/5 border-white/10' },
                      ].map(item => (
                        <div key={item.label} className={`rounded-xl border py-2.5 flex flex-col items-center ${item.bg}`}>
                          <span className={`text-[10px] font-bold ${item.color}`}>{item.label}</span>
                          <span className="text-base font-black text-white mt-0.5">{item.count}</span>
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/5 text-center tabular-nums">
                      <div>
                        <p className="text-[10px] text-gray-400">Pts / Jogo</p>
                        <p className="text-sm font-black text-emerald-400">{stats.avgPointsScored}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-gray-400">Sofr. / Jogo</p>
                        <p className="text-sm font-black text-rose-400">{stats.avgPointsConceded}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-gray-400">Saldo / Jogo</p>
                        <p className={`text-sm font-black ${stats.avgPointsDiff >= 0 ? 'text-primary' : 'text-rose-400'}`}>
                          {stats.avgPointsDiff > 0 ? `+${stats.avgPointsDiff}` : stats.avgPointsDiff}
                        </p>
                      </div>
                    </div>
                  </div>

                  {renderPerformanceChart()}
              </div>
          )}

          {activeTab === 'ranking' && (
              <div className="space-y-4 animate-fade-in">
                  {renderRankingChart()}
                  
                  {comparisonStats && (
                      <div className="grid grid-cols-2 gap-3 mb-4">
                          <div className="bg-card-dark p-4 rounded-3xl border border-white/5 shadow-sm">
                              <p className="text-[9px] font-black text-gray-500 uppercase tracking-widest mb-1">Global (Carreira)</p>
                              <div className="flex items-end gap-2">
                                  <span className="text-xl font-black text-white tabular-nums">{comparisonStats.globalPoints} <span className="text-xs text-gray-500 font-bold">pts</span></span>
                                  <span className="text-xs font-bold text-primary mb-0.5">{comparisonStats.globalPosition}º lugar</span>
                              </div>
                          </div>
                          {comparisonStats.prevSeasonPoints !== null && (
                              <div className="bg-card-dark p-4 rounded-3xl border border-white/5 shadow-sm">
                                  <p className="text-[9px] font-black text-gray-500 uppercase tracking-widest mb-1">Época {comparisonStats.prevSeasonName}</p>
                                  <div className="flex items-end gap-2">
                                      <span className="text-xl font-black text-white tabular-nums">{comparisonStats.prevSeasonPoints} <span className="text-xs text-gray-500 font-bold">pts</span></span>
                                      <span className="text-xs font-bold text-gray-400 mb-0.5">{comparisonStats.prevSeasonPosition}º lugar</span>
                                  </div>
                              </div>
                          )}
                      </div>
                  )}

                  {comparisonStats && (
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-card-dark p-4 rounded-3xl border border-white/5 shadow-sm tabular-nums">
                        <p className="text-[10px] font-bold text-gray-400 mb-1">Bónus de Lugar</p>
                        <p className="text-xl font-black text-amber-400">+{comparisonStats.placementPointsTotal} pts</p>
                        <p className="text-[10px] text-gray-500">pela classificação final</p>
                      </div>
                      <div className="bg-card-dark p-4 rounded-3xl border border-white/5 shadow-sm tabular-nums">
                        <p className="text-[10px] font-bold text-gray-400 mb-1">Saldo em Jogos</p>
                        <p className={`text-xl font-black ${comparisonStats.matchPointsDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {comparisonStats.matchPointsDelta >= 0 ? '+' : ''}{comparisonStats.matchPointsDelta} pts
                        </p>
                        <p className="text-[10px] text-gray-500">vitórias e derrotas</p>
                      </div>
                    </div>
                  )}

                  <div className="bg-primary/10 p-5 rounded-3xl border border-primary/20 space-y-3">
                      <p className="text-[10px] font-black text-primary uppercase tracking-widest">Sistema de Pontuação</p>
                      <div className="flex items-center justify-between text-xs text-gray-200 border-b border-white/10 pb-2 tabular-nums">
                          <span>Por jogo</span>
                          <span className="font-bold">Vitória +20 · Derrota -12</span>
                      </div>
                      <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 tabular-nums">
                        {PLACEMENT_POINTS_RULES.map(rule => (
                          <div key={rule.position} className="flex items-center justify-between text-[11px] text-gray-300">
                            <span>{rule.short} lugar</span>
                            <span className={`font-black ${rule.points > 0 ? 'text-amber-400' : 'text-gray-500'}`}>
                              +{rule.points} pts
                            </span>
                          </div>
                        ))}
                      </div>
                  </div>

                  {pointLedger.length > 0 && (
                    <div className="bg-card-dark p-4 rounded-3xl border border-white/5 space-y-3">
                      <div className="flex items-center justify-between px-1">
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Extrato por Torneio</p>
                        <span className="text-[10px] font-bold text-gray-500 tabular-nums">{pointLedger.length} torneios</span>
                      </div>
                      <div className="divide-y divide-white/5">
                        {[...pointLedger].reverse().map(entry => {
                          const targetTournament = fullHistory.find(t => t.id === entry.tournamentId) || history.find(t => t.id === entry.tournamentId);
                          return (
                            <button
                              key={entry.tournamentId}
                              type="button"
                              onClick={() => targetTournament && onViewTournament?.(targetTournament)}
                              className="w-full py-3 flex items-center justify-between gap-2 text-left active:bg-white/5 rounded-xl px-1.5 transition-colors min-h-[44px]"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2">
                                  <span className={`text-[10px] font-black tabular-nums px-1.5 py-0.5 rounded-md ${entry.position === 1 ? 'bg-amber-400/15 text-amber-300' : entry.position <= 3 ? 'bg-primary/15 text-primary' : 'bg-white/5 text-gray-400'}`}>
                                    {entry.position}º
                                  </span>
                                  <span className="text-xs font-bold text-white truncate">{entry.locationName}</span>
                                </div>
                                <p className="text-[10px] text-gray-500 mt-1 tabular-nums">
                                  {entry.shortDate} · {entry.wins}V/{entry.losses}D · Jogos {entry.matchPointsDelta >= 0 ? '+' : ''}{entry.matchPointsDelta} · Lugar +{entry.placementPoints}
                                </p>
                              </div>
                              <div className="text-right shrink-0 tabular-nums">
                                <p className={`text-xs font-black ${entry.totalDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                  {entry.totalDelta >= 0 ? '+' : ''}{entry.totalDelta}
                                </p>
                                <p className="text-[10px] text-gray-400">
                                  {entry.pointsAfter} pts · {entry.rankAfter}º
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="bg-card-dark/60 px-4 py-3 rounded-2xl border border-white/5 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[9px] font-black text-gray-500 uppercase tracking-widest">Anel de Nível</span>
                    <div className="flex items-center gap-3 flex-wrap">
                      {LEVEL_RING_LEGEND.map(item => (
                        <div key={item.level} className="flex items-center gap-1.5 text-[10px] text-gray-300">
                          <span className={`size-2 rounded-full ${item.dot}`} />
                          <span className="font-semibold">{item.level}</span>
                          <span className="text-gray-500 text-[9px] tabular-nums">{item.minPts}</span>
                        </div>
                      ))}
                    </div>
                  </div>
              </div>
          )}

          {activeTab === 'relations' && (
              <div className="space-y-6 animate-fade-in">
                  <section>
                      <h3 className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-3">Sinergia (Melhores Parceiros)</h3>
                      <div className="flex flex-col gap-2">
                          {stats.partners.slice(0, 4).map(p => (
                              <div key={p.id} className="bg-card-dark p-3 rounded-2xl border border-white/5 flex items-center justify-between">
                                  <div className="flex items-center gap-3">
                                    {renderGlobalAvatar(p, 'size-10')}
                                    <div>
                                        <span className="text-xs font-black text-white block">{p.name} {p.lastName || ''}</span>
                                        <div className="flex items-center gap-2 mt-0.5">
                                            <span className="text-[9px] text-gray-500 font-bold">{p.games} Jogos ({p.wins}V)</span>
                                        </div>
                                    </div>
                                  </div>
                                  <div className="text-right flex flex-col items-end gap-1">
                                      <div className="w-16 h-1.5 bg-white/10 rounded-full overflow-hidden">
                                          <div className="h-full bg-primary" style={{ width: `${(p.wins/p.games)*100}%` }}></div>
                                      </div>
                                      <p className="text-[9px] font-black text-primary">{Math.round((p.wins / p.games) * 100)}% WR</p>
                                  </div>
                              </div>
                          ))}
                          {stats.partners.length === 0 && (
                            <div className="text-center p-4 rounded-xl bg-white/5 border border-dashed border-white/10 text-[10px] text-gray-500 font-bold uppercase">Sem parceiros registados</div>
                          )}
                      </div>
                  </section>
                  
                  <section>
                      <h3 className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-3">Confronto Direto</h3>
                      <div className="grid grid-cols-1 gap-4">
                          <div className="space-y-2">
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="material-symbols-outlined text-emerald-500 text-sm">trending_up</span>
                                    <span className="text-[10px] font-black text-emerald-500 uppercase">Fregueses (Saldo Positivo)</span>
                                </div>
                                {stats.victims.length === 0 ? (
                                    <div className="p-4 rounded-xl bg-white/5 text-center text-[10px] text-gray-500 font-bold uppercase border border-dashed border-white/10">Sem vantagem significativa</div>
                                ) : (
                                    stats.victims.map(r => (
                                        <div key={r.id} className="flex items-center justify-between p-3 bg-card-dark border border-emerald-500/20 rounded-2xl relative overflow-hidden">
                                            <div className="absolute left-0 top-0 bottom-0 w-1 bg-emerald-500"></div>
                                            <div className="flex items-center gap-3">
                                                {renderGlobalAvatar(r, 'size-9')}
                                                <div>
                                                    <div className="text-xs font-black text-white">{r.name} {r.lastName || ''}</div>
                                                    <div className="text-[9px] text-gray-500 font-bold mt-0.5">Ganhou {r.winsAgainst} / Perdeu {r.lossesAgainst}</div>
                                                </div>
                                            </div>
                                            <div className="bg-emerald-500/10 text-emerald-400 font-black text-xs px-2.5 py-1.5 rounded-lg border border-emerald-500/20">
                                                +{r.balance}
                                            </div>
                                        </div>
                                    ))
                                )}
                          </div>

                          <div className="space-y-2 mt-2">
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="material-symbols-outlined text-red-500 text-sm">trending_down</span>
                                    <span className="text-[10px] font-black text-red-500 uppercase">Pesadelos (Saldo Negativo)</span>
                                </div>
                                {stats.blackBeasts.length === 0 ? (
                                    <div className="p-4 rounded-xl bg-white/5 text-center text-[10px] text-gray-500 font-bold uppercase border border-dashed border-white/10">Sem desvantagem significativa</div>
                                ) : (
                                    stats.blackBeasts.map(r => (
                                        <div key={r.id} className="flex items-center justify-between p-3 bg-card-dark border border-red-500/20 rounded-2xl relative overflow-hidden">
                                            <div className="absolute left-0 top-0 bottom-0 w-1 bg-red-500"></div>
                                            <div className="flex items-center gap-3">
                                                {renderGlobalAvatar(r, 'size-9')}
                                                <div>
                                                    <div className="text-xs font-black text-white">{r.name} {r.lastName || ''}</div>
                                                    <div className="text-[9px] text-gray-500 font-bold mt-0.5">Ganhou {r.winsAgainst} / Perdeu {r.lossesAgainst}</div>
                                                </div>
                                            </div>
                                            <div className="bg-red-500/10 text-red-400 font-black text-xs px-2.5 py-1.5 rounded-lg border border-red-500/20">
                                                {r.balance}
                                            </div>
                                        </div>
                                    ))
                                )}
                          </div>

                      </div>
                  </section>
              </div>
          )}

          {activeTab === 'activity' && (
              <div className="space-y-4 animate-fade-in">
                  <button onClick={() => setDrillDown({ title: 'Jogos Realizados', type: 'matches', items: stats.myMatches })} className="w-full bg-card-dark p-6 rounded-3xl border border-white/5 relative overflow-hidden group text-left active:scale-[0.98] transition-all shadow-lg">
                      <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity">
                          <span className="material-symbols-outlined text-8xl">sports_tennis</span>
                      </div>
                      <div className="relative z-10">
                          <h3 className="text-[10px] font-black text-primary uppercase tracking-widest mb-1">Carreira</h3>
                          <p className="text-2xl font-black text-white mb-4">Histórico de Jogos</p>
                          
                          <div className="flex gap-6">
                              <div>
                                  <span className="text-3xl font-black text-white block">{stats.totalMatches}</span>
                                  <span className="text-[9px] font-bold text-gray-500 uppercase">Jogos</span>
                              </div>
                              <div className="w-px bg-white/10"></div>
                              <div>
                                  <span className="text-3xl font-black text-emerald-400 block">{stats.totalWins}</span>
                                  <span className="text-[9px] font-bold text-gray-500 uppercase">Vitórias</span>
                              </div>
                              <div className="w-px bg-white/10"></div>
                              <div>
                                  <span className="text-3xl font-black text-blue-400 block">{stats.winRate}%</span>
                                  <span className="text-[9px] font-bold text-gray-500 uppercase">Win Rate</span>
                              </div>
                          </div>
                      </div>
                      <div className="absolute bottom-4 right-4 bg-white/5 p-2 rounded-full border border-white/10 group-hover:bg-primary group-hover:text-background-dark group-hover:border-primary transition-all">
                          <span className="material-symbols-outlined">arrow_forward</span>
                      </div>
                  </button>

                  <button onClick={() => setDrillDown({ title: 'Torneios Disputados', type: 'tournaments', items: stats.myTournaments })} className="w-full bg-card-dark p-6 rounded-3xl border border-white/5 relative overflow-hidden group text-left active:scale-[0.98] transition-all shadow-lg">
                      <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity">
                          <span className="material-symbols-outlined text-8xl">emoji_events</span>
                      </div>
                      <div className="relative z-10">
                          <h3 className="text-[10px] font-black text-orange-400 uppercase tracking-widest mb-1">Competição</h3>
                          <p className="text-2xl font-black text-white mb-4">Torneios</p>
                          
                          <div className="flex gap-6">
                              <div>
                                  <span className="text-3xl font-black text-white block">{stats.myTournaments.length}</span>
                                  <span className="text-[9px] font-bold text-gray-500 uppercase">Participações</span>
                              </div>
                              <div className="w-px bg-white/10"></div>
                              <div>
                                  <span className="text-3xl font-black text-yellow-500 block">{stats.myWonTournaments.length}</span>
                                  <span className="text-[9px] font-bold text-gray-500 uppercase">Títulos</span>
                              </div>
                               <div className="w-px bg-white/10"></div>
                               <div>
                                   <span className="text-3xl font-black text-gray-400 block">{stats.myTournaments.length > 0 ? Math.round((stats.myWonTournaments.length / stats.myTournaments.length) * 100) : 0}%</span>
                                   <span className="text-[9px] font-bold text-gray-500 uppercase">Eficácia</span>
                               </div>
                          </div>
                      </div>
                      <div className="absolute bottom-4 right-4 bg-white/5 p-2 rounded-full border border-white/10 group-hover:bg-orange-500 group-hover:text-white group-hover:border-orange-500 transition-all">
                          <span className="material-symbols-outlined">arrow_forward</span>
                      </div>
                  </button>
              </div>
          )}
      </div>

      {isEditing && (
          <div className="fixed inset-0 z-[110] bg-background-dark/95 backdrop-blur-xl animate-fade-in flex flex-col p-4 overflow-y-auto">
              <header className="flex items-center justify-between mb-8 shrink-0">
                  <h2 className="text-xl font-bold">Editar Perfil</h2>
                  <button onClick={() => setIsEditing(false)} className="size-10 rounded-full bg-white/5 flex items-center justify-center text-white"><span className="material-symbols-outlined">close</span></button>
              </header>
              <div className="space-y-8">
                  <div className="flex flex-col items-center gap-4 py-4 shrink-0">
                    {renderGlobalAvatar({ id: player.id, name: editFirstName || 'J', lastName: editLastName || 'P', image: editImage, backgroundColor: editColor }, 'size-28')}
                    <div className="w-full space-y-3">
                        <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">Cor do Fundo</label>
                        <div className="grid grid-cols-5 gap-3">
                            {PRESET_COLORS.map(color => (
                                <button 
                                  key={color} 
                                  onClick={() => setEditColor(color)} 
                                  className={`size-11 rounded-full ${color} border-2 transition-transform active:scale-90 ${editColor === color ? 'border-primary scale-110 shadow-[0_0_15px_rgba(96,122,251,0.4)]' : 'border-transparent opacity-60'}`}
                                ></button>
                            ))}
                        </div>
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <div className="space-y-2">
                        <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">Imagem URL</label>
                        <input type="text" value={editImage} onChange={(e) => setEditImage(e.target.value)} className="w-full bg-card-dark border border-white/10 rounded-xl px-4 py-3 text-white text-sm" placeholder="URL para foto (opcional)" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">Nome</label>
                            <input type="text" value={editFirstName} onChange={(e) => setEditFirstName(e.target.value)} className="w-full bg-card-dark border border-white/10 rounded-xl px-4 py-3 text-white text-sm" />
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">Apelido</label>
                            <input type="text" value={editLastName} onChange={(e) => setEditLastName(e.target.value)} className="w-full bg-card-dark border border-white/10 rounded-xl px-4 py-3 text-white text-sm" />
                        </div>
                    </div>
                    <div className="space-y-2">
                        <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">Alcunha</label>
                        <input type="text" value={editNickname} onChange={(e) => setEditNickname(e.target.value)} className="w-full bg-card-dark border border-primary/30 rounded-xl px-4 py-3 text-white text-sm" />
                    </div>
                    <div className="space-y-2">
                        <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">Mão de Jogo</label>
                        <div className="flex bg-card-dark rounded-xl p-1 border border-white/10">
                            <button 
                                onClick={() => setEditHand('Destro')}
                                className={`flex-1 py-3 rounded-lg text-xs font-bold transition-all ${editHand === 'Destro' ? 'bg-primary text-background-dark shadow-md' : 'text-gray-500'}`}
                            >
                                Destro
                            </button>
                            <button 
                                onClick={() => setEditHand('Canhoto')}
                                className={`flex-1 py-3 rounded-lg text-xs font-bold transition-all ${editHand === 'Canhoto' ? 'bg-primary text-background-dark shadow-md' : 'text-gray-500'}`}
                            >
                                Canhoto
                            </button>
                        </div>
                    </div>
                  </div>
              </div>
              <div className="mt-12 pb-6">
                <button onClick={() => { if(onUpdatePlayer) { onUpdatePlayer({...player, name: editFirstName, lastName: editLastName, nickname: editNickname, hand: editHand, image: editImage, backgroundColor: editColor}); setIsEditing(false); } }} className="w-full py-4 bg-primary text-background-dark font-bold rounded-2xl shadow-xl shadow-primary/20">Guardar Alterações</button>
              </div>
          </div>
      )}

      {drillDown && (
          <div className="fixed inset-0 z-[120] bg-background-dark/98 backdrop-blur-xl p-4 flex flex-col animate-fade-in">
              <header className="flex items-center justify-between mb-6">
                  <div><h2 className="text-xl font-bold text-white">{drillDown.title}</h2><p className="text-[10px] text-gray-500 uppercase font-black">{drillDown.items.length} Itens</p></div>
                  <button onClick={() => setDrillDown(null)} className="size-10 rounded-full bg-white/5 flex items-center justify-center text-white"><span className="material-symbols-outlined">close</span></button>
              </header>
              <div className="flex-1 overflow-y-auto space-y-3 pb-24 hide-scrollbar">
                  {drillDown.type === 'matches' ? (
                      drillDown.items.map((m: Match, idx: number) => {
                          const inT1 = m.team1.some(p => p.id === playerId);
                          const won = (inT1 ? m.score1 : m.score2) > (inT1 ? m.score2 : m.score1);
                          return (
                              <div key={idx} className={`bg-card-dark p-4 rounded-2xl border ${won ? 'border-primary/20' : 'border-white/5'} flex justify-between items-center`}>
                                  <div className="flex-1 text-[10px] font-bold text-white truncate text-right">{m.team1.map(p => p.nickname || p.name.split(' ')[0]).join('/')}</div>
                                  <div className="mx-4 flex items-center gap-2 bg-background-dark px-3 py-1 rounded-lg">
                                      <span className={`text-sm font-black ${m.score1 > m.score2 ? 'text-primary' : 'text-gray-500'}`}>{m.score1}</span>
                                      <span className="text-gray-700">-</span>
                                      <span className={`text-sm font-black ${m.score2 > m.score1 ? 'text-primary' : 'text-gray-500'}`}>{m.score2}</span>
                                  </div>
                                  <div className="flex-1 text-[10px] font-bold text-white truncate text-left">{m.team2.map(p => p.nickname || p.name.split(' ')[0]).join('/')}</div>
                              </div>
                          );
                      })
                  ) : (
                    drillDown.items.map((t: Tournament, idx: number) => (
                        <button 
                             key={idx} 
                             onClick={() => onViewTournament && onViewTournament(t)}
                             className="w-full bg-card-dark p-4 rounded-2xl border border-white/5 flex justify-between items-center group active:scale-[0.98] transition-all text-left"
                        >
                            <div className="text-left">
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="text-[10px] font-black text-primary uppercase">{new Date(t.date).toLocaleDateString('pt-PT')}</span>
                                    {t.status === 'finished' && <span className="size-1.5 bg-emerald-500 rounded-full"></span>}
                                </div>
                                <p className="text-xs text-gray-400 font-bold uppercase">{t.matches?.length || 0} Jogos • {t.duration}h</p>
                            </div>
                            <div className="size-8 rounded-full bg-white/5 flex items-center justify-center group-hover:bg-primary/20 group-hover:text-primary transition-colors">
                                <span className="material-symbols-outlined text-sm">chevron_right</span>
                            </div>
                        </button>
                    ))
                  )}
              </div>
          </div>
      )}

      {showRecap && playerId && (
        <PlayerRecapModal
          playerId={playerId}
          players={players}
          fullHistory={fullHistory.length > 0 ? fullHistory : history}
          locations={locations}
          initialSeason={selectedSeason}
          onClose={() => setShowRecap(false)}
        />
      )}
    </div>
  );
};
