import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Player, Tournament, Location } from '../types';
import {
  RecapPeriodMode,
  PlayerRecapData,
  getAllCivilYears,
  getAllSeasons,
  getSeason,
  getLevelRingClasses,
  computePlayerRecap,
  buildRecapShareText,
} from '../utils';

interface PlayerRecapModalProps {
  playerId: string;
  players: Player[];
  fullHistory: Tournament[];
  locations: Location[];
  initialSeason?: string;
  onClose: () => void;
}

const SLIDE_DURATION_MS = 6500;
const TOTAL_SLIDES = 8;

const PRESET_COLORS = [
  'bg-blue-600',
  'bg-emerald-600',
  'bg-purple-600',
  'bg-orange-600',
  'bg-rose-600',
  'bg-cyan-600',
  'bg-amber-600',
  'bg-indigo-600',
  'bg-lime-600',
  'bg-pink-600',
];

const HEX_COLOR_MAP: Record<string, string> = {
  'bg-blue-600': '#2563eb',
  'bg-emerald-600': '#059669',
  'bg-purple-600': '#9333ea',
  'bg-orange-600': '#ea580c',
  'bg-rose-600': '#e11d48',
  'bg-cyan-600': '#0891b2',
  'bg-amber-600': '#d97706',
  'bg-indigo-600': '#4f46e5',
  'bg-lime-600': '#65a30d',
  'bg-pink-600': '#db2777',
};

const getColorForId = (id: string) => {
  const sum = id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return PRESET_COLORS[sum % PRESET_COLORS.length];
};

const getHexColorForPlayer = (p: Player) => {
  const cls = p.backgroundColor || getColorForId(p.id);
  return HEX_COLOR_MAP[cls] || '#607AFB';
};

const getInitials = (p: { name: string; lastName?: string }) => {
  const first = p.name?.[0] || '';
  const last = p.lastName?.[0] || '';
  return (first + last).toUpperCase() || 'P';
};

const RecapAvatar: React.FC<{ player: Player; sizeClass?: string }> = ({
  player,
  sizeClass = 'size-14',
}) => {
  const [imgError, setImgError] = useState(false);
  const usePlaceholder = !player.image || player.image.trim() === '' || imgError;
  const ringCls = getLevelRingClasses(player.level, player.rankingPoints);

  useEffect(() => {
    setImgError(false);
  }, [player.image]);

  if (usePlaceholder) {
    const bgColor = player.backgroundColor || getColorForId(player.id);
    return (
      <div
        className={`${sizeClass} rounded-full ${bgColor} flex items-center justify-center border-2 ${ringCls} text-white shadow-xl shrink-0 relative overflow-hidden`}
      >
        <span className="material-symbols-outlined absolute text-[320%] opacity-25 pointer-events-none rotate-[-15deg] translate-x-2 translate-y-2 select-none">
          sports_tennis
        </span>
        <span className="relative z-10 text-[42%] font-black tracking-tight select-none drop-shadow">
          {getInitials(player)}
        </span>
      </div>
    );
  }

  return (
    <img
      src={player.image}
      alt={`${player.name} Avatar`}
      referrerPolicy="no-referrer"
      onError={() => setImgError(true)}
      className={`${sizeClass} rounded-full object-cover border-2 ${ringCls} shadow-xl shrink-0`}
    />
  );
};

const AnimatedNumber: React.FC<{
  value: number;
  start?: number;
  duration?: number;
  suffix?: string;
  prefix?: string;
  decimals?: number;
  className?: string;
}> = ({
  value,
  start = 0,
  duration = 700,
  suffix = '',
  prefix = '',
  decimals = 0,
  className = '',
}) => {
  const [display, setDisplay] = useState<number>(start);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setDisplay(value);
      return;
    }

    let rafId = 0;
    let startTime = 0;

    const step = (ts: number) => {
      if (!startTime) startTime = ts;
      const elapsed = ts - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = start + (value - start) * eased;
      setDisplay(current);
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    setDisplay(start);
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [value, start, duration]);

  const formatted =
    decimals > 0 ? display.toFixed(decimals) : Math.round(display).toString();

  return (
    <span className={`tabular-nums ${className}`}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
};

const ACCENT_HEX: Record<PlayerRecapData['archetype']['accent'], string> = {
  primary: '#607AFB',
  amber: '#f59e0b',
  emerald: '#10b981',
  rose: '#f43f5e',
  violet: '#8b5cf6',
  cyan: '#06b6d4',
};

const drawRoundedRect = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
};

const generateRecapCardBlob = async (recap: PlayerRecapData): Promise<Blob | null> => {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const accent = ACCENT_HEX[recap.archetype.accent] || '#607AFB';

  // Fundo principal
  const grad = ctx.createLinearGradient(0, 0, 1080, 1920);
  grad.addColorStop(0, '#0f1323');
  grad.addColorStop(0.55, '#171e38');
  grad.addColorStop(1, '#0b0e1a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1080, 1920);

  // Halo decorativo suave
  const rad = ctx.createRadialGradient(540, 380, 60, 540, 380, 520);
  rad.addColorStop(0, `${accent}44`);
  rad.addColorStop(1, 'rgba(15,19,35,0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, 1080, 1000);

  // Topo
  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = '700 34px Lexend, sans-serif';
  ctx.fillText('PADEL PRO RECAP', 540, 140);

  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = '600 32px Lexend, sans-serif';
  ctx.fillText(recap.periodLabel, 540, 192);

  // Avatar circular (iniciais seguras para evitar taint CORS)
  ctx.beginPath();
  ctx.arc(540, 390, 130, 0, Math.PI * 2);
  ctx.fillStyle = getHexColorForPlayer(recap.player);
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 92px Lexend, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(getInitials(recap.player), 540, 395);
  ctx.textBaseline = 'alphabetic';

  // Nome & Título
  const displayName = recap.player.nickname || recap.player.name;
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 68px Lexend, sans-serif';
  ctx.fillText(displayName, 540, 610);

  ctx.fillStyle = accent;
  ctx.font = '800 54px Lexend, sans-serif';
  ctx.fillText(recap.archetype.title, 540, 695);

  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.font = '500 30px Lexend, sans-serif';
  ctx.fillText(recap.archetype.subtitle.slice(0, 56), 540, 750);

  // Grid 2x2 de métricas
  const boxes = [
    { label: 'Jogos', value: `${recap.totalMatches}`, sub: `${recap.totalTournaments} torneios` },
    { label: 'Vitórias', value: `${recap.winRate}%`, sub: `${recap.totalWins}V / ${recap.totalLosses}D` },
    {
      label: 'Pódios',
      value: `${recap.podiums}`,
      sub: `1º:${recap.placements[1]}  2º:${recap.placements[2]}  3º:${recap.placements[3]}`,
    },
    {
      label: 'Ranking',
      value: `${recap.eloEnd}`,
      sub: `${recap.eloDelta >= 0 ? '+' : ''}${recap.eloDelta} pts`,
    },
  ];

  boxes.forEach((b, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 90 + col * 470;
    const y = 840 + row * 235;
    drawRoundedRect(ctx, x, y, 430, 200, 36);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '600 26px Lexend, sans-serif';
    ctx.fillText(b.label, x + 215, y + 60);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 72px Lexend, sans-serif';
    ctx.fillText(b.value, x + 215, y + 135);

    ctx.fillStyle = accent;
    ctx.font = '600 24px Lexend, sans-serif';
    ctx.fillText(b.sub, x + 215, y + 174);
  });

  // Destaques de relações
  const rows: { label: string; value: string }[] = [];
  if (recap.bestPartner) {
    const name = recap.bestPartner.player.nickname || recap.bestPartner.player.name.split(' ')[0];
    rows.push({ label: 'Melhor Dupla', value: `${name} (${recap.bestPartner.winRate}% WR)` });
  }
  if (recap.biggestVictim && recap.biggestVictim.balance > 0) {
    const name = recap.biggestVictim.player.nickname || recap.biggestVictim.player.name.split(' ')[0];
    rows.push({ label: 'Freguês Oficial', value: `${name} (+${recap.biggestVictim.balance})` });
  }
  if (recap.biggestNemesis && recap.biggestNemesis.balance < 0) {
    const name = recap.biggestNemesis.player.nickname || recap.biggestNemesis.player.name.split(' ')[0];
    rows.push({ label: 'Pesadelo no Vidro', value: `${name} (${recap.biggestNemesis.balance})` });
  }
  if (recap.maxWinStreak > 0) {
    rows.push({ label: 'Maior Sequência', value: `${recap.maxWinStreak} vitórias seguidas` });
  }

  let curY = 1380;
  rows.slice(0, 4).forEach(r => {
    drawRoundedRect(ctx, 90, curY, 900, 92, 24);
    ctx.fillStyle = 'rgba(28,34,58,0.85)';
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '600 28px Lexend, sans-serif';
    ctx.fillText(r.label, 130, curY + 56);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 30px Lexend, sans-serif';
    ctx.fillText(r.value, 950, curY + 56);
    curY += 110;
  });

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.font = '600 24px Lexend, sans-serif';
  ctx.fillText('Padel Pro Manager', 540, 1850);

  return new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
};

export const PlayerRecapModal: React.FC<PlayerRecapModalProps> = ({
  playerId,
  players,
  fullHistory,
  locations,
  initialSeason = 'Global',
  onClose,
}) => {
  const civilYears = useMemo(() => getAllCivilYears(fullHistory), [fullHistory]);
  const seasons = useMemo(() => getAllSeasons(fullHistory), [fullHistory]);

  const initialMode: RecapPeriodMode =
    initialSeason === 'Global' ? 'civil_year' : 'season';
  const initialValue =
    initialMode === 'civil_year'
      ? civilYears[0] || new Date().getFullYear().toString()
      : initialSeason || getSeason(new Date().toISOString());

  const [mode, setMode] = useState<RecapPeriodMode>(initialMode);
  const [periodValue, setPeriodValue] = useState<string>(initialValue);
  const [slideIndex, setSlideIndex] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const timerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setFeedbackMsg(msg);
    window.setTimeout(() => setFeedbackMsg(prev => (prev === msg ? null : prev)), 2600);
  }, []);

  const recap = useMemo(
    () => computePlayerRecap(playerId, players, fullHistory, locations, mode, periodValue),
    [playerId, players, fullHistory, locations, mode, periodValue]
  );

  const handleModeChange = (nextMode: RecapPeriodMode) => {
    setMode(nextMode);
    if (nextMode === 'civil_year') setPeriodValue(civilYears[0] || new Date().getFullYear().toString());
    else if (nextMode === 'season') setPeriodValue(seasons[0] || getSeason(new Date().toISOString()));
    else setPeriodValue('Global');
    setSlideIndex(0);
    setIsPaused(false);
  };

  const handlePeriodValueChange = (val: string) => {
    setPeriodValue(val);
    setSlideIndex(0);
    setIsPaused(false);
  };

  const goNext = useCallback(() => {
    setSlideIndex(prev => (prev < TOTAL_SLIDES - 1 ? prev + 1 : prev));
  }, []);

  const goPrev = useCallback(() => {
    setSlideIndex(prev => (prev > 0 ? prev - 1 : 0));
  }, []);

  // Auto-advance dos Stories
  useEffect(() => {
    if (!recap || recap.totalMatches === 0 || isPaused || slideIndex >= TOTAL_SLIDES - 1) {
      return;
    }
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setSlideIndex(prev => Math.min(TOTAL_SLIDES - 1, prev + 1));
    }, SLIDE_DURATION_MS);

    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [slideIndex, isPaused, recap]);

  // Atalhos de teclado
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') goNext();
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === ' ') {
        e.preventDefault();
        setIsPaused(p => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, goNext, goPrev]);

  const handleShareText = async () => {
    if (!recap) return;
    const text = buildRecapShareText(recap);
    try {
      if (navigator.share) {
        await navigator.share({
          title: `Padel Recap — ${recap.periodLabel}`,
          text,
        });
      } else {
        await navigator.clipboard.writeText(text);
        showToast('Resumo copiado para partilhar!');
      }
    } catch {
      try {
        await navigator.clipboard.writeText(text);
        showToast('Resumo copiado para partilhar!');
      } catch {
        showToast('Não foi possível partilhar agora.');
      }
    }
  };

  const handleDownloadCard = async () => {
    if (!recap || isExporting) return;
    setIsExporting(true);
    try {
      const blob = await generateRecapCardBlob(recap);
      if (!blob) throw new Error('Falha ao gerar cartão');
      const fileName = `padel-recap-${(recap.player.nickname || recap.player.name)
        .toLowerCase()
        .replace(/\s+/g, '-')}-${recap.periodValue.replace('/', '-')}.png`;
      const file = new File([blob], fileName, { type: 'image/png' });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `Padel Recap — ${recap.periodLabel}`,
          files: [file],
        });
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        a.click();
        URL.revokeObjectURL(url);
        showToast('Cartão PNG guardado!');
      }
    } catch {
      showToast('Não foi possível gerar a imagem.');
    } finally {
      setIsExporting(false);
    }
  };

  if (!recap) return null;

  const slideBgGradients = [
    'from-[#1e2c6b] via-[#121833] to-[#0b0e1a]', // 0 Intro
    'from-[#0d3b31] via-[#10202b] to-[#0b0e1a]', // 1 Raio-X
    'from-[#4a320b] via-[#1f1822] to-[#0b0e1a]', // 2 Pódios
    'from-[#192964] via-[#131830] to-[#0b0e1a]', // 3 ELO
    'from-[#0b3947] via-[#11192e] to-[#0b0e1a]', // 4 Dupla
    'from-[#4a1628] via-[#1d1428] to-[#0b0e1a]', // 5 Rivalidades
    'from-[#2d1a52] via-[#15182e] to-[#0b0e1a]', // 6 Curiosidades
    'from-[#213075] via-[#13182e] to-[#0b0e1a]', // 7 Veredito
  ];

  const placementRows = [
    { pos: 1, label: '1.º', count: recap.placements[1], pts: 50, bar: 'bg-amber-400', text: 'text-amber-400' },
    { pos: 2, label: '2.º', count: recap.placements[2], pts: 25, bar: 'bg-slate-200', text: 'text-slate-200' },
    { pos: 3, label: '3.º', count: recap.placements[3], pts: 10, bar: 'bg-orange-400', text: 'text-orange-400' },
    { pos: 4, label: '4.º', count: recap.placements[4], pts: 5, bar: 'bg-primary', text: 'text-primary' },
    { pos: 5, label: '5.º', count: recap.placements[5], pts: 2, bar: 'bg-cyan-400', text: 'text-cyan-400' },
    { pos: 6, label: '6.º+', count: recap.placements[6], pts: 0, bar: 'bg-gray-500', text: 'text-gray-400' },
  ];
  const maxPlaceCount = Math.max(1, ...placementRows.map(r => r.count));

  const renderEloSparkline = () => {
    const pts = recap.rankHistory;
    if (pts.length < 2) return null;
    const width = 300;
    const height = 110;
    const px = 14;
    const py = 14;
    const values = pts.map(p => p.points);
    const minV = Math.min(...values) - 25;
    const maxV = Math.max(...values) + 25;
    const range = Math.max(60, maxV - minV);

    const coords = pts.map((p, i) => ({
      x: px + (i * (width - px * 2)) / (pts.length - 1),
      y: height - py - ((p.points - minV) * (height - py * 2)) / range,
    }));

    const lineD = coords.reduce(
      (acc, c, i) => (i === 0 ? `M ${c.x},${c.y}` : `${acc} L ${c.x},${c.y}`),
      ''
    );
    const areaD = `${lineD} L ${coords[coords.length - 1].x},${height - py} L ${coords[0].x},${height - py} Z`;

    return (
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-28 overflow-visible">
        <defs>
          <linearGradient id="recapEloGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#607AFB" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#607AFB" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={areaD} fill="url(#recapEloGrad)" />
        <path
          d={lineD}
          fill="none"
          stroke="#607AFB"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx={coords[0].x} cy={coords[0].y} r="4.5" fill="#0f1323" stroke="#9ca3af" strokeWidth="2" />
        <circle
          cx={coords[coords.length - 1].x}
          cy={coords[coords.length - 1].y}
          r="6"
          fill="#607AFB"
          stroke="#ffffff"
          strokeWidth="2"
        />
      </svg>
    );
  };

  const renderSlideContent = () => {
    const firstName = recap.player.nickname || recap.player.name.split(' ')[0];

    switch (slideIndex) {
      case 0:
        return (
          <div key="slide-0" className="flex flex-col items-center text-center justify-center flex-1 gap-6 px-2">
            <div className="relative animate-recap-pop">
              <div className="absolute inset-0 bg-primary/35 blur-3xl rounded-full scale-150" />
              <RecapAvatar player={recap.player} sizeClass="size-28" />
            </div>
            <div className="space-y-2 animate-recap-in recap-delay-1">
              <p className="text-xs font-semibold text-primary tracking-wider">
                {recap.periodLabel} · Recap Padel
              </p>
              <h2 className="text-3xl font-black text-white leading-tight text-balance">
                Olá, {firstName}.<br />
                Foi um ano em grande.
              </h2>
            </div>
            <p className="text-sm text-gray-300 max-w-xs leading-relaxed animate-recap-in recap-delay-2">
              {recap.totalTournaments} torneios, {recap.totalMatches} jogos e muitos vidros testemunhas. Prepara-te para ver os teus números.
            </p>
            <div className="pt-2 flex items-center gap-2 text-xs text-gray-400 animate-recap-in recap-delay-3">
              <span className="material-symbols-outlined text-base text-primary">touch_app</span>
              <span>Toca à direita para avançar</span>
            </div>
          </div>
        );

      case 1:
        return (
          <div key="slide-1" className="flex flex-col justify-center flex-1 gap-6 px-1">
            <div className="text-center space-y-1 animate-recap-in">
              <p className="text-xs font-semibold text-emerald-400">Raio-X dos Jogos</p>
              <h2 className="text-2xl font-black text-white text-balance">
                O teu saldo em court
              </h2>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-3xl p-6 text-center animate-recap-pop recap-delay-1">
              <p className="text-xs font-medium text-gray-400 mb-1">Taxa de Vitórias</p>
              <div className="text-6xl font-black text-emerald-400 leading-none">
                <AnimatedNumber value={recap.winRate} suffix="%" />
              </div>
              <p className="text-xs text-gray-300 mt-3 tabular-nums">
                {recap.totalWins} vitórias · {recap.totalLosses} derrotas em {recap.totalMatches} jogos
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 animate-recap-in recap-delay-2">
              <div className="bg-white/5 border border-white/10 rounded-2xl p-4 text-center">
                <p className="text-xs text-gray-400">Torneios</p>
                <p className="text-2xl font-black text-white mt-1">
                  <AnimatedNumber value={recap.totalTournaments} />
                </p>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-2xl p-4 text-center">
                <p className="text-xs text-gray-400">Saldo Pontos</p>
                <p
                  className={`text-2xl font-black mt-1 ${
                    recap.pointsDiff >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  <AnimatedNumber
                    value={recap.pointsDiff}
                    prefix={recap.pointsDiff > 0 ? '+' : ''}
                  />
                </p>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-2xl p-4 text-center">
                <p className="text-xs text-gray-400">Pontos Ganhos</p>
                <p className="text-2xl font-black text-white mt-1">
                  <AnimatedNumber value={recap.pointsScored} />
                </p>
                <p className="text-[11px] text-gray-400 tabular-nums">
                  {recap.avgScoredPerGame} / jogo
                </p>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-2xl p-4 text-center">
                <p className="text-xs text-gray-400">Pontos Sofridos</p>
                <p className="text-2xl font-black text-white mt-1">
                  <AnimatedNumber value={recap.pointsConceded} />
                </p>
                <p className="text-[11px] text-gray-400 tabular-nums">
                  {recap.avgConcededPerGame} / jogo
                </p>
              </div>
            </div>
          </div>
        );

      case 2:
        return (
          <div key="slide-2" className="flex flex-col justify-center flex-1 gap-6 px-1">
            <div className="text-center space-y-1 animate-recap-in">
              <p className="text-xs font-semibold text-amber-400">Lugares & Pódios</p>
              <h2 className="text-2xl font-black text-white text-balance">
                {recap.podiums > 0
                  ? `Subiste ao pódio ${recap.podiums} ${recap.podiums === 1 ? 'vez' : 'vezes'}!`
                  : 'Pódio à vista para a próxima!'}
              </h2>
              <p className="text-xs text-gray-300 tabular-nums">
                {recap.podiumRate}% de presença no Top 3
                {recap.avgPosition !== null ? ` · Média ${recap.avgPosition}.º lugar` : ''}
              </p>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-3xl p-5 space-y-3.5 animate-recap-in recap-delay-1">
              {placementRows.map(row => {
                const widthPct = row.count > 0 ? Math.max(12, Math.round((row.count / maxPlaceCount) * 100)) : 0;
                return (
                  <div key={row.pos} className="flex items-center gap-3">
                    <span className={`w-10 text-xs font-black tabular-nums ${row.text}`}>
                      {row.label}
                    </span>
                    <div className="flex-1 h-6 bg-white/5 rounded-lg overflow-hidden relative flex items-center">
                      {row.count > 0 && (
                        <div
                          className={`h-full ${row.bar} rounded-lg transition-all duration-700`}
                          style={{ width: `${widthPct}%` }}
                        />
                      )}
                      {row.count === 0 && (
                        <span className="text-[11px] text-gray-500 pl-2">—</span>
                      )}
                    </div>
                    <div className="w-16 text-right tabular-nums">
                      <span className="text-sm font-black text-white">{row.count}x</span>
                      <span className="text-[10px] text-gray-400 block">+{row.pts} pts</span>
                    </div>
                  </div>
                );
              })}
            </div>

            <p className="text-center text-xs text-gray-300 animate-recap-in recap-delay-2">
              {recap.placements[1] >= 2
                ? 'Campeão assumido — já pedem autógrafos no balneário.'
                : recap.placements[2] >= 2
                ? 'A prata fica-te bem, mas o ouro está quase a cair.'
                : 'Com o novo sistema, cada lugar no torneio conta para o ranking.'}
            </p>
          </div>
        );

      case 3:
        return (
          <div key="slide-3" className="flex flex-col justify-center flex-1 gap-6 px-1">
            <div className="text-center space-y-1 animate-recap-in">
              <p className="text-xs font-semibold text-primary">Ranking & Pontos</p>
              <h2 className="text-2xl font-black text-white text-balance">
                A tua curva no período
              </h2>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-3xl p-5 animate-recap-pop recap-delay-1">
              <div className="flex items-end justify-between mb-3">
                <div>
                  <p className="text-xs text-gray-400">Pontuação Final</p>
                  <p className="text-4xl font-black text-white leading-none mt-1">
                    <AnimatedNumber start={1000} value={recap.eloEnd} />
                  </p>
                </div>
                <div className="text-right">
                  <p
                    className={`text-lg font-black tabular-nums ${
                      recap.eloDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {recap.eloDelta >= 0 ? '+' : ''}
                    {recap.eloDelta} pts
                  </p>
                  {recap.eloPosition > 0 && (
                    <p className="text-xs text-gray-300 tabular-nums">
                      {recap.eloPosition}.º de {recap.totalActivePlayers} ativos
                    </p>
                  )}
                </div>
              </div>
              {renderEloSparkline()}
              <div className="flex justify-between text-[11px] text-gray-400 pt-2 tabular-nums">
                <span>Início: {recap.eloStart}</span>
                <span>Pico: {recap.eloPeak} pts</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 animate-recap-in recap-delay-2">
              <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
                <p className="text-xs text-gray-400">Bónus de Lugar</p>
                <p className="text-2xl font-black text-amber-400 mt-1 tabular-nums">
                  +{recap.placementPointsTotal}
                </p>
                <p className="text-[11px] text-gray-400 mt-0.5">pela classificação final</p>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
                <p className="text-xs text-gray-400">Saldo em Jogos</p>
                <p
                  className={`text-2xl font-black mt-1 tabular-nums ${
                    recap.matchPointsDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {recap.matchPointsDelta >= 0 ? '+' : ''}
                  {recap.matchPointsDelta}
                </p>
                <p className="text-[11px] text-gray-400 mt-0.5">+20 vitória / -12 derrota</p>
              </div>
            </div>
          </div>
        );

      case 4: {
        const samePartner =
          recap.mostPlayedPartner &&
          recap.bestPartner &&
          recap.mostPlayedPartner.player.id === recap.bestPartner.player.id;

        return (
          <div key="slide-4" className="flex flex-col justify-center flex-1 gap-5 px-1">
            <div className="text-center space-y-1 animate-recap-in">
              <p className="text-xs font-semibold text-cyan-400">Química em Campo</p>
              <h2 className="text-2xl font-black text-white text-balance">
                As tuas melhores duplas
              </h2>
            </div>

            {recap.mostPlayedPartner ? (
              <div className="bg-white/5 border border-white/10 rounded-3xl p-5 flex items-center gap-4 animate-recap-pop recap-delay-1">
                <RecapAvatar player={recap.mostPlayedPartner.player} sizeClass="size-16" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-cyan-400">
                    {samePartner ? 'Alma Gémea no Padel' : 'Mais Jogaste Com'}
                  </p>
                  <p className="text-xl font-black text-white truncate">
                    {recap.mostPlayedPartner.player.nickname ||
                      recap.mostPlayedPartner.player.name}
                  </p>
                  <p className="text-xs text-gray-300 mt-1 tabular-nums">
                    {recap.mostPlayedPartner.games} jogos · {recap.mostPlayedPartner.wins}V /{' '}
                    {recap.mostPlayedPartner.losses}D · {recap.mostPlayedPartner.winRate}% WR
                  </p>
                </div>
              </div>
            ) : (
              <div className="bg-white/5 border border-white/10 rounded-3xl p-5 text-center text-sm text-gray-400">
                Sem parceiros registados neste período.
              </div>
            )}

            {recap.bestPartner && !samePartner && (
              <div className="bg-white/5 border border-white/10 rounded-3xl p-5 flex items-center gap-4 animate-recap-in recap-delay-2">
                <RecapAvatar player={recap.bestPartner.player} sizeClass="size-16" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-amber-400">Melhor Parceiro</p>
                  <p className="text-xl font-black text-white truncate">
                    {recap.bestPartner.player.nickname || recap.bestPartner.player.name}
                  </p>
                  <p className="text-xs text-gray-300 mt-1 tabular-nums">
                    {recap.bestPartner.winRate}% vitórias ({recap.bestPartner.wins} em{' '}
                    {recap.bestPartner.games} jogos)
                  </p>
                </div>
              </div>
            )}

            <p className="text-center text-xs text-gray-300 max-w-xs mx-auto animate-recap-in recap-delay-3">
              {samePartner
                ? 'Além de inseparáveis, ainda ganham juntos. Já podem registar a dupla no cartório.'
                : 'Boa escolha de parceiro vale meio jogo antes sequer de servir.'}
            </p>
          </div>
        );
      }

      case 5:
        return (
          <div key="slide-5" className="flex flex-col justify-center flex-1 gap-5 px-1">
            <div className="text-center space-y-1 animate-recap-in">
              <p className="text-xs font-semibold text-rose-400">Rivalidades do Vidro</p>
              <h2 className="text-2xl font-black text-white text-balance">
                Quem sofreu e quem te fez suar
              </h2>
            </div>

            {recap.biggestVictim && (
              <div className="bg-white/5 border border-emerald-500/25 rounded-3xl p-5 flex items-center gap-4 animate-recap-pop recap-delay-1">
                <RecapAvatar player={recap.biggestVictim.player} sizeClass="size-14" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-emerald-400">Freguês Oficial</p>
                  <p className="text-lg font-black text-white truncate">
                    {recap.biggestVictim.player.nickname ||
                      recap.biggestVictim.player.name}
                  </p>
                  <p className="text-xs text-gray-300 mt-0.5 tabular-nums">
                    {recap.biggestVictim.winsAgainst}V / {recap.biggestVictim.lossesAgainst}D
                    {' · '}Saldo {recap.biggestVictim.balance > 0 ? '+' : ''}
                    {recap.biggestVictim.balance}
                  </p>
                </div>
              </div>
            )}

            {recap.biggestNemesis && (
              <div className="bg-white/5 border border-rose-500/25 rounded-3xl p-5 flex items-center gap-4 animate-recap-in recap-delay-2">
                <RecapAvatar player={recap.biggestNemesis.player} sizeClass="size-14" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-rose-400">Pesadelo no Vidro</p>
                  <p className="text-lg font-black text-white truncate">
                    {recap.biggestNemesis.player.nickname ||
                      recap.biggestNemesis.player.name}
                  </p>
                  <p className="text-xs text-gray-300 mt-0.5 tabular-nums">
                    {recap.biggestNemesis.winsAgainst}V / {recap.biggestNemesis.lossesAgainst}D
                    {' · '}Saldo {recap.biggestNemesis.balance}
                  </p>
                </div>
              </div>
            )}

            {recap.mostFacedOpponent && (
              <div className="bg-white/5 border border-white/10 rounded-2xl px-4 py-3 flex items-center justify-between animate-recap-in recap-delay-3">
                <span className="text-xs text-gray-300">Adversário mais repetido</span>
                <span className="text-sm font-bold text-white tabular-nums">
                  {recap.mostFacedOpponent.player.nickname ||
                    recap.mostFacedOpponent.player.name.split(' ')[0]}{' '}
                  · {recap.mostFacedOpponent.games}x
                </span>
              </div>
            )}
          </div>
        );

      case 6:
        return (
          <div key="slide-6" className="flex flex-col justify-center flex-1 gap-4 px-1">
            <div className="text-center space-y-1 animate-recap-in">
              <p className="text-xs font-semibold text-violet-300">Curiosidades & Recordes</p>
              <h2 className="text-2xl font-black text-white text-balance">
                Momentos que ficam na história
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-3 animate-recap-in recap-delay-1">
              <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
                <p className="text-xs text-amber-300 font-semibold">Em Chamas</p>
                <p className="text-2xl font-black text-white mt-1 tabular-nums">
                  {recap.maxWinStreak}V
                </p>
                <p className="text-[11px] text-gray-400">maior série seguida</p>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
                <p className="text-xs text-rose-300 font-semibold">No Limite</p>
                <p className="text-2xl font-black text-white mt-1 tabular-nums">
                  {recap.closeGamesWon}/{recap.closeGamesCount}
                </p>
                <p className="text-[11px] text-gray-400">jogos por ≤2 pts</p>
              </div>
            </div>

            <div className="space-y-2.5 animate-recap-in recap-delay-2">
              {recap.biggestWin && (
                <div className="bg-white/5 border border-white/10 rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-emerald-400">Maior Passeio</p>
                    <p className="text-xs text-gray-300 truncate">
                      vs {recap.biggestWin.opponentsName}
                    </p>
                  </div>
                  <span className="text-lg font-black text-white tabular-nums shrink-0">
                    {recap.biggestWin.scoreFor}–{recap.biggestWin.scoreAgainst}
                  </span>
                </div>
              )}

              {recap.worstLoss && (
                <div className="bg-white/5 border border-white/10 rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-rose-400">Dia para Esquecer</p>
                    <p className="text-xs text-gray-300 truncate">
                      vs {recap.worstLoss.opponentsName}
                    </p>
                  </div>
                  <span className="text-lg font-black text-white tabular-nums shrink-0">
                    {recap.worstLoss.scoreFor}–{recap.worstLoss.scoreAgainst}
                  </span>
                </div>
              )}

              {recap.closestMatch && (
                <div className="bg-white/5 border border-white/10 rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-cyan-400">Coração ao Pé</p>
                    <p className="text-xs text-gray-300 truncate">
                      vs {recap.closestMatch.opponentsName}
                    </p>
                  </div>
                  <span className="text-lg font-black text-white tabular-nums shrink-0">
                    {recap.closestMatch.scoreFor}–{recap.closestMatch.scoreAgainst}
                  </span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 pt-1">
                {recap.favoriteLocation && (
                  <div className="bg-white/5 border border-white/10 rounded-2xl px-3.5 py-3">
                    <p className="text-[11px] text-gray-400">Segunda Casa</p>
                    <p className="text-xs font-bold text-white truncate mt-0.5">
                      {recap.favoriteLocation.name}
                    </p>
                    <p className="text-[11px] text-primary tabular-nums">
                      {recap.favoriteLocation.tournaments} torneios
                    </p>
                  </div>
                )}
                {recap.favoriteDayOfWeek && (
                  <div className="bg-white/5 border border-white/10 rounded-2xl px-3.5 py-3">
                    <p className="text-[11px] text-gray-400">Dia da Sorte</p>
                    <p className="text-xs font-bold text-white truncate mt-0.5">
                      {recap.favoriteDayOfWeek.day}
                    </p>
                    <p className="text-[11px] text-emerald-400 tabular-nums">
                      {recap.favoriteDayOfWeek.winRate}% WR
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        );

      case 7: {
        const accentHex = ACCENT_HEX[recap.archetype.accent];
        return (
          <div key="slide-7" className="flex flex-col items-center text-center justify-center flex-1 gap-5 px-1">
            <div className="relative animate-recap-pop">
              <div
                className="absolute inset-0 blur-3xl rounded-full opacity-45 scale-150"
                style={{ backgroundColor: accentHex }}
              />
              <div className="relative size-20 rounded-3xl bg-white/10 border border-white/20 flex items-center justify-center shadow-2xl animate-recap-float">
                <span
                  className="material-symbols-outlined text-5xl"
                  style={{ color: accentHex }}
                >
                  {recap.archetype.icon}
                </span>
              </div>
            </div>

            <div className="space-y-1.5 animate-recap-in recap-delay-1">
              <p className="text-xs font-semibold text-gray-300">
                Veredito {recap.periodLabel}
              </p>
              <h2 className="text-3xl font-black text-white leading-tight text-balance">
                {recap.archetype.title}
              </h2>
              <p className="text-sm text-gray-200 max-w-xs mx-auto leading-snug">
                {recap.archetype.subtitle}
              </p>
              <p className="text-xs text-gray-400 max-w-xs mx-auto">
                {recap.archetype.tagline}
              </p>
            </div>

            {recap.archetype.extraBadges.length > 0 && (
              <p className="text-xs text-gray-300 animate-recap-in recap-delay-2">
                {recap.archetype.extraBadges.join(' · ')}
              </p>
            )}

            <div className="w-full grid grid-cols-3 gap-2.5 bg-white/5 border border-white/10 rounded-2xl p-3.5 animate-recap-in recap-delay-2 tabular-nums">
              <div>
                <p className="text-lg font-black text-white">{recap.winRate}%</p>
                <p className="text-[11px] text-gray-400">Vitórias</p>
              </div>
              <div className="border-x border-white/10">
                <p className="text-lg font-black text-amber-400">{recap.podiums}</p>
                <p className="text-[11px] text-gray-400">Pódios</p>
              </div>
              <div>
                <p className="text-lg font-black text-primary">{recap.eloEnd}</p>
                <p className="text-[11px] text-gray-400">Pontos</p>
              </div>
            </div>

            <div className="w-full space-y-2.5 pt-1 animate-recap-in recap-delay-3 relative z-20">
              <button
                onClick={e => {
                  e.stopPropagation();
                  handleShareText();
                }}
                className="w-full h-12 rounded-2xl bg-primary text-background-dark font-black text-sm flex items-center justify-center gap-2 shadow-lg active:scale-[0.98] transition-transform"
              >
                <span className="material-symbols-outlined text-lg">share</span>
                <span className="whitespace-nowrap">Partilhar Resumo</span>
              </button>
              <button
                onClick={e => {
                  e.stopPropagation();
                  handleDownloadCard();
                }}
                disabled={isExporting}
                className="w-full h-12 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-all disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-lg">download</span>
                <span className="whitespace-nowrap">
                  {isExporting ? 'A gerar cartão...' : 'Guardar Cartão (Imagem)'}
                </span>
              </button>
            </div>
          </div>
        );
      }

      default:
        return null;
    }
  };

  const options = mode === 'civil_year' ? civilYears : seasons;

  return (
    <div className="fixed inset-0 z-[120] bg-black/90 backdrop-blur-xl flex items-center justify-center animate-fade-in">
      <div
        className={`relative w-full max-w-md h-full sm:h-[90vh] sm:max-h-[820px] sm:rounded-[2.25rem] sm:border sm:border-white/10 bg-gradient-to-b ${slideBgGradients[slideIndex]} overflow-hidden flex flex-col shadow-2xl transition-colors duration-500`}
      >
        {/* Barras de Progresso Stories */}
        <div className="relative z-20 px-3 pt-3 flex gap-1.5">
          {Array.from({ length: TOTAL_SLIDES }).map((_, idx) => {
            const isPast = idx < slideIndex;
            const isCurrent = idx === slideIndex;
            return (
              <div
                key={idx}
                className="h-1 flex-1 bg-white/20 rounded-full overflow-hidden"
              >
                {isPast && <div className="h-full w-full bg-white rounded-full" />}
                {isCurrent && recap.totalMatches > 0 && (
                  <div
                    key={`bar-${slideIndex}-${mode}-${periodValue}`}
                    className="h-full w-full bg-white rounded-full origin-left"
                    style={
                      idx < TOTAL_SLIDES - 1
                        ? {
                            animation: `recapProgress ${SLIDE_DURATION_MS}ms linear forwards`,
                            animationPlayState: isPaused ? 'paused' : 'running',
                          }
                        : undefined
                    }
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* Barra de Controlo + Seletor Ano Civil / Época */}
        <header className="relative z-20 px-3 pt-2.5 pb-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <div className="flex bg-black/30 p-0.5 rounded-xl border border-white/10">
              {(
                [
                  { id: 'civil_year', label: 'Ano' },
                  { id: 'season', label: 'Época' },
                  { id: 'global', label: 'Tudo' },
                ] as { id: RecapPeriodMode; label: string }[]
              ).map(opt => (
                <button
                  key={opt.id}
                  onClick={e => {
                    e.stopPropagation();
                    handleModeChange(opt.id);
                  }}
                  className={`px-2.5 py-1.5 text-[11px] font-bold rounded-lg transition-colors whitespace-nowrap ${
                    mode === opt.id
                      ? 'bg-primary text-background-dark'
                      : 'text-gray-300 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {mode !== 'global' && (
              <div className="relative">
                <select
                  value={periodValue}
                  onChange={e => handlePeriodValueChange(e.target.value)}
                  onClick={e => e.stopPropagation()}
                  className="bg-black/35 border border-white/15 text-white font-bold rounded-xl pl-2.5 pr-6 py-1.5 appearance-none text-xs"
                  style={{ fontSize: '12px' }}
                >
                  {options.map(val => (
                    <option key={val} value={val} className="bg-background-dark text-white">
                      {val}
                    </option>
                  ))}
                </select>
                <span className="material-symbols-outlined absolute right-1 top-1/2 -translate-y-1/2 text-sm text-gray-400 pointer-events-none">
                  expand_more
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {recap.totalMatches > 0 && slideIndex < TOTAL_SLIDES - 1 && (
              <button
                onClick={e => {
                  e.stopPropagation();
                  setIsPaused(p => !p);
                }}
                aria-label={isPaused ? 'Retomar' : 'Pausar'}
                className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-white/85 hover:bg-white/10 active:scale-95 transition-all"
              >
                <span className="material-symbols-outlined text-xl">
                  {isPaused ? 'play_arrow' : 'pause'}
                </span>
              </button>
            )}
            <button
              onClick={e => {
                e.stopPropagation();
                onClose();
              }}
              aria-label="Fechar recap"
              className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-white/85 hover:bg-white/10 active:scale-95 transition-all"
            >
              <span className="material-symbols-outlined text-xl">close</span>
            </button>
          </div>
        </header>

        {/* Conteúdo Principal */}
        <main className="relative flex-1 flex flex-col px-5 pb-4 overflow-y-auto hide-scrollbar">
          {recap.totalMatches === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center gap-4 px-4">
              <div className="size-16 rounded-2xl bg-white/10 flex items-center justify-center">
                <span className="material-symbols-outlined text-4xl text-gray-400">
                  sports_tennis
                </span>
              </div>
              <div className="space-y-1">
                <h2 className="text-xl font-black text-white">
                  Ainda sem suor em {recap.periodLabel}
                </h2>
                <p className="text-sm text-gray-300 max-w-xs">
                  Este jogador ainda não tem jogos terminados neste período. Experimenta ver a carreira global ou escolher outro ano.
                </p>
              </div>
              <button
                onClick={() => handleModeChange('global')}
                className="h-11 px-6 rounded-2xl bg-primary text-background-dark font-bold text-sm active:scale-95 transition-transform"
              >
                Ver Carreira Global
              </button>
            </div>
          ) : (
            <>
              {/* Zonas de toque invisíveis para navegar como Stories */}
              {slideIndex < TOTAL_SLIDES - 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Slide anterior"
                    onClick={goPrev}
                    className="absolute inset-y-0 left-0 w-[30%] z-10 cursor-pointer bg-transparent"
                  />
                  <button
                    type="button"
                    aria-label="Próximo slide"
                    onClick={goNext}
                    className="absolute inset-y-0 right-0 w-[70%] z-10 cursor-pointer bg-transparent"
                  />
                </>
              )}
              <div className="relative z-0 flex-1 flex flex-col pointer-events-none">
                <div className="pointer-events-auto flex-1 flex flex-col">
                  {renderSlideContent()}
                </div>
              </div>
            </>
          )}
        </main>

        {/* Navegação inferior explícita */}
        {recap.totalMatches > 0 && (
          <footer className="relative z-20 px-4 pb-5 pt-2 flex items-center justify-between">
            <button
              onClick={goPrev}
              disabled={slideIndex === 0}
              className="min-h-[44px] px-4 rounded-xl bg-white/10 text-white text-xs font-bold flex items-center gap-1 disabled:opacity-25 active:scale-95 transition-all"
            >
              <span className="material-symbols-outlined text-base">chevron_left</span>
              <span>Anterior</span>
            </button>
            <span className="text-xs font-semibold text-gray-400 tabular-nums">
              {slideIndex + 1} / {TOTAL_SLIDES}
            </span>
            {slideIndex < TOTAL_SLIDES - 1 ? (
              <button
                onClick={goNext}
                className="min-h-[44px] px-4 rounded-xl bg-white/15 text-white text-xs font-bold flex items-center gap-1 active:scale-95 transition-all"
              >
                <span>Seguinte</span>
                <span className="material-symbols-outlined text-base">chevron_right</span>
              </button>
            ) : (
              <button
                onClick={() => {
                  setSlideIndex(0);
                  setIsPaused(false);
                }}
                className="min-h-[44px] px-4 rounded-xl bg-white/15 text-white text-xs font-bold flex items-center gap-1 active:scale-95 transition-all"
              >
                <span className="material-symbols-outlined text-base">replay</span>
                <span>Rever</span>
              </button>
            )}
          </footer>
        )}

        {/* Toast de feedback */}
        {feedbackMsg && (
          <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[130] bg-white text-background-dark px-4 py-2.5 rounded-2xl text-xs font-bold shadow-2xl animate-fade-in-up whitespace-nowrap">
            {feedbackMsg}
          </div>
        )}
      </div>
    </div>
  );
};
