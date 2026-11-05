import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import type { Player, MatchFormat, PlayerCategory, LegacyPlayer } from '../types';
import PlayerCard from '../components/players/PlayerCard';
import PlayerModal from '../components/players/PlayerModal';
import { useOrganization } from '../store/OrganizationContext';
import { useAppContext } from '../store/AppContext';
import { playerService } from '../services/playerService';
import { isGoalkeeper } from '../utils/positionColors';

const Players: React.FC = () => {
  const { currentOrganization, role } = useOrganization();
  const { state, updateState } = useAppContext();
  const organizationId = currentOrganization?.id;
  const activeFormat: MatchFormat = (currentOrganization?.game_format as MatchFormat) || 'Fut7';

  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [filterCategory, setFilterCategory] = useState<'todos' | 'mensalista' | 'diarista'>('todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [playerToEdit, setPlayerToEdit] = useState<Player | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  
  // Custom Toast State
  const [toast, setToast] = useState<{
    show: boolean;
    title: string;
    playerName: string;
    category: string;
    isEdit: boolean;
  } | null>(null);

  const canEdit = role ? ['proprietario', 'administrador', 'assistente'].includes(role) : false;

  const defaultMensalistaRef = useRef(state?.defaultMensalistaVal || 50);
  const defaultDiaristaRef = useRef(state?.defaultDiaristaVal || 20);
  const statePlayersRef = useRef<LegacyPlayer[]>(state?.players || []);

  defaultMensalistaRef.current = state?.defaultMensalistaVal || 50;
  defaultDiaristaRef.current = state?.defaultDiaristaVal || 20;
  statePlayersRef.current = state?.players || [];

  const fetchPlayers = useCallback(async () => {
    if (!organizationId) return;
    try {
      setLoading(true);
      setError(null);
      const data = await playerService.getPlayers(organizationId, activeFormat);
      setPlayers(data);

      // Sincronizar automaticamente com o AppContext para Controle de Mensalidades e Dashboard
      const defaultMensalista = defaultMensalistaRef.current;
      const defaultDiarista = defaultDiaristaRef.current;
      const currentLegacy = statePlayersRef.current;

      const legacyList: LegacyPlayer[] = data.map(p => {
        const isGk = isGoalkeeper(p.position);
        const cat = (p.category || 'mensalista').toLowerCase().trim();
        const isMen = cat === 'mensalista';
        const legacyCat: PlayerCategory = isMen ? 'mensalista' : 'diarista';
        const standardVal = isMen ? defaultMensalista : defaultDiarista;
        const val = isGk ? 0 : ((p.daily_value && p.daily_value > 0) ? p.daily_value : standardVal);
        const existing = currentLegacy.find(x => x.id === p.id);

        return {
          id: p.id,
          name: p.name,
          nickname: p.nickname || '',
          position: (p.position || 'goleiro').toLowerCase() as any,
          category: legacyCat,
          value: val,
          photo: p.photo_url || undefined,
          birth_date: p.birth_date,
          matches: existing?.matches || 0,
          goals: existing?.goals || 0,
          assists: existing?.assists || 0,
          yellowCards: existing?.yellowCards || 0,
          blueCards: existing?.blueCards || 0,
          redCards: existing?.redCards || 0,
        };
      });

      updateState({ players: legacyList });
    } catch (err: any) {
      console.error('Erro ao carregar jogadores:', err);
      setError(err.message || 'Erro ao carregar jogadores.');
    } finally {
      setLoading(false);
    }
  }, [organizationId, activeFormat, updateState]);

  useEffect(() => {
    fetchPlayers();
  }, [fetchPlayers]);

  const totalPlayers = players.length;
  const mensalistasCount = players.filter(p => (p.category || '').toLowerCase().trim() === 'mensalista').length;
  const diaristasCount = players.filter(p => (p.category || '').toLowerCase().trim() === 'diarista').length;

  const filteredPlayers = useMemo(() => {
    return players
      .filter(p => {
        if (filterCategory === 'todos') return true;
        return (p.category || '').toLowerCase().trim() === filterCategory;
      })
      .filter(p => 
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        (p.nickname && p.nickname.toLowerCase().includes(searchQuery.toLowerCase()))
      )
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' }));
  }, [players, filterCategory, searchQuery]);

  const handleEditPlayer = (player: Player) => {
    setPlayerToEdit(player);
    setIsModalOpen(true);
  };

  const handleDeletePlayer = async (id: string) => {
    if (!organizationId) return;
    if (confirm("Tem certeza que deseja remover este atleta?")) {
      try {
        await playerService.deletePlayer(id, organizationId);
        await fetchPlayers();
      } catch (err: any) {
        alert(err.message || 'Erro ao excluir jogador. Verifique se ele não possui dependências (ex: partidas).');
      }
    }
  };

  const handleSavePlayer = async (playerData: Partial<Player>, photoFile: File | null) => {
    if (!organizationId) return;
    try {
      setIsSaving(true);
      setSaveError(null);
      
      let finalPhotoUrl = playerData.photo_url;
      if (photoFile) {
        finalPhotoUrl = await playerService.uploadPhoto(photoFile, organizationId);
      }

      const isGk = isGoalkeeper(playerData.position);
      const defaultVal = isGk ? 0 : (((playerData.category || '').toLowerCase().trim() === 'diarista') 
        ? (state.defaultDiaristaVal || 20) 
        : (state.defaultMensalistaVal || 50));

      const finalPlayerData = {
        ...playerData,
        daily_value: isGk ? 0 : ((playerData.daily_value !== undefined && playerData.daily_value > 0)
          ? playerData.daily_value
          : defaultVal),
        photo_url: finalPhotoUrl
      };

      const isEdit = !!playerToEdit?.id;
      if (isEdit) {
        await playerService.updatePlayer(playerToEdit!.id, finalPlayerData, organizationId);
      } else {
        await playerService.createPlayer({ ...finalPlayerData, game_format: activeFormat }, organizationId, activeFormat);
      }
      
      // Sucesso
      setIsModalOpen(false);
      setPlayerToEdit(null);
      await fetchPlayers(); // Atualiza a fonte global instantaneamente (Supabase)
      
      // Dispara o Toast
      setToast({
        show: true,
        title: isEdit ? 'JOGADOR ATUALIZADO COM SUCESSO' : 'JOGADOR SALVO COM SUCESSO',
        playerName: finalPlayerData.name || '',
        category: finalPlayerData.category || 'mensalista',
        isEdit
      });
      
      // Auto-esconder toast após 3 segundos
      setTimeout(() => {
        setToast(null);
      }, 3000);
      
    } catch (err: any) {
      console.error("Erro ao salvar jogador:", err);
      // Mantém o modal aberto e exibe erro amigável na tela
      setSaveError("Não foi possível salvar o jogador. Verifique os dados e tente novamente.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleCategory = async (player: Player) => {
    if (!organizationId) return;
    try {
      const isGk = isGoalkeeper(player.position);
      const isCurrentMen = (player.category || '').toLowerCase().trim() === 'mensalista';
      const newCategory: 'mensalista' | 'diarista' = isCurrentMen ? 'diarista' : 'mensalista';
      const defaultValue = isGk ? 0 : (newCategory === 'mensalista'
        ? (state.defaultMensalistaVal || 50)
        : (state.defaultDiaristaVal || 20));
      
      // Update local state optimistically
      setPlayers(prev => prev.map(p => 
        p.id === player.id ? { ...p, category: newCategory, daily_value: defaultValue } : p
      ));

      // Update global context state optimistically so MonthlyPayments & Dashboard reflect it instantly
      if (state.players) {
        updateState({
          players: state.players.map(p => 
            p.id === player.id ? { ...p, category: newCategory, value: defaultValue } : p
          )
        });
      }

      await playerService.updatePlayer(player.id, { category: newCategory, daily_value: defaultValue }, organizationId);
    } catch (err: any) {
      console.error('Erro ao alternar categoria:', err);
      // Revert on error by refetching
      fetchPlayers();
      alert('Erro ao alterar categoria do jogador.');
    }
  };

  const openNewPlayerModal = () => {
    setPlayerToEdit(null);
    setSaveError(null);
    setIsModalOpen(true);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-slate-400">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-neon-cyan mb-4"></div>
        <p className="text-sm">Carregando jogadores...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-500/10 border border-red-500/50 p-4 rounded-xl text-center">
        <p className="text-red-400 text-sm">{error}</p>
        <button onClick={fetchPlayers} className="mt-4 px-4 py-2 bg-dark-800 text-white rounded-lg text-xs font-bold hover:bg-dark-700">
          Tentar novamente
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="w-full max-w-4xl lg:max-w-6xl mx-auto space-y-6">
        
        {/* Título e Subtítulo - Reorganizado para ficar alinhado */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-xl md:text-2xl font-black text-white uppercase tracking-tight">Gestão de Jogadores</h2>
            <p className="text-xs md:text-sm text-slate-400">Gerencie o plantel do seu time.</p>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span className="px-3 py-1 rounded-xl bg-neon-cyan/10 border border-neon-cyan/40 text-neon-cyan font-black text-xs uppercase tracking-wider shadow-[0_0_8px_rgba(0,240,255,0.15)] flex items-center gap-1.5">
              <i className="fa-solid fa-futbol text-xs"></i>
              Modalidade: {activeFormat.toUpperCase()}
            </span>
          </div>
        </div>

      {/* BOTÃO NOVO JOGADOR ALINHADO À DIREITA */}
      <div className="flex justify-end">
        {canEdit && (
          <button 
            onClick={openNewPlayerModal} 
            className="bg-blue-600 hover:bg-blue-500 text-white px-5 py-2.5 sm:px-6 sm:py-3 rounded-xl font-bold text-sm flex items-center gap-2 shadow-[0_0_15px_rgba(37,99,235,0.4)] transition-all active:scale-95 whitespace-nowrap"
          >
            <i className="fa-solid fa-user-plus"></i>
            <span>Novo Jogador</span>
          </button>
        )}
      </div>

      {/* CAMPO DE PESQUISA */}
      <div className="bg-dark-900 border border-white/10 rounded-2xl p-2 sm:p-3 shadow-lg w-full">
        <div className="relative flex items-center">
          <i className="fa-solid fa-magnifying-glass absolute left-3 text-slate-500 text-sm"></i>
          <input 
            type="text" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Pesquisar jogador por nome ou apelido..." 
            className="w-full bg-dark-950 border border-white/5 rounded-xl pl-9 pr-3 py-3 text-sm text-white focus:outline-none focus:border-blue-500/50 transition-colors placeholder:text-slate-600"
          />
        </div>
      </div>

      {/* 3 CARDS (TODOS, MENSALISTAS, DIARISTAS) */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <div onClick={() => setFilterCategory('todos')} className={`py-2 px-1 sm:py-3 rounded-xl sm:rounded-2xl flex flex-col justify-center items-center cursor-pointer border transition-all h-[64px] sm:h-[72px] ${filterCategory === 'todos' ? 'border-blue-500/80 bg-blue-500/20 shadow-[0_0_15px_rgba(59,130,246,0.15)]' : 'border-blue-500/30 bg-blue-500/5 hover:bg-blue-500/10'}`}>
          <span className="text-blue-400 font-black text-[10px] sm:text-xs uppercase tracking-wider text-center">TODOS</span>
          <span className="text-lg sm:text-xl font-black text-white text-center leading-none mt-1">{totalPlayers}</span>
        </div>

        <div onClick={() => setFilterCategory('mensalista')} className={`py-2 px-1 sm:py-3 rounded-xl sm:rounded-2xl flex flex-col justify-center items-center cursor-pointer border transition-all h-[64px] sm:h-[72px] ${filterCategory === 'mensalista' ? 'border-emerald-500/80 bg-emerald-500/20 shadow-[0_0_15px_rgba(16,185,129,0.15)]' : 'border-emerald-500/30 bg-emerald-500/5 hover:bg-emerald-500/10'}`}>
          <span className="text-emerald-400 font-black text-[10px] sm:text-xs uppercase tracking-wider text-center">MENSALISTAS</span>
          <span className="text-lg sm:text-xl font-black text-white text-center leading-none mt-1">{mensalistasCount}</span>
        </div>

        <div onClick={() => setFilterCategory('diarista')} className={`py-2 px-1 sm:py-3 rounded-xl sm:rounded-2xl flex flex-col justify-center items-center cursor-pointer border transition-all h-[64px] sm:h-[72px] ${filterCategory === 'diarista' ? 'border-orange-500/80 bg-orange-500/20 shadow-[0_0_15px_rgba(249,115,22,0.15)]' : 'border-orange-500/30 bg-orange-500/5 hover:bg-orange-500/10'}`}>
          <span className="text-orange-400 font-black text-[10px] sm:text-xs uppercase tracking-wider text-center">DIARISTAS</span>
          <span className="text-lg sm:text-xl font-black text-white text-center leading-none mt-1">{diaristasCount}</span>
        </div>
      </div>

      <div className="space-y-2">
        {filteredPlayers.length === 0 ? (
          <div className="text-center py-10">
            <i className="fa-solid fa-users-slash text-3xl text-slate-600 mb-3"></i>
            <p className="text-slate-400 text-sm">Nenhum jogador encontrado.</p>
          </div>
        ) : (
          filteredPlayers.map(player => (
              <PlayerCard 
                key={player.id} 
                player={player} 
                onEdit={handleEditPlayer} 
                onToggleCategory={handleToggleCategory}
                canEdit={canEdit}
              />
          ))
        )}
      </div>

      </div>

      <PlayerModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSave={handleSavePlayer} 
        onDelete={handleDeletePlayer}
        playerToEdit={playerToEdit} 
        isSaving={isSaving}
        saveError={saveError}
        gameFormat={activeFormat}
      />

      {/* TOAST DE SUCESSO */}
      {toast?.show && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[100] animate-in slide-in-from-bottom-5 fade-in duration-300">
          <div className="bg-dark-900 border-2 border-neon-cyan/50 shadow-[0_0_30px_rgba(0,255,255,0.2)] rounded-2xl p-4 flex items-start gap-4 min-w-[320px] relative">
            <button 
              onClick={() => setToast(null)}
              className="absolute top-2 right-2 text-slate-500 hover:text-white transition-colors"
            >
              <i className="fa-solid fa-xmark"></i>
            </button>
            <div className="w-10 h-10 rounded-full bg-neon-cyan/20 flex items-center justify-center shrink-0 border border-neon-cyan/30 text-neon-cyan mt-0.5">
              <i className="fa-solid fa-check text-xl"></i>
            </div>
            <div>
              <p className="text-neon-cyan font-black text-xs uppercase tracking-wider mb-1">
                {toast.title}
              </p>
              <p className="text-white font-bold text-lg leading-tight mb-1">
                {toast.playerName}
              </p>
              <span className={`inline-block text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded border ${
                toast.category === 'mensalista' 
                  ? 'bg-neon-green/10 text-neon-green border-neon-green/30' 
                  : 'bg-neon-orange/10 text-neon-orange border-neon-orange/30'
              }`}>
                {toast.category}
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Players;
