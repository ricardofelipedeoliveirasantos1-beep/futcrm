import React, { useState, useEffect, useRef } from 'react';
import type { Player, PlayerCategory, PlayerPosition } from '../../types';
import clsx from 'clsx';
import { POSITION_COLORS } from '../../utils/positionColors';

interface PlayerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (player: Partial<Player>, photoFile: File | null) => void;
  onDelete?: (id: string) => void;
  playerToEdit: Player | null;
  isSaving: boolean;
}

export const capitalizeName = (str: string) => {
  if (!str) return '';
  return str.toLowerCase().split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
};

const PlayerModal: React.FC<PlayerModalProps> = ({ isOpen, onClose, onSave, onDelete, playerToEdit, isSaving }) => {
  const [name, setName] = useState('');
  const [position, setPosition] = useState<PlayerPosition>('goleiro');
  const [isPositionOpen, setIsPositionOpen] = useState(false);
  const [category, setCategory] = useState<PlayerCategory>('mensalista');
  const [value, setValue] = useState('50');
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (playerToEdit) {
      setName(playerToEdit.name);
      setPosition((playerToEdit.position as PlayerPosition) || 'goleiro');
      setCategory((playerToEdit.category as PlayerCategory) || 'mensalista');
      setPhotoUrl(playerToEdit.photo_url || '');
      setValue(playerToEdit.daily_value ? playerToEdit.daily_value.toString().replace('.', ',') : '');
    } else {
      setName('');
      setPosition('goleiro');
      setCategory('mensalista');
      setPhotoUrl('');
      setValue('50');
    }
    setPhotoFile(null);
    setPreviewUrl(null);
    setIsPositionOpen(false);
  }, [playerToEdit, isOpen]);

  // Clean up preview URL memory leak
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleCategoryChange = (cat: PlayerCategory) => {
    setCategory(cat);
    if (!playerToEdit) {
      if (cat === 'mensalista') {
        setValue('50');
      } else {
        setValue('');
      }
    }
  };

  const handleValueChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = e.target.value.replace(/[^0-9,]/g, '');
    const parts = val.split(',');
    if (parts.length > 2) {
      val = parts[0] + ',' + parts.slice(1).join('');
    }
    setValue(val);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate size (3MB)
    const MAX_SIZE = 3 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      alert('A foto deve ter no máximo 3 MB.');
      e.target.value = ''; // clear
      return;
    }

    setPhotoFile(file);
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
  };

  const handleSave = () => {
    if (!name) {
      alert("Preencha todos os campos obrigatórios.");
      return;
    }
    
    const parsedValue = parseFloat(value.replace(',', '.')) || 0;

    onSave({
      id: playerToEdit?.id,
      name: capitalizeName(name),
      nickname: null, // Always null as requested
      position,
      category,
      daily_value: parsedValue,
      photo_url: photoUrl, // Passa a URL atual (se existir) para não perder
    } as Partial<Player>, photoFile);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
      <div className="bg-dark-900 border border-white/10 w-full max-w-md rounded-3xl shadow-2xl flex flex-col max-h-[90vh]">
        <div className="p-4 border-b border-white/10 flex justify-between items-center bg-dark-950 rounded-t-3xl">
          <h3 className="font-black text-white uppercase tracking-wider">
            {playerToEdit ? 'Editar Atleta' : 'Novo Atleta'}
          </h3>
          <button type="button" onClick={onClose} className="w-8 h-8 rounded-full bg-dark-800 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer">
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>

        <div className="p-5 space-y-5 overflow-y-auto custom-scrollbar flex-1">
          
          {/* FOTO CIRCULAR */}
          <div className="flex flex-col items-center gap-3">
            <div className="w-24 h-24 rounded-full border-2 border-white/10 bg-dark-800 overflow-hidden flex items-center justify-center shadow-lg relative">
              {(previewUrl || photoUrl) ? (
                <img 
                  src={previewUrl || photoUrl} 
                  alt="Avatar do jogador" 
                  className="w-full h-full object-cover"
                />
              ) : (
                <i className="fa-solid fa-user text-3xl text-slate-500"></i>
              )}
            </div>

            <div className="flex gap-2">
              <button type="button" onClick={() => cameraInputRef.current?.click()} className="bg-dark-800 hover:bg-dark-700 border border-white/10 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-2 cursor-pointer">
                <i className="fa-solid fa-camera"></i>
                Câmera
              </button>
              <button type="button" onClick={() => fileInputRef.current?.click()} className="bg-dark-800 hover:bg-dark-700 border border-white/10 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-2 cursor-pointer">
                <i className="fa-solid fa-image"></i>
                Galeria
              </button>

              <input 
                type="file" 
                accept="image/png, image/jpeg, image/webp" 
                capture="environment" 
                ref={cameraInputRef} 
                className="hidden" 
                onChange={handleFileChange} 
              />
              <input 
                type="file" 
                accept="image/png, image/jpeg, image/webp" 
                ref={fileInputRef} 
                className="hidden" 
                onChange={handleFileChange} 
              />
            </div>
          </div>

          {/* CATEGORIA (MENSALISTA/DIARISTA) */}
          <div className="flex bg-dark-800 rounded-xl p-1 relative border border-white/5">
            <button 
              type="button"
              onClick={() => handleCategoryChange('mensalista')} 
              className={clsx(
                "flex-1 py-2 text-xs font-black uppercase rounded-lg transition-all z-10 cursor-pointer",
                category === 'mensalista' ? "text-slate-950 bg-neon-green shadow-[0_0_10px_rgba(0,255,136,0.3)]" : "text-slate-400 hover:text-slate-200"
              )}
            >
              Mensalista
            </button>
            <button 
              type="button"
              onClick={() => handleCategoryChange('diarista')} 
              className={clsx(
                "flex-1 py-2 text-xs font-black uppercase rounded-lg transition-all z-10 cursor-pointer",
                category === 'diarista' ? "text-slate-950 bg-neon-orange shadow-[0_0_10px_rgba(255,153,0,0.3)]" : "text-slate-400 hover:text-slate-200"
              )}
            >
              Diarista
            </button>
          </div>

          {/* NOME COMPLETO */}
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

          {/* POSIÇÃO & VALOR */}
          <div className="grid grid-cols-2 gap-3">
            <div className="relative">
              <label className="text-[10px] text-slate-400 uppercase font-bold ml-1">Posição</label>
              <button 
                type="button"
                onClick={() => setIsPositionOpen(true)}
                className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-neon-cyan mt-1 flex justify-between items-center h-[42px]"
              >
                <span className={clsx("capitalize font-bold", POSITION_COLORS[position]?.text || "text-white")} translate="no">{position}</span>
                <i className={clsx("fa-solid text-slate-400 transition-transform text-xs", isPositionOpen ? "fa-chevron-up" : "fa-chevron-down")}></i>
              </button>

              {/* CARD DE SELEÇÃO DE POSIÇÃO (POPOVER) */}
              {isPositionOpen && (
                <>
                  {/* Backdrop invisível para fechar ao clicar fora */}
                  <div className="fixed inset-0 z-[190]" onClick={() => setIsPositionOpen(false)} />
                  
                  {/* Card flutuante (Abre para CIMA, alinhado à esquerda para não cortar) */}
                  <div className="absolute left-0 bottom-[100%] mb-2 w-[260px] bg-dark-900 border border-white/10 rounded-2xl shadow-2xl z-[200] p-3 grid grid-cols-2 gap-2 animate-in fade-in zoom-in-95 duration-100">
                    {['goleiro', 'zagueiro', 'lateral', 'volante', 'meia', 'ala', 'atacante'].map((pos) => (
                      <button
                        key={pos}
                        type="button"
                        onClick={() => {
                          setPosition(pos as PlayerPosition);
                          setIsPositionOpen(false);
                        }}
                        className={clsx(
                          "py-2.5 px-2 text-xs font-bold rounded-xl border transition-all cursor-pointer capitalize text-center flex items-center justify-center",
                          POSITION_COLORS[pos]?.text || "text-slate-300",
                          position === pos 
                            ? POSITION_COLORS[pos]?.selected 
                            : "bg-dark-950 border-white/5 hover:bg-white/5 hover:border-white/20"
                        )}
                      >
                        <span translate="no">{pos}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div>
              <label className="text-[10px] text-slate-400 uppercase font-bold ml-1">Valor</label>
              <div className="relative mt-1">
                <span className={clsx(
                  "absolute left-3 top-1/2 -translate-y-1/2 font-bold text-sm",
                  category === 'mensalista' ? "text-neon-green" : "text-slate-400"
                )}>
                  R$
                </span>
                <input 
                  type="text" 
                  value={value} 
                  onChange={handleValueChange} 
                  placeholder="0,00" 
                  className={clsx(
                    "w-full border rounded-xl pl-9 pr-3 py-2.5 text-sm font-bold focus:outline-none focus:border-neon-cyan h-[42px] transition-colors bg-dark-950",
                    category === 'mensalista' 
                      ? "border-neon-green/30 text-neon-green" 
                      : "border-white/10 text-slate-200"
                  )}
                />
              </div>
            </div>
          </div>
        </div>

        {/* RODAPÉ / AÇÕES */}
        <div className="p-4 border-t border-white/10 bg-dark-950 rounded-b-3xl flex flex-wrap gap-3">
          <button type="button" onClick={onClose} disabled={isSaving} className="flex-1 py-3 rounded-xl font-bold text-xs uppercase bg-dark-800 text-slate-300 hover:bg-dark-700 transition cursor-pointer disabled:opacity-50 min-w-[100px]">
            Cancelar
          </button>
          
          {playerToEdit && onDelete && (
            <button 
              type="button" 
              onClick={() => {
                onDelete(playerToEdit.id);
                onClose();
              }} 
              disabled={isSaving} 
              className="flex-1 py-3 rounded-xl font-bold text-xs uppercase bg-red-500/10 text-red-500 border border-red-500/30 hover:bg-red-500/20 transition cursor-pointer disabled:opacity-50 min-w-[100px]"
            >
              Excluir
            </button>
          )}

          <button type="button" onClick={handleSave} disabled={isSaving} className="flex-1 py-3 rounded-xl font-black text-xs uppercase text-slate-950 bg-neon-cyan neon-btn-cyan transition cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50 min-w-[120px]">
            {isSaving ? (
              <>
                <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin"></div>
                Salvando...
              </>
            ) : (
              'Salvar Atleta'
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default PlayerModal;
