import React, { useState, useEffect } from 'react';
import type { Player, PlayerCategory, PlayerPosition } from '../../types';
import clsx from 'clsx';

interface PlayerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (player: Partial<Player>) => void;
  playerToEdit: Player | null;
}

export const capitalizeName = (str: string) => {
  if (!str) return '';
  return str.toLowerCase().split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
};

const PlayerModal: React.FC<PlayerModalProps> = ({ isOpen, onClose, onSave, playerToEdit }) => {
  const [name, setName] = useState('');
  const [nickname, setNickname] = useState('');
  const [position, setPosition] = useState<PlayerPosition>('atacante');
  const [category, setCategory] = useState<PlayerCategory>('mensalista');
  const [value, setValue] = useState('');
  const [photo, setPhoto] = useState('');

  useEffect(() => {
    if (playerToEdit) {
      setName(playerToEdit.name);
      setNickname(playerToEdit.nickname || '');
      setPosition((playerToEdit.position as PlayerPosition) || 'atacante');
      setCategory((playerToEdit.category as PlayerCategory) || 'mensalista');
      setValue(playerToEdit.daily_value ? playerToEdit.daily_value.toString() : '0');
      setPhoto(playerToEdit.photo_url || '');
    } else {
      setName('');
      setNickname('');
      setPosition('atacante');
      setCategory('mensalista');
      setValue('0'); // Default mensalista
      setPhoto('');
    }
  }, [playerToEdit, isOpen]);

  const handleCategoryChange = (cat: PlayerCategory) => {
    setCategory(cat);
    if (cat === 'mensalista') {
      setValue('0');
    } else if (!playerToEdit && cat === 'diarista') {
      setValue('20');
    }
  };

  const handleSave = () => {
    if (!name || !nickname || !value) {
      alert("Preencha todos os campos obrigatórios.");
      return;
    }
    
    onSave({
      id: playerToEdit?.id,
      name: capitalizeName(name),
      nickname: nickname ? capitalizeName(nickname) : null,
      position,
      category,
      daily_value: category === 'mensalista' ? 0 : (parseFloat(value) || 0),
      photo_url: photo.trim() || null,
    } as Partial<Player>);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
      <div className="bg-dark-900 border border-white/10 w-full max-w-md rounded-3xl shadow-2xl flex flex-col max-h-[90vh]">
        <div className="p-4 border-b border-white/10 flex justify-between items-center bg-dark-950 rounded-t-3xl">
          <h3 className="font-black text-white uppercase tracking-wider">
            {playerToEdit ? 'Editar Atleta' : 'Novo Atleta'}
          </h3>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-dark-800 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer">
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto custom-scrollbar flex-1">
          {/* CATEGORY TOGGLE */}
          <div className="flex bg-dark-800 rounded-xl p-1 relative border border-white/5">
            <button 
              onClick={() => handleCategoryChange('mensalista')} 
              className={clsx(
                "flex-1 py-2 text-xs font-black uppercase rounded-lg transition-all z-10 cursor-pointer",
                category === 'mensalista' ? "text-slate-950 bg-neon-green shadow-[0_0_10px_rgba(0,255,136,0.3)]" : "text-slate-400 hover:text-slate-200"
              )}
            >
              Mensalista
            </button>
            <button 
              onClick={() => handleCategoryChange('diarista')} 
              className={clsx(
                "flex-1 py-2 text-xs font-black uppercase rounded-lg transition-all z-10 cursor-pointer",
                category === 'diarista' ? "text-slate-950 bg-neon-orange shadow-[0_0_10px_rgba(255,153,0,0.3)]" : "text-slate-400 hover:text-slate-200"
              )}
            >
              Diarista
            </button>
          </div>

          <div>
            <label className="text-[10px] text-slate-400 uppercase font-bold ml-1">Nome Completo</label>
            <input 
              type="text" 
              value={name} 
              onChange={e => setName(e.target.value)} 
              placeholder="Ex: João Silva" 
              className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-neon-cyan mt-1"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] text-slate-400 uppercase font-bold ml-1">Apelido (Camisa)</label>
              <input 
                type="text" 
                value={nickname} 
                onChange={e => setNickname(e.target.value)} 
                placeholder="Ex: Joãozinho" 
                className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-neon-cyan mt-1"
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-400 uppercase font-bold ml-1">Posição</label>
              <select 
                value={position} 
                onChange={e => setPosition(e.target.value as PlayerPosition)} 
                className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-neon-cyan mt-1 appearance-none"
              >
                <option value="goleiro">Goleiro</option>
                <option value="zagueiro">Zagueiro</option>
                <option value="lateral">Lateral</option>
                <option value="volante">Volante</option>
                <option value="meia">Meia</option>
                <option value="atacante">Atacante</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-[10px] text-slate-400 uppercase font-bold ml-1">
              Valor da Diária (R$) {category === 'mensalista' && '- Mensalistas não pagam diária'}
            </label>
            <input 
              type="number" 
              value={value} 
              onChange={e => setValue(e.target.value)} 
              placeholder="0.00" 
              disabled={category === 'mensalista'}
              className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-neon-cyan mt-1 disabled:opacity-50"
            />
          </div>

          <div>
            <label className="text-[10px] text-slate-400 uppercase font-bold ml-1">URL da Foto (Opcional)</label>
            <input 
              type="text" 
              value={photo} 
              onChange={e => setPhoto(e.target.value)} 
              placeholder="https://..." 
              className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-neon-cyan mt-1"
            />
          </div>
        </div>

        <div className="p-4 border-t border-white/10 bg-dark-950 rounded-b-3xl flex gap-3">
          <button onClick={onClose} className="flex-1 py-3 rounded-xl font-bold text-xs uppercase bg-dark-800 text-slate-300 hover:bg-dark-700 transition cursor-pointer">
            Cancelar
          </button>
          <button onClick={handleSave} className="flex-1 py-3 rounded-xl font-black text-xs uppercase text-slate-950 bg-neon-cyan neon-btn-cyan transition cursor-pointer">
            Salvar Atleta
          </button>
        </div>
      </div>
    </div>
  );
};

export default PlayerModal;
