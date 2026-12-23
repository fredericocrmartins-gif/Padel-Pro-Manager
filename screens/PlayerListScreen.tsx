
import React, { useState, useMemo } from 'react';
import { Screen, Player } from '../types';
import { renderGlobalAvatar } from './ProfileScreen';
import { LEVEL_RING_LEGEND } from '../utils';

interface PlayerMetrics {
  podiums: number;
  wins: number;
  games: number;
  winRate: number;
}

type PlayerSortMode = 'presencas' | 'ranking' | 'vitorias' | 'podios' | 'winRate' | 'nome';

interface PlayerListProps {
  setScreen: (screen: Screen) => void;
  players?: Player[];
  onPlayerClick?: (id: string) => void;
  onAddPlayer?: (player: Player) => void;
  onUpdatePlayer?: (player: Player) => void;
  onDeletePlayer?: (id: string) => void;
  selectedSeason: string;
  availableSeasons: string[];
  onSelectSeason: (season: string) => void;
  attendanceMap?: Map<string, number>;
  playerMetricsMap?: Map<string, PlayerMetrics>;
}

const PRESET_COLORS = [
  'bg-blue-600', 'bg-emerald-600', 'bg-purple-600', 
  'bg-orange-600', 'bg-rose-600', 'bg-cyan-600', 
  'bg-amber-600', 'bg-indigo-600', 'bg-lime-600',
  'bg-pink-600'
];

export const PlayerListScreen: React.FC<PlayerListProps> = ({
  setScreen,
  players = [],
  onPlayerClick,
  onAddPlayer,
  onUpdatePlayer,
  onDeletePlayer,
  selectedSeason,
  availableSeasons,
  onSelectSeason,
  attendanceMap,
  playerMetricsMap,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortMode, setSortMode] = useState<PlayerSortMode>('presencas');
  const [isAdding, setIsAdding] = useState(false);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [nickname, setNickname] = useState('');
  const [hand, setHand] = useState<'Destro' | 'Canhoto'>('Destro');
  const [image, setImage] = useState('');
  const [selectedColor, setSelectedColor] = useState(PRESET_COLORS[0]);

  const filteredPlayers = useMemo(() => {
    return players.filter(p => {
        const fullName = `${p.name} ${p.lastName || ''} ${p.nickname || ''}`.toLowerCase();
        return fullName.includes(searchTerm.toLowerCase());
    }).sort((a, b) => {
        const attA = attendanceMap?.get(a.id) || 0;
        const attB = attendanceMap?.get(b.id) || 0;
        const mA = playerMetricsMap?.get(a.id);
        const mB = playerMetricsMap?.get(b.id);
        const ptsA = a.rankingPoints || 1000;
        const ptsB = b.rankingPoints || 1000;
        const nameA = `${a.name} ${a.lastName || ''}`.toLowerCase();
        const nameB = `${b.name} ${b.lastName || ''}`.toLowerCase();

        if (sortMode === 'presencas') return attB - attA || ptsB - ptsA || nameA.localeCompare(nameB);
        if (sortMode === 'ranking') return ptsB - ptsA || attB - attA || nameA.localeCompare(nameB);
        if (sortMode === 'vitorias') return (mB?.wins || 0) - (mA?.wins || 0) || ptsB - ptsA;
        if (sortMode === 'podios') return (mB?.podiums || 0) - (mA?.podiums || 0) || ptsB - ptsA;
        if (sortMode === 'winRate') return (mB?.winRate || 0) - (mA?.winRate || 0) || (mB?.games || 0) - (mA?.games || 0);
        return nameA.localeCompare(nameB);
    });
  }, [players, searchTerm, sortMode, attendanceMap, playerMetricsMap]);

  const handleSave = () => {
      if (!firstName.trim()) return;
      const playerData: Player = { 
        id: `p-${Date.now()}`, 
        name: firstName, 
        lastName, 
        nickname, 
        hand,
        level: 'Nível 3', 
        image: image.trim(),
        backgroundColor: selectedColor
      };
      if (onAddPlayer) onAddPlayer(playerData);
      setIsAdding(false);
      resetForm();
  };

  const resetForm = () => {
    setFirstName(''); 
    setLastName(''); 
    setNickname(''); 
    setHand('Destro');
    setImage(''); 
    setSelectedColor(PRESET_COLORS[0]);
  };

  return (
    <div className="flex flex-col gap-3 px-4 pb-24 animate-fade-in">
      <div className="py-2 flex items-center justify-between">
          <h2 className="text-3xl font-bold leading-tight">Total de {players.length} <br/> <span className="text-primary">Jogadores</span></h2>
          <div className="relative z-30">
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
      </div>
      
      {!isAdding && (
          <div className="space-y-2.5 mb-2">
            <div className="relative">
                <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-gray-500">search</span>
                <input className="w-full bg-card-dark border border-white/5 rounded-2xl pl-12 pr-4 py-3.5 text-sm text-white focus:ring-2 focus:ring-primary/50 outline-none transition-all" placeholder="Pesquisar por nome..." type="text" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            </div>

            <div className="flex gap-1.5 overflow-x-auto hide-scrollbar pb-0.5">
              {[
                { id: 'presencas' as const, label: 'Presenças' },
                { id: 'ranking' as const, label: 'Ranking' },
                { id: 'vitorias' as const, label: 'Vitórias' },
                { id: 'podios' as const, label: 'Pódios' },
                { id: 'winRate' as const, label: '% WR' },
                { id: 'nome' as const, label: 'Nome' },
              ].map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSortMode(opt.id)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap border transition-all min-h-[34px] ${
                    sortMode === opt.id
                      ? 'bg-primary text-background-dark border-primary'
                      : 'bg-card-dark text-gray-400 border-white/5'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-2 px-1">
              <span className="text-[9px] font-bold text-gray-500 uppercase tracking-wider shrink-0">Anel:</span>
              <div className="flex items-center gap-2.5 overflow-x-auto hide-scrollbar">
                {LEVEL_RING_LEGEND.map(item => (
                  <div key={item.level} className="flex items-center gap-1 text-[9px] text-gray-400 whitespace-nowrap">
                    <span className={`size-1.5 rounded-full ${item.dot}`} />
                    <span>{item.level}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
      )}

      {isAdding ? (
          <div className="bg-card-dark p-6 rounded-3xl border border-primary/30 shadow-lg animate-fade-in-up">
              <h3 className="font-bold text-white mb-6 uppercase tracking-widest text-xs">Novo Jogador</h3>
              <div className="space-y-6">
                  <div className="flex flex-col items-center gap-4">
                    {renderGlobalAvatar({ id: 'temp', name: firstName || 'J', lastName: lastName || 'P', image: image, backgroundColor: selectedColor }, 'size-20')}
                    <div className="w-full space-y-2">
                        <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">Cor do Avatar</label>
                        <div className="grid grid-cols-5 gap-2">
                            {PRESET_COLORS.map(color => (
                                <button key={color} onClick={() => setSelectedColor(color)} className={`size-8 rounded-full ${color} border-2 ${selectedColor === color ? 'border-primary scale-110 shadow-lg' : 'border-transparent opacity-50'}`}></button>
                            ))}
                        </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-3">
                          <input type="text" placeholder="Nome" value={firstName} onChange={(e) => setFirstName(e.target.value)} className="w-full bg-background-dark border border-white/10 rounded-xl px-4 py-3 text-white text-sm" />
                          <input type="text" placeholder="Apelido" value={lastName} onChange={(e) => setLastName(e.target.value)} className="w-full bg-background-dark border border-white/10 rounded-xl px-4 py-3 text-white text-sm" />
                      </div>
                      
                      <input type="text" placeholder="Alcunha (Opcional)" value={nickname} onChange={(e) => setNickname(e.target.value)} className="w-full bg-background-dark border border-white/10 rounded-xl px-4 py-3 text-white text-sm" />
                      
                      <div className="space-y-2">
                          <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">Mão de Jogo</label>
                          <div className="flex bg-background-dark rounded-xl p-1 border border-white/10">
                              <button 
                                onClick={() => setHand('Destro')}
                                className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${hand === 'Destro' ? 'bg-primary text-background-dark shadow-md' : 'text-gray-500'}`}
                              >
                                Destro
                              </button>
                              <button 
                                onClick={() => setHand('Canhoto')}
                                className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${hand === 'Canhoto' ? 'bg-primary text-background-dark shadow-md' : 'text-gray-500'}`}
                              >
                                Canhoto
                              </button>
                          </div>
                      </div>

                      <input type="text" placeholder="URL da Foto (Opcional)" value={image} onChange={(e) => setImage(e.target.value)} className="w-full bg-background-dark border border-white/10 rounded-xl px-4 py-3 text-white text-sm" />
                  </div>
                  
                  <div className="flex gap-3 pt-4">
                      <button onClick={() => setIsAdding(false)} className="flex-1 py-3 text-gray-500 font-bold text-sm">Cancelar</button>
                      <button onClick={handleSave} className="flex-1 py-3 bg-primary text-background-dark rounded-xl font-bold text-sm shadow-xl shadow-primary/20">Criar Jogador</button>
                  </div>
              </div>
          </div>
      ) : (
        <div className="flex flex-col gap-3">
            {filteredPlayers.map((p, idx) => {
              const pres = attendanceMap?.get(p.id) || 0;
              const metrics = playerMetricsMap?.get(p.id);
              const pts = p.rankingPoints || 1000;
              return (
                <div key={p.id} className="group relative flex items-center justify-between p-3.5 rounded-2xl bg-card-dark shadow-sm ring-1 ring-white/5 hover:ring-primary/50 transition-all overflow-hidden">
                    <div className="flex items-center gap-3.5 cursor-pointer flex-1 min-w-0" onClick={() => onPlayerClick && onPlayerClick(p.id)}>
                        <div className="relative shrink-0">
                            {renderGlobalAvatar(p, 'size-12')}
                            <div className="absolute -top-1 -left-1 bg-background-dark px-1.5 py-0.5 rounded-md border border-white/10"><span className="text-[8px] font-black text-gray-400 tabular-nums">{idx + 1}º</span></div>
                        </div>
                        <div className="flex flex-col min-w-0">
                            <p className="text-sm font-bold text-white leading-tight truncate">{p.name} {p.lastName}</p>
                            <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-gray-400 tabular-nums flex-wrap">
                                <span className="font-bold text-primary">{pres} pres.</span>
                                <span className="text-gray-600">·</span>
                                <span>{pts} pts</span>
                                {metrics && metrics.games > 0 && (
                                  <>
                                    <span className="text-gray-600">·</span>
                                    <span>{metrics.winRate}% WR</span>
                                  </>
                                )}
                                {sortMode === 'podios' && metrics && (
                                  <>
                                    <span className="text-gray-600">·</span>
                                    <span className="text-amber-400 font-bold">{metrics.podiums} pód.</span>
                                  </>
                                )}
                                {sortMode === 'vitorias' && metrics && (
                                  <>
                                    <span className="text-gray-600">·</span>
                                    <span className="text-emerald-400 font-bold">{metrics.wins}V</span>
                                  </>
                                )}
                            </div>
                        </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                        <button 
                          onClick={(e) => { e.stopPropagation(); onDeletePlayer?.(p.id); }}
                          className="p-2 text-gray-700 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                        >
                          <span className="material-symbols-outlined text-lg">delete</span>
                        </button>
                        <span className="material-symbols-outlined text-gray-700 group-hover:text-primary transition-colors cursor-pointer" onClick={() => onPlayerClick && onPlayerClick(p.id)}>chevron_right</span>
                    </div>
                </div>
              );
            })}
        </div>
      )}
      {!isAdding && (
          <div className="fixed bottom-24 right-6 z-30"><button onClick={() => setIsAdding(true)} className="flex items-center justify-center size-14 rounded-full bg-primary text-background-dark shadow-lg shadow-primary/30 active:scale-95 transition-all"><span className="material-symbols-outlined text-[32px] font-bold">add</span></button></div>
      )}
    </div>
  );
};
