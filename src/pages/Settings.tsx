import React, { useState, useEffect } from 'react';
import { useAppContext } from '../store/AppContext';
import { useOrganization } from '../store/OrganizationContext';
import { playerService } from '../services/playerService';
import { isGoalkeeper } from '../utils/positionColors';
import type { MatchFormat } from '../types';
import { Check, Info, AlertTriangle, Save } from 'lucide-react';
import clsx from 'clsx';

const FORMAT_OPTIONS: {
  id: MatchFormat;
  title: string;
  subtitle: string;
  playersPerTeam: string;
  isDefault?: boolean;
}[] = [
  {
    id: 'Fut5',
    title: 'FUT5',
    subtitle: 'Futebol Society / Salão',
    playersPerTeam: '5 jogadores por time (1 gol + 4 linha)',
  },
  {
    id: 'Fut7',
    title: 'FUT7',
    subtitle: 'Futebol Society Padrão (Oficial)',
    playersPerTeam: '7 jogadores por time (1 gol + 6 linha)',
    isDefault: true,
  },
  {
    id: 'Fut11',
    title: 'FUT11',
    subtitle: 'Futebol de Campo Clássico',
    playersPerTeam: '11 jogadores por time (2 equipes)',
  },
];

const Settings: React.FC = () => {
  const { state, updateState } = useAppContext();
  const { currentOrganization, role, updateGameFormat } = useOrganization();

  const activeOrgFormat: MatchFormat = (currentOrganization?.game_format as MatchFormat) || 'Fut7';

  const [selectedFormat, setSelectedFormat] = useState<MatchFormat>(activeOrgFormat);
  const [customTeamNames, setCustomTeamNames] = useState(state.customTeamNames);
  const [defaultMensalistaVal, setDefaultMensalistaVal] = useState(state.defaultMensalistaVal || 50);
  const [defaultDiaristaVal, setDefaultDiaristaVal] = useState(state.defaultDiaristaVal || 20);

  const [isSaving, setIsSaving] = useState(false);
  const [successFeedback, setSuccessFeedback] = useState<string | null>(null);
  const [errorFeedback, setErrorFeedback] = useState<string | null>(null);

  // Manter selectedFormat sincronizado com a organização ativa
  useEffect(() => {
    setSelectedFormat(activeOrgFormat);
  }, [activeOrgFormat]);

  const canEditSettings = role ? ['proprietario', 'administrador'].includes(role) : false;

  const handleTeamNameChange = (index: number, val: string) => {
    const newNames = [...customTeamNames];
    newNames[index] = val;
    setCustomTeamNames(newNames);
  };

  const handleSave = async () => {
    setIsSaving(true);
    setSuccessFeedback(null);
    setErrorFeedback(null);

    try {
      // 1. Atualizar formato no banco e no contexto caso tenha sido alterado
      let formatChanged = false;
      if (selectedFormat !== activeOrgFormat) {
        if (!canEditSettings) {
          setErrorFeedback('Você não tem permissão para alterar o formato de futebol.');
          setIsSaving(false);
          return;
        }

        const res = await updateGameFormat(selectedFormat);
        if (!res.success) {
          setErrorFeedback(res.error || 'Erro ao persistir a modalidade no banco de dados.');
          setSelectedFormat(activeOrgFormat);
          setIsSaving(false);
          return;
        }
        formatChanged = true;
      }

      if (defaultMensalistaVal <= 0 || defaultDiaristaVal <= 0) {
        setErrorFeedback('Os valores de mensalidade e diária devem ser maiores que zero.');
        setIsSaving(false);
        return;
      }

      // 2. Atualizar estado dos jogadores com os novos valores padrão (preservando isenção dos goleiros)
      const updatedPlayers = (state.players || []).map(p => {
        if (isGoalkeeper(p.position)) {
          return { ...p, value: 0 };
        }
        const cat = (p.category || '').toLowerCase().trim();
        if (cat === 'mensalista') {
          return { ...p, value: defaultMensalistaVal };
        } else if (cat === 'diarista') {
          return { ...p, value: defaultDiaristaVal };
        }
        return p;
      });

      if (currentOrganization?.id) {
        await playerService.updateDefaultValues(currentOrganization.id, defaultMensalistaVal, defaultDiaristaVal);
      }

      // 3. Atualizar estado geral (nomes dos times, valores e lista de jogadores)
      updateState({
        customTeamNames,
        defaultMensalistaVal,
        defaultDiaristaVal,
        currentFormat: selectedFormat,
        players: updatedPlayers,
      });

      if (formatChanged) {
        setSuccessFeedback(`Formato de futebol alterado com sucesso para ${selectedFormat.toUpperCase()}.`);
      } else {
        setSuccessFeedback('Configurações salvas com sucesso!');
      }

      // Limpar feedback após 4 segundos
      setTimeout(() => {
        setSuccessFeedback(null);
      }, 4000);
    } catch (err: any) {
      console.error('Erro ao salvar configurações:', err);
      setErrorFeedback(err.message || 'Erro inesperado ao salvar configurações.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6 pb-20 max-w-2xl">
      <div>
        <h1 className="text-xl font-black text-white uppercase tracking-wider">Configurações do Racha</h1>
        <p className="text-xs text-slate-400">
          Personalize as regras, modalidades e valores de <strong className="text-amber-300">{currentOrganization?.name || 'Seu Time'}</strong>.
        </p>
      </div>

      {/* FEEDBACK MENSAGENS */}
      {successFeedback && (
        <div className="p-3.5 bg-neon-green/10 border border-neon-green/40 rounded-2xl flex items-center gap-3 text-neon-green text-xs font-bold animate-fadeIn">
          <Check className="w-4 h-4 shrink-0 text-neon-green" />
          <span>{successFeedback}</span>
        </div>
      )}

      {errorFeedback && (
        <div className="p-3.5 bg-red-500/10 border border-red-500/40 rounded-2xl flex items-center gap-3 text-red-400 text-xs font-bold animate-fadeIn">
          <AlertTriangle className="w-4 h-4 shrink-0 text-red-400" />
          <span>{errorFeedback}</span>
        </div>
      )}

      {/* SEÇÃO OBRIGATÓRIA: FORMATO DE FUTEBOL DO RACHA */}
      <div className="neon-card p-5 rounded-2xl space-y-4 border border-white/10 bg-dark-900/60">
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-neon-cyan/10 border border-neon-cyan/30 flex items-center justify-center text-neon-cyan">
              <i className="fa-solid fa-futbol text-sm"></i>
            </div>
            <div>
              <h2 className="text-xs font-black text-white uppercase tracking-wider">
                Formato de Futebol do Racha
              </h2>
              <p className="text-[11px] text-slate-400">
                Selecione a modalidade oficial. Cada modalidade mantém seus dados e histórico 100% isolados.
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-neon-cyan/10 border border-neon-cyan/30 text-neon-cyan font-black text-[10px] uppercase">
            Ativo: {activeOrgFormat}
          </span>
        </div>

        {!canEditSettings && (
          <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl flex items-center gap-2 text-amber-300 text-[11px]">
            <Info className="w-4 h-4 shrink-0 text-amber-400" />
            <span>Apenas Administradores e Proprietários podem alterar a modalidade do racha.</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          {FORMAT_OPTIONS.map((opt) => {
            const isSelected = selectedFormat === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                disabled={!canEditSettings}
                onClick={() => setSelectedFormat(opt.id)}
                className={clsx(
                  "p-4 rounded-2xl border text-left flex flex-col justify-between transition-all relative overflow-hidden",
                  isSelected
                    ? "border-neon-cyan bg-neon-cyan/10 shadow-[0_0_15px_rgba(0,240,255,0.15)] ring-1 ring-neon-cyan"
                    : "border-white/10 bg-dark-950/80 hover:border-white/20 text-slate-400",
                  !canEditSettings && "opacity-60 cursor-not-allowed"
                )}
              >
                {opt.isDefault && (
                  <span className="absolute top-2.5 right-2.5 bg-neon-green/20 text-neon-green border border-neon-green/30 text-[9px] font-black px-1.5 py-0.5 rounded uppercase tracking-wider">
                    Padrão
                  </span>
                )}

                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className={clsx("text-base font-black tracking-wider", isSelected ? "text-neon-cyan" : "text-white")}>
                      {opt.title}
                    </span>
                    {isSelected && <Check className="w-4 h-4 text-neon-cyan" />}
                  </div>
                  <p className="text-[11px] font-bold text-slate-300 leading-snug">
                    {opt.subtitle}
                  </p>
                </div>

                <div className="mt-3 pt-2.5 border-t border-white/5">
                  <span className="text-[10px] text-slate-400 block font-medium">
                    {opt.playersPerTeam}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* SEÇÃO: NOMES CUSTOMIZADOS DOS TIMES */}
      <div className="neon-card p-5 rounded-2xl space-y-4 border border-white/10 bg-dark-900/60">
        <div className="space-y-3 border-b border-white/10 pb-4">
          <h3 className="font-bold text-white uppercase text-xs flex items-center gap-2">
            <i className="fa-solid fa-shield-halved text-neon-cyan"></i> Nomes Customizados dos Times
          </h3>
          <p className="text-[11px] text-slate-400">
            Defina os nomes exibidos na montagem e no histórico de partidas.
          </p>
          <div className="grid grid-cols-2 gap-3 pt-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i}>
                <label className="text-[10px] text-slate-400 font-bold uppercase ml-1">Time {i + 1}</label>
                <input
                  type="text"
                  value={customTeamNames[i] || ''}
                  onChange={(e) => handleTeamNameChange(i, e.target.value)}
                  className="w-full bg-dark-950 border border-white/10 p-2.5 rounded-xl text-white font-medium focus:outline-none focus:border-neon-cyan mt-1 text-xs"
                />
              </div>
            ))}
          </div>
        </div>

        {/* SEÇÃO: VALORES PADRÃO */}
        <div className="space-y-3 pt-1">
          <h3 className="font-bold text-white uppercase text-xs flex items-center gap-2">
            <i className="fa-solid fa-coins text-amber-400"></i> Valores Padrão Financeiros
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] text-slate-400 font-bold uppercase ml-1">Mensalidade (R$)</label>
              <input
                type="number"
                value={defaultMensalistaVal}
                onChange={(e) => setDefaultMensalistaVal(parseFloat(e.target.value) || 0)}
                className="w-full bg-dark-950 border border-white/10 p-2.5 rounded-xl text-white font-bold focus:outline-none focus:border-neon-cyan mt-1 text-xs"
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-400 font-bold uppercase ml-1">Diária (R$)</label>
              <input
                type="number"
                value={defaultDiaristaVal}
                onChange={(e) => setDefaultDiaristaVal(parseFloat(e.target.value) || 0)}
                className="w-full bg-dark-950 border border-white/10 p-2.5 rounded-xl text-white font-bold focus:outline-none focus:border-neon-cyan mt-1 text-xs"
              />
            </div>
          </div>
        </div>
      </div>

      {/* BOTÃO SALVAR CONFIGURAÇÕES */}
      <button
        onClick={handleSave}
        disabled={isSaving}
        className={clsx(
          "w-full bg-dark-800 text-neon-green font-black py-3.5 rounded-xl text-xs uppercase tracking-wider neon-btn-green transition flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(0,255,136,0.15)]",
          isSaving ? "opacity-60 cursor-wait" : "cursor-pointer"
        )}
      >
        <Save className="w-4 h-4 text-neon-green" />
        {isSaving ? 'SALVANDO CONFIGURAÇÕES...' : 'SALVAR CONFIGURAÇÕES'}
      </button>
    </div>
  );
};

export default Settings;
