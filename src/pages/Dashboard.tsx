import React from 'react';
import { useAppContext } from '../store/AppContext';
import { useOrganization } from '../store/OrganizationContext';
import type { MatchFormat } from '../types';
import { useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import { AlertTriangle, Bell, Shield, Users, CalendarDays, Trophy, History, MapPin, Skull } from 'lucide-react';
import { PremiumRankingCard } from '../components/dashboard/PremiumRankingCard';
import { useRankings } from '../hooks/useRankings';
import { BirthdaysCard } from '../components/dashboard/BirthdaysCard';
import { GeneralFinanceCard } from '../components/dashboard/GeneralFinanceCard';

const SeasonBarsIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="3" y="10" width="3.5" height="10" rx="1" fill="#22D3EE" />
    <rect x="8.25" y="6" width="3.5" height="14" rx="1" fill="#F59E0B" />
    <rect x="13.5" y="3" width="3.5" height="17" rx="1" fill="#4ADE80" />
    <rect x="18.75" y="7" width="2.25" height="13" rx="1" fill="#A78BFA" />
  </svg>
);

const SoccerBallIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7l3 2.2-1.1 3.4H10.1L9 9.2 12 7Z" fill="currentColor" fillOpacity="0.18" />
    <path d="M12 3v4M20.2 9l-3.8 1.2M17 19l-2.1-3M7 19l2.1-3M3.8 9 7.6 10.2" />
  </svg>
);

const CleatBootIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 14h4l3-3h4.5l2 2H21c.8 0 1.2.9.7 1.6L19 18a4 4 0 0 1-3.2 1.6H4.5A2.5 2.5 0 0 1 2 17.1V15c0-.6.4-1 1-1Z" fill="currentColor" fillOpacity="0.18" />
    <path d="M6 20v1M11 20v1M16 20v1" />
  </svg>
);



const Dashboard: React.FC = () => {
  const { state } = useAppContext();
  const { currentOrganization, isTrial } = useOrganization();

  const navigate = useNavigate();
  const { rankingPontos, rankingGols, rankingAssistencias, rankingCampeoes, rankingRalabosta } = useRankings();

  const players = state?.players || [];
  const announcements = state?.announcements || [];

  const mensalistasCount = players.filter(p => p && (p.category || '').toLowerCase().trim() === 'mensalista').length;
  const diaristasCount = players.filter(p => p && (p.category || '').toLowerCase().trim() === 'diarista').length;
  const totalMatches = state?.history?.length || 0;
  const totalGoals = players.reduce((sum, p) => sum + (p.goals || 0), 0);
  const totalAssists = players.reduce((sum, p) => sum + (p.assists || 0), 0);
  const activeFormat = ((currentOrganization?.game_format as MatchFormat) || state?.currentFormat || 'Fut7').toUpperCase();

  const lastMatch = state?.history && state.history.length > 0 ? state.history[state.history.length - 1] : null;
  let championTeam = null;
  let viceTeam = null;
  let ralabostaTeam = null;

  if (lastMatch) {
    const totalTeams = lastMatch.teams.length;
    championTeam = lastMatch.teams.find(t => lastMatch.placements?.[t.id] === 1);
    viceTeam = lastMatch.teams.find(t => lastMatch.placements?.[t.id] === 2);
    
    if (totalTeams >= 3) {
      // Ralabosta is the last place (3rd in 3 teams, 4th in 4 teams)
      ralabostaTeam = lastMatch.teams.find(t => lastMatch.placements?.[t.id] === totalTeams);
    }
  }

  return (
    <div className="space-y-5 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-black text-white uppercase tracking-wider">Dashboard Executivo</h1>
          <p className="text-xs text-slate-400">
            Visão geral rápida de <strong className="text-amber-300">{currentOrganization?.name || 'Seu Time'}</strong>.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <span className="px-3 py-1 rounded-xl bg-neon-cyan/10 border border-neon-cyan/40 text-neon-cyan font-black text-xs uppercase tracking-wider shadow-[0_0_8px_rgba(0,240,255,0.15)] flex items-center gap-1.5">
            ⚽ {activeFormat}
          </span>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 font-bold">
            <Shield className="w-3.5 h-3.5 text-primary" />
            <span>{isTrial ? 'Plano Premium (Modo Trial)' : 'Plano Premium'}</span>
          </div>
        </div>
      </div>

      {/* ESTATÍSTICAS GERAIS DO RACHA */}
      <div className="relative overflow-hidden rounded-[28px] border border-cyan-400/50 bg-[linear-gradient(180deg,#0E111A_0%,#0B0E14_100%)] p-4 md:p-5 shadow-[0_0_24px_rgba(34,211,238,0.10),inset_0_1px_0_rgba(255,255,255,0.04)]">
        <div className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/70 to-transparent" />
        <div className="mb-4 flex items-center gap-2.5">
          <SeasonBarsIcon className="w-5 h-5 shrink-0" />
          <h2 className="text-base md:text-lg font-black text-white tracking-wide">Estatísticas Gerais do Racha</h2>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '10px' }}>
          {/* Jogadores */}
          <div className="relative overflow-hidden rounded-2xl border border-cyan-400/70 bg-[linear-gradient(180deg,#121a24_0%,#0c121a_100%)] px-3 py-1.5 shadow-[0_0_16px_rgba(34,211,238,0.12)] h-[108px] sm:h-[112px] flex flex-col justify-between">
            <div className="flex items-start justify-between gap-2">
              <div className="text-cyan-300 shrink-0"><Users className="w-4 h-4 sm:w-[18px] sm:h-[18px]" /></div>
              <span className="text-[8px] sm:text-[9px] font-black uppercase tracking-[0.05em] text-slate-100 text-right leading-tight">JOGADORES NO APP</span>
            </div>
            <div className="flex items-end justify-center gap-1 leading-none whitespace-nowrap my-0.5">
              <span className="text-lime-400 text-[28px] sm:text-[32px] font-black leading-none tracking-tight">{mensalistasCount}</span>
              <span className="text-slate-300 text-sm font-bold leading-none pb-1">+</span>
              <span className="text-orange-400 text-[28px] sm:text-[32px] font-black leading-none tracking-tight">{diaristasCount}</span>
              <span className="text-slate-300 text-sm font-bold leading-none pb-1">=</span>
              <span className="text-white text-[42px] sm:text-[48px] font-black leading-none tracking-tight">{players.length}</span>
            </div>
            <p className="text-[7px] sm:text-[8px] font-bold uppercase tracking-[0.04em] text-cyan-200/80 text-center leading-tight">TOTAL DE JOGADORES CADASTRADOS</p>
          </div>

          {/* Partidas */}
          <div className="relative overflow-hidden rounded-2xl border border-amber-400/70 bg-[linear-gradient(180deg,#1a1710_0%,#12110d_100%)] px-3 py-1.5 shadow-[0_0_16px_rgba(251,191,36,0.10)] h-[108px] sm:h-[112px] flex flex-col justify-between">
            <div className="flex items-start justify-between gap-2">
              <div className="text-amber-400 shrink-0"><CalendarDays className="w-4 h-4 sm:w-[18px] sm:h-[18px]" /></div>
              <span className="text-[8px] sm:text-[9px] font-black uppercase tracking-[0.05em] text-slate-100 text-right leading-tight">PARTIDAS</span>
            </div>
            <div className="flex items-center justify-center my-0.5">
              <span className="text-white text-[44px] sm:text-[52px] font-black leading-none tracking-tight whitespace-nowrap">{totalMatches}</span>
            </div>
            <p className="text-[7px] sm:text-[8px] font-bold uppercase tracking-[0.04em] text-amber-200/80 text-center leading-tight">TOTAL DE PARTIDAS REGISTRADAS</p>
          </div>

          {/* Gols */}
          <div className="relative overflow-hidden rounded-2xl border border-lime-400/70 bg-[linear-gradient(180deg,#141c12_0%,#0d140d_100%)] px-3 py-1.5 shadow-[0_0_16px_rgba(163,230,53,0.10)] h-[108px] sm:h-[112px] flex flex-col justify-between">
            <div className="flex items-start justify-between gap-2">
              <div className="text-lime-400 shrink-0"><SoccerBallIcon className="w-4 h-4 sm:w-[18px] sm:h-[18px]" /></div>
              <span className="text-[8px] sm:text-[9px] font-black uppercase tracking-[0.05em] text-slate-100 text-right leading-tight">GOLS</span>
            </div>
            <div className="flex items-center justify-center my-0.5">
              <span className="text-white text-[44px] sm:text-[52px] font-black leading-none tracking-tight whitespace-nowrap">{totalGoals}</span>
            </div>
            <p className="text-[7px] sm:text-[8px] font-bold uppercase tracking-[0.04em] text-lime-200/80 text-center leading-tight">TOTAL DE GOLS MARCADOS NO RACHA</p>
          </div>

          {/* Assistências */}
          <div className="relative overflow-hidden rounded-2xl border border-violet-400/70 bg-[linear-gradient(180deg,#191427_0%,#100d18_100%)] px-3 py-1.5 shadow-[0_0_16px_rgba(167,139,250,0.10)] h-[108px] sm:h-[112px] flex flex-col justify-between">
            <div className="flex items-start justify-between gap-2">
              <div className="text-violet-400 shrink-0"><CleatBootIcon className="w-4 h-4 sm:w-[18px] sm:h-[18px]" /></div>
              <span className="text-[8px] sm:text-[9px] font-black uppercase tracking-[0.05em] text-slate-100 text-right leading-tight">ASSISTÊNCIAS</span>
            </div>
            <div className="flex items-center justify-center my-0.5">
              <span className="text-white text-[44px] sm:text-[52px] font-black leading-none tracking-tight whitespace-nowrap">{totalAssists}</span>
            </div>
            <p className="text-[7px] sm:text-[8px] font-bold uppercase tracking-[0.04em] text-violet-200/80 text-center leading-tight">TOTAL DE ASSISTÊNCIAS REGISTRADAS</p>
          </div>
        </div>
      </div>

      {/* FINANCEIRO GERAL */}
      <GeneralFinanceCard />

      {/* ÚLTIMA PARTIDA */}
      {lastMatch && (
        <div className="neon-card p-4 sm:p-5 rounded-3xl border border-blue-500/30 bg-[#121214] shadow-[0_0_20px_rgba(59,130,246,0.05)] relative overflow-hidden">
          {/* Header */}
          <div className="flex justify-between items-center mb-4">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-blue-400" />
              <h2 className="text-sm font-black text-white uppercase tracking-widest">Última Partida</h2>
            </div>
            <span className="text-[10px] font-black uppercase bg-blue-500/10 text-blue-400 px-2 py-1 rounded-md border border-blue-500/20">
              {lastMatch.format} • {lastMatch.teams.length} Times
            </span>
          </div>

          {/* Info Rows */}
          <div className="space-y-2.5 mb-5">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
              <CalendarDays className="w-4 h-4 text-slate-400" />
              <span>{lastMatch.date}</span>
            </div>
            <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
              <MapPin className="w-4 h-4 text-slate-400" />
              <span>{lastMatch.location || 'Local não definido'}</span>
            </div>
          </div>

          {/* Resultados */}
          <div className="bg-[#18181b] rounded-2xl p-4 border border-white/5 space-y-3 mb-5 relative overflow-hidden">
             <Trophy className="absolute -right-4 -bottom-4 w-24 h-24 text-white/5" />
             <div className="relative z-10 space-y-3">
               <div className="flex items-center gap-3">
                 <div className="w-8 h-8 rounded-full bg-yellow-500/20 border-2 border-yellow-500 flex items-center justify-center flex-shrink-0 shadow-[0_0_10px_rgba(234,179,8,0.2)]">
                   <Trophy className="w-4 h-4 text-yellow-500" />
                 </div>
                 <div>
                   <span className="text-[10px] font-black text-yellow-500 uppercase block tracking-wider">Campeão</span>
                   <span className="text-sm font-bold text-white">{championTeam?.name || '--'}</span>
                 </div>
               </div>

               <div className="flex items-center gap-3">
                 <div className="w-8 h-8 rounded-full bg-slate-500/20 border-2 border-slate-400 flex items-center justify-center flex-shrink-0">
                   <span className="text-xs font-black text-slate-300">2º</span>
                 </div>
                 <div>
                   <span className="text-[10px] font-black text-slate-400 uppercase block tracking-wider">Vice</span>
                   <span className="text-sm font-bold text-white">{viceTeam?.name || '--'}</span>
                 </div>
               </div>

               {ralabostaTeam && (
                 <div className="flex items-center gap-3 pt-3 border-t border-white/5 mt-1">
                   <div className="w-8 h-8 rounded-full bg-red-500/20 border-2 border-red-500 flex items-center justify-center flex-shrink-0 shadow-[0_0_10px_rgba(239,68,68,0.2)]">
                     <Skull className="w-4 h-4 text-red-500" />
                   </div>
                   <div>
                     <span className="text-[10px] font-black text-red-500 uppercase block tracking-wider">Ralabosta</span>
                     <span className="text-sm font-bold text-white">{ralabostaTeam.name}</span>
                   </div>
                 </div>
               )}
             </div>
          </div>

          <button 
            onClick={() => navigate('/history')}
            className="w-full bg-[#18181b] hover:bg-dark-800 text-white font-bold text-xs uppercase tracking-wider py-3.5 rounded-xl border border-white/10 transition-colors"
          >
            Abrir Histórico
          </button>
        </div>
      )}

      {/* ANIVERSARIANTES DO MÊS */}
      <BirthdaysCard players={players as any} />

      {/* RANKINGS PREMIUM (5 CARDS VERTICAIS INDEPENDENTES) */}
      <div className="space-y-4">
        {/* CARD 1 — LÍDERES EM PONTOS */}
        <PremiumRankingCard
          icon={<Trophy className="w-4 h-4 text-white drop-shadow-[0_0_6px_rgba(255,255,255,0.7)]" />}
          title="LÍDERES EM PONTOS"
          subtitle="(Ranking Geral)"
          players={rankingPontos}
          unit="pts"
          valueKey="points"
          onClick={() => navigate('/ranking?cat=pontos')}
        />

        {/* CARD 2 — ARTILHEIROS */}
        <PremiumRankingCard
          icon={<SoccerBallIcon className="w-4 h-4 text-cyan-300 drop-shadow-[0_0_8px_rgba(0,217,255,0.8)]" />}
          title="ARTILHEIROS"
          subtitle="(Gols Marcados)"
          players={rankingGols}
          unit="gols"
          valueKey="goals"
          onClick={() => navigate('/ranking?cat=artilheiro')}
        />

        {/* CARD 3 — LÍDERES EM ASSISTÊNCIAS */}
        <PremiumRankingCard
          icon={<CleatBootIcon className="w-4 h-4 text-cyan-300 drop-shadow-[0_0_8px_rgba(0,217,255,0.8)]" />}
          title="LÍDERES EM ASSISTÊNCIAS"
          players={rankingAssistencias}
          unit="assist."
          valueKey="assists"
          onClick={() => navigate('/ranking?cat=assistente')}
        />

        {/* CARD 4 — MAIS VEZES CAMPEÃO */}
        <PremiumRankingCard
          icon={<Trophy className="w-4 h-4 text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.8)]" />}
          title={
            <span>
              MAIS VEZES <span className="text-[#00E676] drop-shadow-[0_0_8px_rgba(0,230,118,0.5)]">CAMPEÃO</span>
            </span>
          }
          players={rankingCampeoes}
          unit="títulos"
          valueKey="champion"
          onClick={() => navigate('/ranking?cat=campeao')}
        />

        {/* CARD 5 — RALABOSTA */}
        <PremiumRankingCard
          icon={<span className="text-base select-none filter drop-shadow-[0_0_8px_rgba(255,64,129,0.8)]">💩</span>}
          title={<span className="text-pink-100">RALABOSTA</span>}
          subtitle="(Últimos Colocados)"
          players={rankingRalabosta}
          unit="vezes"
          valueKey="ralabosta"
          onClick={() => navigate('/ranking?cat=ralabosta')}
        />
      </div>

      {/* CARD DE AVISOS NO DASHBOARD */}
      <div className="neon-card p-4 rounded-2xl space-y-3">
        <div className="flex justify-between items-center border-b border-white/10 pb-2">
          <h3 className="text-xs font-bold text-white uppercase flex items-center gap-2">
            <Bell className="w-3.5 h-3.5 text-neon-orange" /> Mural de Avisos
          </h3>
          <button
            type="button"
            onClick={() => navigate('/notices')}
            className="text-[10px] text-neon-cyan hover:underline cursor-pointer font-bold"
          >
            Ver Todos
          </button>
        </div>

        <div className="space-y-2.5 text-xs max-h-60 overflow-y-auto custom-scrollbar">
          {announcements.length === 0 ? (
            <div className="text-center py-6 text-slate-500">Nenhum aviso ativo.</div>
          ) : (
            announcements.map((ann) => {
              const isGrave = ann.type === 'GRAVE';
              const isImportante = ann.type === 'IMPORTANTE';
              return (
                <div
                  key={ann.id}
                  className={clsx(
                    'p-3 rounded-xl border relative overflow-hidden flex gap-3 items-center',
                    isGrave
                      ? 'bg-red-500/10 border-red-500/30'
                      : isImportante
                      ? 'bg-orange-500/10 border-orange-500/30'
                      : 'bg-dark-800 border-white/10'
                  )}
                >
                  {isGrave && <div className="absolute top-0 right-0 w-1.5 h-full bg-neon-red"></div>}
                  {isImportante && <div className="absolute top-0 right-0 w-1.5 h-full bg-neon-orange"></div>}

                  <div
                    className={clsx(
                      'text-lg shrink-0',
                      isGrave ? 'text-neon-red' : isImportante ? 'text-neon-orange' : 'text-neon-cyan'
                    )}
                  >
                    {isGrave ? (
                      <AlertTriangle className="w-5 h-5 text-red-400" />
                    ) : isImportante ? (
                      <AlertTriangle className="w-5 h-5 text-orange-400" />
                    ) : (
                      <Bell className="w-5 h-5 text-cyan-400" />
                    )}
                  </div>
                  <div>
                    <h4
                      className={clsx(
                        'font-bold uppercase tracking-wide',
                        isGrave ? 'text-red-400' : isImportante ? 'text-orange-400' : 'text-slate-200'
                      )}
                    >
                      {ann.title}
                    </h4>
                    <p className="text-slate-300 mt-0.5">{ann.content}</p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
