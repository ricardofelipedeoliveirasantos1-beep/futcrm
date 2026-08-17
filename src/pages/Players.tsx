import React, { useState, useEffect, useMemo } from 'react';
import type { Player } from '../types';
import PlayerCard from '../components/players/PlayerCard';
import PlayerModal from '../components/players/PlayerModal';
import { useOrganization } from '../store/OrganizationContext';
import { playerService } from '../services/playerService';

const Players: React.FC = () => {
  const { currentOrganization, role } = useOrganization();
  const organizationId = currentOrganization?.id;

  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [filterCategory, setFilterCategory] = useState<'todos' | 'mensalista' | 'diarista'>('todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [playerToEdit, setPlayerToEdit] = useState<Player | null>(null);

  const canEdit = role ? ['proprietario', 'administrador', 'assistente'].includes(role) : false;

  const fetchPlayers = async () => {
    if (!organizationId) return;
    try {
      setLoading(true);
      setError(null);
      const data = await playerService.getPlayers(organizationId);
      setPlayers(data);
    } catch (err: any) {
      setError(err.message || 'Erro ao carregar jogadores.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlayers();
  }, [organizationId]);

  const totalPlayers = players.length;
  const mensalistasCount = players.filter(p => p.category === 'mensalista').length;
  const diaristasCount = players.filter(p => p.category === 'diarista').length;

  const filteredPlayers = useMemo(() => {
    return players
      .filter(p => filterCategory === 'todos' || p.category === filterCategory)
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

  const handleSavePlayer = async (playerData: Partial<Player>) => {
    if (!organizationId) return;
    try {
      if (playerToEdit?.id) {
        await playerService.updatePlayer(playerToEdit.id, playerData, organizationId);
      } else {
        await playerService.createPlayer(playerData, organizationId);
      }
      setIsModalOpen(false);
      setPlayerToEdit(null);
      await fetchPlayers();
    } catch (err: any) {
      alert(err.message || 'Erro ao salvar jogador.');
    }
  };

  const openNewPlayerModal = () => {
    setPlayerToEdit(null);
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
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-black text-white uppercase tracking-wider">Gestão de Jogadores</h1>
        <p className="text-xs text-slate-400">Gerencie o elenco de atletas da organização.</p>
      </div>

      {/* 4 CARDS UNIFORMES COM A MESMA LARGURA E ALTURA */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div onClick={() => setFilterCategory('todos')} className={`neon-card p-3 rounded-2xl flex flex-col justify-between cursor-pointer border transition h-20 ${filterCategory === 'todos' ? 'border-neon-cyan/80 bg-neon-cyan/20' : 'border-neon-cyan/40 bg-neon-cyan/5 hover:bg-neon-cyan/10'}`}>
          <span className="text-neon-cyan font-black text-xs uppercase truncate">TODOS</span>
          <span className="text-sm font-black text-white">{totalPlayers} jogadores</span>
        </div>

        <div onClick={() => setFilterCategory('mensalista')} className={`neon-card p-3 rounded-2xl flex flex-col justify-between cursor-pointer border transition h-20 ${filterCategory === 'mensalista' ? 'border-neon-green/80 bg-neon-green/20' : 'border-neon-green/40 bg-neon-green/5 hover:bg-neon-green/10'}`}>
          <span className="text-neon-green font-black text-xs uppercase truncate">MENSALISTAS</span>
          <span className="text-sm font-black text-neon-green">{mensalistasCount} jogadores</span>
        </div>

        <div onClick={() => setFilterCategory('diarista')} className={`neon-card p-3 rounded-2xl flex flex-col justify-between cursor-pointer border transition h-20 ${filterCategory === 'diarista' ? 'border-neon-orange/80 bg-neon-orange/20' : 'border-neon-orange/40 bg-neon-orange/5 hover:bg-neon-orange/10'}`}>
          <span className="text-neon-orange font-black text-xs uppercase truncate">DIARISTAS</span>
          <span className="text-sm font-black text-neon-orange">{diaristasCount} jogadores</span>
        </div>

        {canEdit && (
          <div onClick={openNewPlayerModal} className="neon-card p-3 rounded-2xl flex flex-col justify-between cursor-pointer border border-neon-purple/40 bg-neon-purple/10 hover:bg-neon-purple/20 transition h-20">
            <div className="flex justify-between items-center text-neon-purple">
              <span className="font-black text-xs uppercase">NOVO</span>
              <i className="fa-solid fa-user-plus text-sm"></i>
            </div>
            <span className="text-[10px] font-bold text-slate-300">Adicionar Atleta</span>
          </div>
        )}
      </div>

      <div className="flex gap-2">
        <input 
          type="text" 
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Buscar por nome ou apelido..." 
          className="flex-1 bg-dark-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-neon-cyan"
        />
      </div>

      <div className="space-y-2 pb-20">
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
                onDelete={handleDeletePlayer} 
                canEdit={canEdit}
              />
          ))
        )}
      </div>

      <PlayerModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSave={handleSavePlayer} 
        playerToEdit={playerToEdit} 
      />
    </div>
  );
};

export default Players;
