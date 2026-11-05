import React from 'react';
import { useAppContext } from '../store/AppContext';
import { useOrganization } from '../store/OrganizationContext';
import type { MatchFormat } from '../types';
import { useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import { AlertTriangle, Bell, Shield, Users, CalendarDays, Target, Star, Award, Trophy, History, MapPin, Skull } from 'lucide-react';
import { PremiumRankingCard } from '../components/dashboard/PremiumRankingCard';
import { useRankings } from '../hooks/useRankings';
import { BirthdaysCard } from '../components/dashboard/BirthdaysCard';
import { GeneralFinanceCard } from '../components/dashboard/GeneralFinanceCard';

const SoccerBallIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <polygon points="12 7 15.5 9.5 14 13.5 10 13.5 8.5 9.5" fill="currentColor" fillOpacity="0.25" />
    <line x1="12" y1="2" x2="12" y2="7" />
    <line x1="21.5" y1="8.5" x2="15.5" y2="9.5" />
    <line x1="18" y1="19.5" x2="14" y2="13.5" />
    <line x1="6" y1="19.5" x2="10" y2="13.5" />
    <line x1="2.5" y1="8.5" x2="8.5" y2="9.5" />
  </svg>
);

const CleatBootIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 14 L7 14 L10 11 L15 11 L17 13 L21 13 C22 13 22.5 14 21.5 15 L19 17.5 C18 18.5 16.5 19 15 19 L4 19 C3 19 2 18 2 17 L2 15 C2 14.5 2.5 14 3 14 Z" fill="currentColor" fillOpacity="0.25" />
    <circle cx="6" cy="21" r="1" fill="currentColor" />
    <circle cx="11" cy="21" r="1" fill="currentColor" />
    <circle cx="16" cy="21" r="1" fill="currentColor" />
  </svg>
);

const Dashboard: React.FC = () => {
  const { state } = useAppContext();
  const { currentOrganization, effectivePremiumAccess } = useOrganization();


  
  const navigate = useNavigate();
  const { rankingPontos, rankingGols, rankingAssistencias, rankingCampeoes, rankingRalabosta } = useRankings();

  const players = state?.players || [];
  const announcements = state?.announcements || [];

  const mensalistasCount = players.filter(p => p && (p.category || '').toLowerCase().trim() === 'mensalista').length;
  const diaristasCount = players.filter(p => p && (p.category || '').toLowerCase().trim() === 'diarista').length;
  const totalMatches = state?.history?.length || 0;
  const totalGoals = players.reduce((sum, p) => sum + (p.goals || 0), 0);
  const totalAssists = players.reduce((sum, p) => sum + (p.assists || 0), 0);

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
            ⚽ {((currentOrganization?.game_format as MatchFormat) || state?.currentFormat || 'Fut7').toUpperCase()}
          </span>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 font-bold">
            <Shield className="w-3.5 h-3.5 text-primary" />
            <span>{effectivePremiumAccess ? '👑 Plano Premium' : '🔵 Plano Básico'}</span>
          </div>
        </div>
      </div>

      {/* RESUMO DA TEMPORADA */}
      <div className="neon-card rounded-3xl p-4 md:p-5 border border-blue-500/20 bg-[#121214] shadow-[0_0_20px_rgba(59,130,246,0.05)] relative overflow-hidden">
        <div className="flex items-center gap-2 mb-4">
          <Award className="w-4 h-4 text-slate-300" />
          <h2 className="text-sm font-black text-white uppercase tracking-widest">Resumo da Temporada</h2>
        </div>

        <div className="grid grid-cols-2 gap-3 md:gap-4">
          {/* Jogadores */}
          <div className="bg-[#18181b] p-3 rounded-2xl border border-blue-500/30 relative overflow-hidden group">
            <Users className="absolute -right-3 -bottom-3 w-14 h-14 text-blue-500/5 group-hover:text-blue-500/10 transition-colors" />
            <div className="relative z-10">
              <div className="flex items-center gap-1 mb-1 text-blue-400">
                <Users className="w-3.5 h-3.5" />
              </div>
              <p className="text-2xl font-black text-white leading-tight mt-0.5">{players.length}</p>
              <span className="text-[10px] font-bold text-slate-400 block mt-0.5">Jogadores</span>
              
              <div className="mt-2 flex flex-col gap-0.5 text-[9px] font-black uppercase tracking-wider">
                <span className="text-neon-green">{mensalistasCount} Mensalistas</span>
                <span className="text-neon-red">{diaristasCount} Diaristas</span>
              </div>
            </div>
          </div>

          {/* Partidas */}
          <div className="bg-[#18181b] p-3 rounded-2xl border border-orange-500/30 relative overflow-hidden group">
            <Trophy className="absolute -right-3 -bottom-3 w-14 h-14 text-orange-500/5 group-hover:text-orange-500/10 transition-colors" />
            <div className="relative z-10">
              <div className="flex items-center gap-1 mb-1 text-orange-400">
                <CalendarDays className="w-3.5 h-3.5" />
              </div>
              <p className="text-2xl font-black text-white leading-tight mt-0.5">{totalMatches}</p>
              <span className="text-[10px] font-bold text-slate-400 block mt-0.5">Partidas</span>
            </div>
          </div>

          {/* Gols */}
          <div className="bg-[#18181b] p-3 rounded-2xl border border-green-500/30 relative overflow-hidden group">
            <Target className="absolute -right-3 -bottom-3 w-14 h-14 text-green-500/5 group-hover:text-green-500/10 transition-colors" />
            <div className="relative z-10">
              <div className="flex items-center gap-1 mb-1 text-green-400">
                <Target className="w-3.5 h-3.5" />
              </div>
              <p className="text-2xl font-black text-white leading-tight mt-0.5">{totalGoals}</p>
              <span className="text-[10px] font-bold text-slate-400 block mt-0.5">Gols</span>
            </div>
          </div>

          {/* Assistências */}
          <div className="bg-[#18181b] p-3 rounded-2xl border border-purple-500/30 relative overflow-hidden group">
            <Star className="absolute -right-3 -bottom-3 w-14 h-14 text-purple-500/5 group-hover:text-purple-500/10 transition-colors" />
            <div className="relative z-10">
              <div className="flex items-center gap-1 mb-1 text-purple-400">
                <Star className="w-3.5 h-3.5" />
              </div>
              <p className="text-2xl font-black text-white leading-tight mt-0.5">{totalAssists}</p>
              <span className="text-[10px] font-bold text-slate-400 block mt-0.5">Assistências</span>
            </div>
          </div>
        </div>
      </div>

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

      {/* FINANCEIRO GERAL */}
      <GeneralFinanceCard />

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
