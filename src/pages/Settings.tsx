import React, { useState } from 'react';
import { useAppContext } from '../store/AppContext';
import { useOrganization } from '../store/OrganizationContext';
import { playerService } from '../services/playerService';
import { isGoalkeeper } from '../utils/positionColors';
import type { MatchFormat } from '../types';
import { Check, AlertTriangle, Save, ChevronDown, Lock } from 'lucide-react';
import clsx from 'clsx';

const Settings: React.FC = () => {
  const { state, updateState } = useAppContext();
  const { currentOrganization, role } = useOrganization();

  const activeOrgFormat: MatchFormat = (currentOrganization?.game_format as MatchFormat) || 'Fut7';

  // ESTADO DO ACCORDION PRINCIPAL (INICIA FECHADO POR PADRÃO)
  const [isRachaConfigOpen, setIsRachaConfigOpen] = useState<boolean>(false);

  const [customTeamNames, setCustomTeamNames] = useState(state.customTeamNames);
  const [defaultMensalistaVal, setDefaultMensalistaVal] = useState(state.defaultMensalistaVal || 50);
  const [defaultDiaristaVal, setDefaultDiaristaVal] = useState(state.defaultDiaristaVal || 20);

  const [isSaving, setIsSaving] = useState(false);
  const [successFeedback, setSuccessFeedback] = useState<string | null>(null);
  const [errorFeedback, setErrorFeedback] = useState<string | null>(null);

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
      if (defaultMensalistaVal <= 0 || defaultDiaristaVal <= 0) {
        setErrorFeedback('Os valores de mensalidade e diária devem ser maiores que zero.');
        setIsSaving(false);
        return;
      }

      // Atualizar estado dos jogadores com os novos valores padrão (preservando isenção dos goleiros)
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

      updateState({
        customTeamNames,
        defaultMensalistaVal,
        defaultDiaristaVal,
        currentFormat: activeOrgFormat,
        players: updatedPlayers,
      });

      setSuccessFeedback('Configurações salvas com sucesso!');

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
          Personalize as regras e valores de <strong className="text-amber-300">{currentOrganization?.name || 'Seu Time'}</strong>.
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

      {/* CONTAINER PRINCIPAL RETRÁTIL (ACCORDION) */}
      <div className="space-y-4">

        {/* 1. ACCORDION PRINCIPAL: MODALIDADE DO RACHA (SOMENTE LEITURA) */}
        <div className="bg-dark-900/90 border border-white/10 rounded-2xl overflow-hidden backdrop-blur-md transition-all shadow-xl">

          {/* CABEÇALHO CLICÁVEL DO ACCORDION */}
          <div
            onClick={() => setIsRachaConfigOpen((prev) => !prev)}
            className="px-4 py-3 flex items-center justify-between cursor-pointer hover:bg-white/5 transition-colors select-none"
          >
            <div className="flex items-center gap-3 pr-2">
              <div className="w-9 h-9 rounded-xl bg-neon-cyan/10 border border-neon-cyan/30 flex items-center justify-center text-neon-cyan shrink-0 font-bold text-base">
                <Lock className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-black text-white uppercase tracking-wider">
                  MODALIDADE DO RACHA
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <span className="px-2.5 py-1 rounded-lg bg-neon-cyan/10 border border-neon-cyan/30 text-neon-cyan font-black text-[10px] uppercase tracking-wider">
                ATIVO: {activeOrgFormat}
              </span>
              <ChevronDown
                className={clsx(
                  'w-5 h-5 text-neon-cyan transition-transform duration-300 ease-in-out',
                  isRachaConfigOpen ? 'rotate-180' : 'rotate-0'
                )}
              />
            </div>
          </div>

          {/* CONTEÚDO INTERNO EXPANSÍVEL DO ACCORDION */}
          <div
            className={clsx(
              'grid transition-all duration-300 ease-in-out overflow-hidden',
              isRachaConfigOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
            )}
          >
            <div className="overflow-hidden">
              <div className="p-5 border-t border-white/10 space-y-6 bg-dark-950/80">

                {/* 1. MODALIDADE OFICIAL (SOMENTE LEITURA / PERMANENTE) */}
                <div className="space-y-3">
                  <span className="text-xs font-black text-white uppercase tracking-wider block">
                    MODALIDADE OFICIAL
                  </span>

                  <div className="w-full p-4 rounded-2xl border border-neon-cyan/40 bg-neon-cyan/5 flex items-center justify-between">
                    <div>
                      <span className="text-base font-black tracking-wider text-neon-cyan">
                        {activeOrgFormat.toUpperCase()}
                      </span>
                      <p className="text-[11px] text-slate-400 mt-1">
                        Definida no cadastro do racha e aplicada em todo o sistema.
                      </p>
                    </div>
                    <Lock className="w-5 h-5 text-neon-cyan shrink-0" />
                  </div>

                  <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl flex items-start gap-2 text-amber-300 text-[11px]">
                    <Lock className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                    <span>
                      A modalidade é <strong>permanente</strong> e não pode ser alterada — nem por aqui, nem por requisições diretas. Para mudar, seria necessário criar um novo racha.
                    </span>
                  </div>
                </div>

                {/* 2. SEÇÃO: NOMES CUSTOMIZADOS DOS TIMES */}
                <div className="space-y-3 border-t border-white/10 pt-5">
                  <h3 className="font-bold text-white uppercase text-xs flex items-center gap-2">
                    <i className="fa-solid fa-shield-halved text-neon-cyan"></i> NOMES CUSTOMIZADOS DOS TIMES
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Defina os nomes exibidos na montagem e no histórico de partidas.
                  </p>
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    {[0, 1, 2, 3].map((i) => (
                      <div key={i} onClick={(e) => e.stopPropagation()}>
                        <label className="text-[10px] text-slate-400 font-bold uppercase ml-1">TIME {i + 1}</label>
                        <input
                          type="text"
                          value={customTeamNames[i] || ''}
                          onChange={(e) => handleTeamNameChange(i, e.target.value)}
                          className="w-full bg-dark-900 border border-white/10 p-2.5 rounded-xl text-white font-medium text-xs focus:outline-none focus:border-neon-cyan mt-1"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* 3. SEÇÃO: VALORES PADRÃO FINANCEIROS */}
                <div className="space-y-3 border-t border-white/10 pt-5">
                  <h3 className="font-bold text-white uppercase text-xs flex items-center gap-2">
                    <i className="fa-solid fa-coins text-amber-400"></i> VALORES PADRÃO FINANCEIROS
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div onClick={(e) => e.stopPropagation()}>
                      <label className="text-[10px] text-slate-400 font-bold uppercase ml-1">MENSALIDADE (R$)</label>
                      <input
                        type="number"
                        value={defaultMensalistaVal}
                        onChange={(e) => setDefaultMensalistaVal(parseFloat(e.target.value) || 0)}
                        className="w-full bg-dark-900 border border-white/10 p-2.5 rounded-xl text-white font-bold text-sm focus:outline-none focus:border-neon-green mt-1"
                      />
                    </div>
                    <div onClick={(e) => e.stopPropagation()}>
                      <label className="text-[10px] text-slate-400 font-bold uppercase ml-1">DIÁRIA (R$)</label>
                      <input
                        type="number"
                        value={defaultDiaristaVal}
                        onChange={(e) => setDefaultDiaristaVal(parseFloat(e.target.value) || 0)}
                        className="w-full bg-dark-900 border border-white/10 p-2.5 rounded-xl text-white font-bold text-sm focus:outline-none focus:border-neon-green mt-1"
                      />
                    </div>
                  </div>

                  <div className="p-3 bg-neon-green/5 border border-neon-green/20 rounded-xl text-[11px] text-slate-300 flex items-center gap-2">
                    <Check className="w-4 h-4 text-neon-green shrink-0" />
                    <span><strong>Isenção de Goleiros:</strong> Pela regra do sistema, goleiros têm isenção permanente automática (R$ 0,00).</span>
                  </div>
                </div>

                {/* 4. BOTÃO SALVAR CONFIGURAÇÕES */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!canEditSettings) {
                      setErrorFeedback('Você não tem permissão para alterar as configurações.');
                      return;
                    }
                    handleSave();
                  }}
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
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
