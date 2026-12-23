
import React, { useState, useEffect, useMemo } from 'react';
import { Screen, Tournament, Player, Location } from '../types';
import { renderGlobalAvatar } from './ProfileScreen';
import { filterValidMatches } from '../utils';

interface HomeScreenProps {
  setScreen: (screen: Screen) => void;
  activeTournament: Tournament | null;
  players: Player[];
  locations: Location[];
  onCreateTournament: (tournament: Tournament) => void;
  onAddPlayer: (player: Player) => void;
  onUpdateTournament: (tournament: Tournament) => void;
  onCancelTournament: () => void;
  history: Tournament[];
  onViewTournament: (t: Tournament) => void;
  selectedSeason: string;
  availableSeasons: string[];
  onSelectSeason: (season: string) => void;
  attendanceMap?: Map<string, number>;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({ 
    setScreen, 
    activeTournament, 
    players, 
    locations,
    onCreateTournament,
    onAddPlayer,
    onUpdateTournament,
    onCancelTournament,
    history,
    onViewTournament,
    selectedSeason,
    availableSeasons,
    onSelectSeason,
    attendanceMap,
}) => {
  const sortedPlayersByAttendance = useMemo(() => {
    return [...players].sort((a, b) => {
      const attA = attendanceMap?.get(a.id) || 0;
      const attB = attendanceMap?.get(b.id) || 0;
      if (attB !== attA) return attB - attA;
      const ptsDiff = (b.rankingPoints || 0) - (a.rankingPoints || 0);
      if (ptsDiff !== 0) return ptsDiff;
      return `${a.name} ${a.lastName || ''}`.localeCompare(`${b.name} ${b.lastName || ''}`);
    });
  }, [players, attendanceMap]);
  const [isCreating, setIsCreating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isManagingPlayers, setIsManagingPlayers] = useState(false);
  const [playerSearchTerm, setPlayerSearchTerm] = useState('');
  
  const [date, setDate] = useState('');
  const [time, setTime] = useState('22:00');
  const [duration, setDuration] = useState(2);
  const [locationId, setLocationId] = useState('');
  const [selectedPlayers, setSelectedPlayers] = useState<string[]>([]);
  
  const [timeRemaining, setTimeRemaining] = useState<string>('');

  useEffect(() => {
    if (!activeTournament) return;
    
    const calculateTimeLeft = () => {
        const start = new Date(`${activeTournament.date}T${activeTournament.time}`);
        const now = new Date();
        const diff = start.getTime() - now.getTime();

        if (diff <= 0) {
             if (diff > -1000 * 60 * 60 * activeTournament.duration) return 'A DECORRER';
             return 'TERMINADO';
        }

        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

        if (days > 0) return `Faltam ${days}d ${hours}h`;
        if (hours > 0) return `Faltam ${hours}h ${minutes}m`;
        return `Faltam ${minutes}m`;
    };

    setTimeRemaining(calculateTimeLeft());
    const timer = setInterval(() => setTimeRemaining(calculateTimeLeft()), 60000);
    return () => clearInterval(timer);
  }, [activeTournament]);
  
  const totalGames = history.filter(t => selectedSeason === 'Global' || (t.date && t.date >= `${selectedSeason.substring(0,4)}-09-01` && t.date <= `${selectedSeason.substring(5,9)}-08-31`) || selectedSeason === 'Global').reduce((acc, t) => acc + (t.matches?.length || 0), 0);
  const totalHours = history.filter(t => selectedSeason === 'Global' || (t.date && t.date >= `${selectedSeason.substring(0,4)}-09-01` && t.date <= `${selectedSeason.substring(5,9)}-08-31`) || selectedSeason === 'Global').reduce((acc, t) => acc + t.duration, 0);
  // Note: the history passed from App is ALREADY filtered in GlobalStats, but for Home it passes all finished. Let's filter it locally or rely on App.
  // Actually, wait, App passes `tournamentHistory.filter(t => t.status === 'finished')` to Home.
  // I should filter it here by selectedSeason for the stats and 'Últimos Torneios'
  const filteredHistory = history.filter(t => {
      if (selectedSeason === 'Global') return true;
      const d = new Date(t.date);
      const year = d.getFullYear();
      const month = d.getMonth();
      const season = month >= 8 ? `${year}/${year + 1}` : `${year - 1}/${year}`;
      return season === selectedSeason;
  });

  const displayGames = filteredHistory.reduce((acc, t) => acc + filterValidMatches(t.matches || []).length, 0);
  const displayHours = filteredHistory.reduce((acc, t) => acc + t.duration, 0);

  const locationUsage: Record<string, number> = {};
  filteredHistory.forEach(t => {
    locationUsage[t.locationId] = (locationUsage[t.locationId] || 0) + 1;
  });
  const favLocationId = Object.entries(locationUsage).sort((a, b) => b[1] - a[1])[0]?.[0];
  const favLocation = locations.find(l => l.id === favLocationId)?.name || 'N/A';

  const getWinnersOfTournament = (t: Tournament) => {
    const validMatches = filterValidMatches(t.matches || []);
    if (validMatches.length === 0) return null;
    
    const stats = new Map<string, { wins: number, diff: number, pids: string[] }>();
    validMatches.forEach(m => {
        const k1 = m.team1.map(p => p.id).sort().join('-');
        const k2 = m.team2.map(p => p.id).sort().join('-');
        if (!stats.has(k1)) stats.set(k1, { wins: 0, diff: 0, pids: m.team1.map(p => p.id) });
        if (!stats.has(k2)) stats.set(k2, { wins: 0, diff: 0, pids: m.team2.map(p => p.id) });
        const s1 = stats.get(k1)!, s2 = stats.get(k2)!;
        s1.diff += (m.score1 - m.score2); s2.diff += (m.score2 - m.score1);
        if (m.score1 > m.score2) s1.wins++; else if (m.score2 > m.score1) s2.wins++;
    });
    
    const standings = Array.from(stats.values()).sort((a, b) => b.wins - a.wins || b.diff - a.diff);
    if (standings.length === 0) return null;
    
    return standings[0].pids.map(id => players.find(p => p.id === id)).filter((p): p is Player => !!p);
  };

  const initCreation = () => {
    const today = new Date().toISOString().split('T')[0];
    setDate(today);
    setSelectedPlayers([]);
    const lxIndoor = locations.find(l => l.name.toLowerCase().includes('lx indoor'));
    if (lxIndoor) setLocationId(lxIndoor.id);
    else if (locations.length > 0) setLocationId(locations[0].id);
    setIsCreating(true);
    setIsEditing(false);
  };

  const initEdit = () => {
    if (!activeTournament) return;
    setDate(activeTournament.date);
    setTime(activeTournament.time);
    setDuration(activeTournament.duration);
    setLocationId(activeTournament.locationId);
    setSelectedPlayers(activeTournament.confirmedPlayerIds);
    setIsCreating(true);
    setIsEditing(true);
  };

  const togglePlayerInActiveTournament = (id: string) => {
    if (!activeTournament) return;
    const isAlreadyConfirmed = activeTournament.confirmedPlayerIds.includes(id);
    const updatedIds = isAlreadyConfirmed 
        ? activeTournament.confirmedPlayerIds.filter(pid => pid !== id)
        : [...activeTournament.confirmedPlayerIds, id];
    onUpdateTournament({ ...activeTournament, confirmedPlayerIds: updatedIds });
  };

  const handleSubmitTournament = () => {
    if (!date || !time || !locationId) return;
    if (isEditing && activeTournament) {
        onUpdateTournament({ 
            ...activeTournament, 
            date, 
            time, 
            duration, 
            locationId, 
            confirmedPlayerIds: selectedPlayers 
        });
    } else {
        onCreateTournament({ 
            id: `t-${Date.now()}`, 
            date, 
            time, 
            duration, 
            locationId, 
            confirmedPlayerIds: selectedPlayers, 
            status: 'scheduled', 
            rosterClosed: false 
        });
    }
    setIsCreating(false);
  };

  const handleCloseRoster = () => {
    const count = activeTournament?.confirmedPlayerIds.length || 0;
    if (count !== 8 && count !== 12) {
        alert("São necessários exatamente 8 ou 12 jogadores."); return;
    }
    if (confirm("Fechar convocatória e preparar sorteio?")) {
        const format = count === 12 ? 'sobe_desce_12' : 'classic_8';
        onUpdateTournament({ ...activeTournament!, rosterClosed: true, format });
        setIsManagingPlayers(false);
    }
  };

  const StatsSection = (
    <section className="grid grid-cols-3 gap-3">
      <div className="bg-card-dark p-4 rounded-2xl border border-white/5 flex flex-col items-center shadow-sm">
        <span className="material-symbols-outlined text-primary mb-1">sports_tennis</span>
        <span className="text-xl font-bold text-white">{displayGames}</span>
        <span className="text-[9px] font-bold text-gray-500 uppercase tracking-wider">Jogos</span>
      </div>
      <div className="bg-card-dark p-4 rounded-2xl border border-white/5 flex flex-col items-center shadow-sm">
        <span className="material-symbols-outlined text-purple-400 mb-1">schedule</span>
        <span className="text-xl font-bold text-white">{displayHours}h</span>
        <span className="text-[9px] font-bold text-gray-500 uppercase tracking-wider">Tempo</span>
      </div>
      <button 
        onClick={() => setScreen(Screen.LOCATIONS)}
        className="bg-card-dark p-4 rounded-2xl border border-white/5 flex flex-col items-center shadow-sm overflow-hidden active:scale-95 transition-all group"
      >
        <span className="material-symbols-outlined text-emerald-400 mb-1 group-hover:scale-110 transition-transform">star</span>
        <span className="text-[10px] font-bold text-white text-center truncate w-full">{favLocation}</span>
        <span className="text-[9px] font-bold text-gray-500 uppercase tracking-wider">Clube</span>
      </button>
    </section>
  );

  const SeasonSelector = (
    <div className="relative z-30">
        <select 
            value={selectedSeason} 
            onChange={(e) => onSelectSeason(e.target.value)}
            className="bg-card-dark/80 backdrop-blur-sm border border-white/10 text-xs font-bold text-primary rounded-xl pl-3 pr-8 py-2 appearance-none outline-none focus:border-primary/50 shadow-lg"
        >
            <option value="Global">Global</option>
            {availableSeasons.map(s => <option key={s} value={s}>Época {s}</option>)}
        </select>
        <span className="material-symbols-outlined absolute right-2 top-1/2 -translate-y-1/2 text-[14px] text-gray-500 pointer-events-none">expand_more</span>
    </div>
  );

  if (isCreating) {
    return (
        <div className="flex flex-col gap-6 p-4 pb-32 animate-fade-in min-h-screen bg-background-dark relative z-20">
            <header className="flex items-center justify-between">
                <button onClick={() => setIsCreating(false)} className="size-10 rounded-full flex items-center justify-center bg-white/5"><span className="material-symbols-outlined text-white">close</span></button>
                <h2 className="text-lg font-bold">{isEditing ? 'Editar Torneio' : 'Novo Torneio'}</h2>
                <div className="w-10"></div>
            </header>
            <div className="space-y-5">
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Data</label>
                        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full bg-card-dark border border-white/10 rounded-xl px-4 py-3 text-white" />
                    </div>
                    <div className="space-y-2">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Hora</label>
                        <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="w-full bg-card-dark border border-white/10 rounded-xl px-4 py-3 text-white" />
                    </div>
                </div>
                <div className="space-y-2">
                    <div className="flex justify-between"><label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Duração</label><span className="text-xs font-bold text-primary">{duration}h</span></div>
                    <input type="range" min="1" max="4" step="0.5" value={duration} onChange={(e) => setDuration(parseFloat(e.target.value))} className="w-full accent-primary h-2 bg-card-dark rounded-lg appearance-none cursor-pointer" />
                </div>
                <div className="space-y-2">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Local</label>
                    <select value={locationId} onChange={(e) => setLocationId(e.target.value)} className="w-full bg-card-dark border border-white/10 rounded-xl px-4 py-3 text-white appearance-none">
                        {locations.map(loc => <option key={loc.id} value={loc.id}>{loc.name}</option>)}
                    </select>
                </div>
                {!isEditing && (
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Confirmados Iniciais ({selectedPlayers.length})</label>
                          <span className="text-[9px] text-gray-500">por presenças</span>
                        </div>
                        <div className="grid grid-cols-4 gap-2">
                            {sortedPlayersByAttendance.map(p => {
                              const pres = attendanceMap?.get(p.id) || 0;
                              return (
                                <button key={p.id} onClick={() => { if(selectedPlayers.includes(p.id)) setSelectedPlayers(selectedPlayers.filter(i => i !== p.id)); else setSelectedPlayers([...selectedPlayers, p.id]); }} className={`flex flex-col items-center p-2 rounded-xl border transition-all ${selectedPlayers.includes(p.id) ? 'bg-primary/20 border-primary' : 'bg-card-dark border-transparent opacity-70'}`}>
                                    {renderGlobalAvatar(p, 'size-8')}
                                    <span className="text-[9px] font-bold truncate w-full text-center mt-1">{p.nickname || p.name.split(' ')[0]}</span>
                                    <span className="text-[8px] text-gray-400 tabular-nums">{pres} pres.</span>
                                </button>
                              );
                            })}
                        </div>
                    </div>
                )}
            </div>
            <button onClick={handleSubmitTournament} className="mt-auto w-full bg-primary text-background-dark font-bold py-4 rounded-xl">{isEditing ? 'Guardar Alterações' : 'Criar Torneio'}</button>
        </div>
    );
  }

  if (activeTournament) {
    const loc = locations.find(l => l.id === activeTournament.locationId);
    const locName = loc?.name || 'Local Desconhecido';
    const confirmedCount = activeTournament.confirmedPlayerIds.length;
    const isLive = activeTournament.status === 'live';
    const isRosterClosed = activeTournament.rosterClosed;
    const isQuorumReached = confirmedCount === 8 || confirmedCount === 12;
    const targetCount = confirmedCount <= 8 ? 8 : 12;
    const progress = Math.min(100, (confirmedCount / targetCount) * 100);

    return (
        <div className="flex flex-col gap-6 p-4 pb-32 animate-fade-in relative">
            {isManagingPlayers && (
                <div className="fixed inset-0 z-[60] bg-background-dark flex flex-col animate-fade-in p-4">
                    <header className="flex items-center justify-between mb-4">
                        <h2 className="text-xl font-bold">Gerir Jogadores ({confirmedCount}/{targetCount})</h2>
                        <button onClick={() => setIsManagingPlayers(false)} className="size-10 rounded-full bg-white/5 flex items-center justify-center"><span className="material-symbols-outlined">close</span></button>
                    </header>
                    
                    <div className="flex-1 overflow-y-auto grid grid-cols-3 gap-3 pb-40 hide-scrollbar content-start">
                        {sortedPlayersByAttendance.filter(p => (p.nickname || p.name).toLowerCase().includes(playerSearchTerm.toLowerCase())).map(p => {
                            const isConfirmed = activeTournament.confirmedPlayerIds.includes(p.id);
                            const pres = attendanceMap?.get(p.id) || 0;
                            return (
                                <button 
                                    key={p.id} 
                                    onClick={() => togglePlayerInActiveTournament(p.id)} 
                                    className={`aspect-square relative rounded-3xl border-2 flex flex-col items-center justify-center gap-1.5 p-2 transition-all duration-200 active:scale-95 ${
                                        isConfirmed 
                                        ? 'bg-primary/20 border-primary shadow-[0_0_15px_rgba(96,122,251,0.2)]' 
                                        : 'bg-card-dark border-white/5 hover:border-white/10'
                                    }`}
                                >
                                    {isConfirmed && (
                                        <div className="absolute top-2 right-2 size-5 bg-primary text-background-dark rounded-full flex items-center justify-center shadow-sm z-10">
                                            <span className="material-symbols-outlined text-[14px] font-black">check</span>
                                        </div>
                                    )}
                                    
                                    <div className={isConfirmed ? 'scale-105 transition-transform' : 'opacity-85'}>
                                        {renderGlobalAvatar(p, 'size-12')}
                                    </div>
                                    
                                    <span className={`text-[10px] font-black uppercase tracking-tight truncate w-full text-center leading-none ${isConfirmed ? 'text-white' : 'text-gray-400'}`}>
                                        {p.nickname || p.name.split(' ')[0]}
                                    </span>
                                    <span className="text-[8px] font-bold text-gray-500 tabular-nums leading-none">
                                      {pres} pres.
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    <div className="absolute bottom-4 left-4 right-4 safe-area-bottom pb-28">
                         {isQuorumReached && (
                             <button onClick={handleCloseRoster} className="w-full bg-emerald-500 text-background-dark font-black py-4 rounded-2xl">FECHAR CONVOCATÓRIA</button>
                         )}
                    </div>
                </div>
            )}
            
            <header className="flex justify-between items-start gap-2">
                <div className="flex gap-3 items-center min-w-0">
                    <img src="/favicon.svg" className="w-14 h-14 object-contain shrink-0" alt="Logo" />
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight mb-1 leading-none">Padel <br/><span className="text-primary">Manager</span></h1>
                        <p className="text-slate-400 text-xs mt-1">{isLive ? 'Em direto!' : 'Fase de convocatória'}</p>
                    </div>
                </div>
                <button
                  type="button"
                  onClick={() => setScreen(Screen.SETTINGS)}
                  aria-label="Configurações"
                  className="min-w-[40px] min-h-[40px] rounded-xl bg-card-dark/80 border border-white/10 flex items-center justify-center text-gray-300 hover:text-white active:scale-95 transition-all shrink-0"
                >
                  <span className="material-symbols-outlined text-[20px]">settings</span>
                </button>
            </header>

            {StatsSection}

            <section className="relative overflow-hidden rounded-3xl min-h-[280px] flex flex-col justify-end bg-card-dark border border-white/10 p-5 shadow-2xl">
                {loc?.imageUrl && <img src={loc.imageUrl} className="absolute inset-0 w-full h-full object-cover opacity-40" alt={locName} />}
                <div className="relative z-10 space-y-4">
                    <div className="flex justify-between items-center">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${isLive ? 'bg-red-500 text-white animate-pulse' : 'bg-primary text-background-dark'}`}>
                            {isLive ? 'LIVE' : 'AGENDADO'}
                        </span>
                        <span className="text-xs font-black text-white">{timeRemaining}</span>
                    </div>
                    
                    <div>
                        <h3 className="text-2xl font-black text-white leading-tight">{locName}</h3>
                        <p className="text-gray-400 text-xs font-bold">{new Date(activeTournament.date).toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long' })} • {activeTournament.time}</p>
                    </div>

                    {!isLive && (
                        <div className="space-y-2">
                            <div className="flex justify-between items-end">
                                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Convocatória</span>
                                <span className={`text-[10px] font-black uppercase ${isQuorumReached ? 'text-emerald-400' : 'text-primary'}`}>
                                    {isQuorumReached ? 'QUORUM ATINGIDO' : `Faltam ${targetCount - confirmedCount} jogadores`}
                                </span>
                            </div>
                            <div className="h-2 w-full bg-white/10 rounded-full overflow-hidden">
                                <div 
                                    className={`h-full transition-all duration-500 ease-out ${isQuorumReached ? 'bg-emerald-500' : 'bg-primary'}`}
                                    style={{ width: `${progress}%` }}
                                />
                            </div>
                            <div className="flex justify-between text-[8px] font-black text-gray-500 uppercase">
                                <span>{confirmedCount} Confirmados</span>
                                <span>{targetCount} Necessários</span>
                            </div>
                        </div>
                    )}
                </div>
            </section>

            {isLive ? (
                <button onClick={() => setScreen(Screen.LIVE_GAME)} className="w-full bg-primary text-background-dark font-black py-5 rounded-2xl shadow-xl shadow-primary/20 flex items-center justify-center gap-2">
                    <span className="material-symbols-outlined font-black">sports_tennis</span>
                    IR PARA JOGO
                </button>
            ) : (
                <div className="space-y-3">
                    {isRosterClosed ? (
                        <button onClick={() => setScreen(Screen.TEAM_SETUP)} className="w-full bg-emerald-500 text-background-dark font-black py-5 rounded-2xl shadow-xl shadow-emerald-500/20 flex items-center justify-center gap-2">
                            <span className="material-symbols-outlined font-black">shuffle</span>
                            REALIZAR SORTEIO
                        </button>
                    ) : (
                        <button onClick={() => setIsManagingPlayers(true)} className="w-full bg-white/5 border border-white/10 font-bold py-5 rounded-2xl flex items-center justify-center gap-2 active:bg-white/10 transition-all">
                            <span className="material-symbols-outlined font-black">group_add</span>
                            GERIR CONVOCATÓRIA
                        </button>
                    )}
                    
                    <div className="grid grid-cols-2 gap-3">
                        <button onClick={initEdit} className="bg-card-dark border border-white/10 text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-2 active:scale-95 transition-all">
                            <span className="material-symbols-outlined text-lg">edit</span>
                            Editar
                        </button>
                        <button onClick={onCancelTournament} className="bg-red-500/10 border border-red-500/20 text-red-500 font-bold py-4 rounded-2xl flex items-center justify-center gap-2 active:scale-95 transition-all">
                            <span className="material-symbols-outlined text-lg">delete</span>
                            Cancelar
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 p-4 pb-32 animate-fade-in min-h-screen">
        <header className="flex justify-between items-start gap-2">
            <div className="flex gap-3 items-center min-w-0">
                <img src="/favicon.svg" className="w-14 h-14 object-contain shrink-0" alt="Logo" />
                <div>
                    <h1 className="text-3xl font-bold tracking-tight leading-none">Padel <br/><span className="text-primary">Manager</span></h1>
                    <p className="text-slate-400 text-xs mt-1">Pronto para o próximo jogo?</p>
                </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {SeasonSelector}
              <button
                type="button"
                onClick={() => setScreen(Screen.SETTINGS)}
                aria-label="Configurações"
                className="min-w-[40px] min-h-[40px] rounded-xl bg-card-dark/80 border border-white/10 flex items-center justify-center text-gray-300 hover:text-white active:scale-95 transition-all"
              >
                <span className="material-symbols-outlined text-[20px]">settings</span>
              </button>
            </div>
        </header>

        {StatsSection}

        <section className="bg-card-dark/50 border border-white/5 rounded-[2.5rem] p-8 flex flex-col items-center text-center gap-6 shadow-xl">
             <div className="size-20 bg-primary/10 rounded-full flex items-center justify-center">
                <span className="material-symbols-outlined text-4xl text-primary animate-bounce">event_available</span>
             </div>
             <div>
                <h3 className="text-xl font-black text-white">Nenhum jogo agendado</h3>
                <p className="text-gray-500 text-sm mt-2">Dá o primeiro passo e organiza o próximo torneio para o teu grupo.</p>
             </div>
             <button 
                onClick={initCreation} 
                className="w-full bg-primary text-background-dark font-black py-4 rounded-2xl flex items-center justify-center gap-2 shadow-lg shadow-primary/10 active:scale-95 transition-all"
             >
                <span className="material-symbols-outlined font-black">add</span>
                AGENDAR TORNEIO
             </button>
        </section>

        <section className="flex flex-col gap-4">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-500">Últimos Torneios</h3>
              <button onClick={() => setScreen(Screen.TOURNAMENT_HISTORY)} className="text-[10px] font-black text-primary uppercase tracking-widest">Ver Tudo</button>
            </div>
            <div className="flex flex-col gap-3">
                {filteredHistory.slice(0, 3).map((t) => {
                    const winners = getWinnersOfTournament(t);
                    return (
                        <button key={t.id} onClick={() => onViewTournament(t)} className="flex items-center justify-between p-4 bg-card-dark rounded-2xl border border-white/5 active:bg-white/5 transition-all group">
                            <div className="flex items-center gap-4 flex-1">
                                <div className="size-10 rounded-xl bg-white/5 flex flex-col items-center justify-center shrink-0">
                                    <span className="text-[9px] font-black text-gray-500 uppercase">{new Date(t.date).toLocaleDateString('pt-PT', { month: 'short' })}</span>
                                    <span className="text-sm font-black text-white">{new Date(t.date).getDate()}</span>
                                </div>
                                <div className="text-left truncate">
                                    <p className="text-sm font-black text-white leading-tight truncate">{locations.find(l => l.id === t.locationId)?.name || 'Local'}</p>
                                    <p className="text-[9px] text-gray-500 font-bold uppercase tracking-widest">{t.time} • {t.duration}h</p>
                                </div>
                            </div>
                            
                            <div className="flex items-center gap-3">
                                {winners && (
                                    <div className="flex gap-2">
                                        {winners.map(p => (
                                            <div key={p.id} className="flex flex-col items-center gap-0.5">
                                                {renderGlobalAvatar(p, 'size-7 ring-1 ring-white/10')}
                                                <span className="text-[6px] font-black text-white/40 uppercase tracking-tighter truncate w-8 text-center">{p.nickname || p.name.split(' ')[0]}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                                <span className="material-symbols-outlined text-gray-700 group-hover:text-primary transition-colors">chevron_right</span>
                            </div>
                        </button>
                    );
                })}
            </div>
        </section>
    </div>
  );
};
