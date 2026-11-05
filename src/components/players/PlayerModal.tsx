import React, { useState, useEffect, useRef } from 'react';
import { useAppContext } from '../../store/AppContext';
import type { Player, PlayerCategory, PlayerPosition, MatchFormat } from '../../types';
import clsx from 'clsx';
import { POSITION_COLORS, getPositionLabel, getAvailablePositionsForFormat, isGoalkeeper } from '../../utils/positionColors';

export { getAvailablePositionsForFormat };

interface PlayerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (player: Partial<Player>, photoFile: File | null) => void;
  onDelete?: (id: string) => void;
  playerToEdit: Player | null;
  isSaving: boolean;
  saveError?: string | null;
  gameFormat?: MatchFormat;
}

export const capitalizeName = (str: string) => {
  if (!str) return '';
  return str
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .replace(/(?:^|[-'\s])\S/g, match => match.toUpperCase());
};

const PlayerModal: React.FC<PlayerModalProps> = ({ 
  isOpen, 
  onClose, 
  onSave, 
  onDelete, 
  playerToEdit, 
  isSaving, 
  saveError,
  gameFormat = 'Fut7'
}) => {
  const { state } = useAppContext();
  const defaultMensalistaVal = state?.defaultMensalistaVal || 50;
  const defaultDiaristaVal = state?.defaultDiaristaVal || 20;

  const availablePositions = getAvailablePositionsForFormat(gameFormat);
  const defaultPos = availablePositions[0]?.id || 'goleiro';

  const [name, setName] = useState('');
  const [position, setPosition] = useState<PlayerPosition>(defaultPos);
  const [isPositionOpen, setIsPositionOpen] = useState(false);
  const [category, setCategory] = useState<PlayerCategory>('mensalista');
  const [value, setValue] = useState(defaultMensalistaVal.toString());
  const [birthDate, setBirthDate] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (playerToEdit) {
      setName(playerToEdit.name);
      
      // Normalização suave para encaixar nas categorias oficiais da modalidade
      let rawPos = (playerToEdit.position || defaultPos).toLowerCase().trim();
      if (gameFormat === 'Fut5') {
        if (rawPos === 'fixo' || rawPos === 'zaga' || rawPos === 'zagueiro') rawPos = 'fixo (zaga)';
        else if (rawPos === 'lateral' || rawPos === 'volante' || rawPos === 'meia') rawPos = 'ala';
        else if (rawPos === 'atacante' || rawPos === 'pivô') rawPos = 'pivo';
      } else if (gameFormat === 'Fut7') {
        if (rawPos === 'lateral' || rawPos === 'fixo' || rawPos === 'fixo (zaga)' || rawPos === 'zaga') rawPos = 'zagueiro';
        else if (rawPos === 'volante' || rawPos === 'ala') rawPos = 'meia';
        else if (rawPos === 'pivo' || rawPos === 'pivô') rawPos = 'atacante';
      } else if (gameFormat === 'Fut11') {
        if (rawPos === 'ala') rawPos = 'meia';
        else if (rawPos === 'fixo' || rawPos === 'fixo (zaga)' || rawPos === 'zaga') rawPos = 'zagueiro';
        else if (rawPos === 'pivo' || rawPos === 'pivô') rawPos = 'atacante';
      }

      const rawCat = (playerToEdit.category || 'mensalista').toLowerCase().trim() as PlayerCategory;
      const isGk = isGoalkeeper(rawPos);
      const isMen = rawCat === 'mensalista';

      setPosition(rawPos as PlayerPosition);
      setCategory(isMen ? 'mensalista' : 'diarista');
      setPhotoUrl(playerToEdit.photo_url || '');
      
      const defaultVal = isMen ? defaultMensalistaVal : defaultDiaristaVal;
      const currentVal = isGk ? 0 : (playerToEdit.daily_value ? playerToEdit.daily_value : defaultVal);
      setValue(currentVal.toString().replace('.', ','));
      setBirthDate(playerToEdit.birth_date || '');
    } else {
      const isGkDefault = isGoalkeeper(defaultPos);
      setName('');
      setPosition(defaultPos as PlayerPosition);
      setCategory('mensalista');
      setPhotoUrl('');
      setValue(isGkDefault ? '0' : defaultMensalistaVal.toString());
      setBirthDate('');
    }
    setPhotoFile(null);
    setPreviewUrl(null);
    setIsPositionOpen(false);
  }, [playerToEdit, isOpen, gameFormat, defaultPos, defaultMensalistaVal, defaultDiaristaVal]);

  // Clean up preview URL memory leak
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleSelectPosition = (newPos: PlayerPosition) => {
    const wasGk = isGoalkeeper(position);
    const willBeGk = isGoalkeeper(newPos);
    
    setPosition(newPos);
    setIsPositionOpen(false);

    if (wasGk && !willBeGk) {
      // Reintegrar ao controle financeiro correspondente e aplicar valor padrão
      const standardVal = category === 'mensalista' ? defaultMensalistaVal : defaultDiaristaVal;
      setValue(standardVal.toString().replace('.', ','));
    } else if (!wasGk && willBeGk) {
      // Passa a ser isento
      setValue('0');
    }
  };

  const handleCategoryChange = (cat: PlayerCategory) => {
    setCategory(cat);
    if (!isGoalkeeper(position)) {
      if (cat === 'mensalista') {
        setValue(defaultMensalistaVal.toString());
      } else {
        setValue(defaultDiaristaVal.toString());
      }
    } else {
      setValue('0');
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
    const normalizedName = capitalizeName(name);
    
    if (!normalizedName) {
      alert("Informe o nome do jogador.");
      return;
    }
    
    const isGk = isGoalkeeper(position);
    const parsedValue = isGk ? 0 : (parseFloat(value.replace(',', '.')) || 0);

    onSave({
      id: playerToEdit?.id,
      name: normalizedName,
      nickname: null, // Always null as requested
      position,
      category,
      daily_value: parsedValue,
      photo_url: photoUrl, // Passa a URL atual (se existir) para não perder
      birth_date: birthDate || null,
    } as Partial<Player>, photoFile);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-3 backdrop-blur-sm">
      <div className="bg-dark-900 border border-white/10 w-full max-w-md rounded-2xl shadow-2xl flex flex-col max-h-[85dvh]">
        <div className="p-3 px-4 border-b border-white/10 flex justify-between items-center bg-dark-950 rounded-t-2xl">
          <div className="flex items-center gap-2">
            <h3 className="font-black text-white uppercase tracking-wider text-sm">
              {playerToEdit ? 'Editar Atleta' : 'Novo Atleta'}
            </h3>
            <span className="text-[10px] font-black px-2 py-0.5 rounded bg-neon-cyan/10 border border-neon-cyan/40 text-neon-cyan uppercase">
              {gameFormat.toUpperCase()}
            </span>
          </div>
          <button type="button" onClick={onClose} className="w-8 h-8 rounded-full bg-dark-800 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer">
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto custom-scrollbar flex-1">
          
          {/* FOTO CIRCULAR */}
          <div className="flex flex-col items-center gap-2">
            <div className="w-16 h-16 rounded-full border-2 border-white/10 bg-dark-800 overflow-hidden flex items-center justify-center shadow-lg relative">
              {(previewUrl || photoUrl) ? (
                <img 
                  src={previewUrl || photoUrl} 
                  alt="Avatar do jogador" 
                  className="w-full h-full object-cover"
                />
              ) : (
                <i className="fa-solid fa-user text-2xl text-slate-500"></i>
              )}
            </div>

            <div className="flex gap-2">
              <button type="button" onClick={() => cameraInputRef.current?.click()} className="bg-dark-800 hover:bg-dark-700 border border-white/10 text-white px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-2 cursor-pointer">
                <i className="fa-solid fa-camera"></i>
                Câmera
              </button>
              <button type="button" onClick={() => fileInputRef.current?.click()} className="bg-dark-800 hover:bg-dark-700 border border-white/10 text-white px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-2 cursor-pointer">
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
                category === 'diarista' ? "text-slate-950 bg-neon-red shadow-[0_0_10px_rgba(255,0,85,0.3)]" : "text-slate-400 hover:text-slate-200"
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
              placeholder="Ex: Gabriel Barbosa" 
              className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-neon-cyan mt-1"
            />
          </div>

          {/* DATA DE NASCIMENTO */}
          <div>
            <label className="text-[10px] text-slate-400 uppercase font-bold ml-1">Data de Nascimento (Opcional)</label>
            <input 
              type="date" 
              value={birthDate} 
              onChange={e => setBirthDate(e.target.value)} 
              className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-neon-cyan mt-1"
            />
          </div>

          {/* POSIÇÃO & VALOR */}
          <div className="grid grid-cols-2 gap-3">
            <div className="relative">
              <label className="text-[10px] text-slate-400 uppercase font-bold ml-1">Posição ({gameFormat})</label>
              <button 
                type="button"
                onClick={() => setIsPositionOpen(true)}
                className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-neon-cyan mt-1 flex justify-between items-center h-[38px]"
              >
                <span className={clsx("font-bold text-xs truncate", POSITION_COLORS[position]?.text || "text-white")} translate="no">
                  {getPositionLabel(position)}
                </span>
                <i className={clsx("fa-solid text-slate-400 transition-transform text-xs shrink-0 ml-1", isPositionOpen ? "fa-chevron-up" : "fa-chevron-down")}></i>
              </button>

              {/* CARD DE SELEÇÃO DE POSIÇÃO (POPOVER) */}
              {isPositionOpen && (
                <>
                  {/* Backdrop invisível para fechar ao clicar fora */}
                  <div className="fixed inset-0 z-[190]" onClick={() => setIsPositionOpen(false)} />
                  
                  {/* Card flutuante (Abre para CIMA) */}
                  <div className="absolute left-0 bottom-[100%] mb-2 w-[280px] bg-dark-900 border border-white/15 rounded-2xl shadow-2xl z-[200] p-3 grid grid-cols-2 gap-2 animate-in fade-in zoom-in-95 duration-100">
                    {availablePositions.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSelectPosition(opt.id as PlayerPosition)}
                        className={clsx(
                          "py-2.5 px-2 text-xs font-bold rounded-xl border transition-all cursor-pointer text-center flex items-center justify-center",
                          POSITION_COLORS[opt.id]?.text || "text-slate-300",
                          position === opt.id 
                            ? (POSITION_COLORS[opt.id]?.selected || "bg-white/10 border-white/40")
                            : "bg-dark-950 border-white/5 hover:bg-white/5 hover:border-white/20"
                        )}
                      >
                        <span translate="no">{opt.label}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div>
              <label className="text-[10px] text-slate-400 uppercase font-bold ml-1">
                {isGoalkeeper(position) ? 'Situação Financeira' : (category === 'mensalista' ? 'Mensalidade' : 'Diária')}
              </label>
              {isGoalkeeper(position) ? (
                <div className="mt-1 flex items-center justify-between px-3 border border-amber-400/40 bg-amber-400/10 rounded-xl h-[38px] animate-fadeIn">
                  <span className="text-amber-400 font-black text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <i className="fa-solid fa-shield-halved text-xs"></i> OFF / ISENTO
                  </span>
                  <span className="text-[10px] font-bold text-amber-300/90 bg-amber-400/20 px-2 py-0.5 rounded">
                    Goleiro
                  </span>
                </div>
              ) : (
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
                      "w-full border rounded-xl pl-9 pr-3 py-2 text-sm font-bold focus:outline-none focus:border-neon-cyan h-[38px] transition-colors bg-dark-950",
                      category === 'mensalista' 
                        ? "border-neon-green/30 text-neon-green" 
                        : "border-white/10 text-slate-200"
                    )}
                  />
                </div>
              )}
            </div>
          </div>

          {/* MENSAGEM DE ERRO (SE HOUVER) */}
          {saveError && (
            <div className="p-3 bg-red-500/10 border border-red-500/50 rounded-xl text-red-400 text-xs text-center font-bold">
              {saveError}
            </div>
          )}

          {/* BOTÕES DE AÇÃO */}
          <div className="pt-2 flex gap-2">
            {playerToEdit && onDelete && (
              <button 
                type="button" 
                onClick={() => onDelete(playerToEdit.id)} 
                className="bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/30 px-4 py-3 rounded-xl font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer"
              >
                <i className="fa-solid fa-trash"></i>
              </button>
            )}
            
            <button 
              type="button" 
              onClick={handleSave} 
              disabled={isSaving}
              className={clsx(
                "flex-1 bg-neon-cyan text-slate-950 font-black py-3 rounded-xl text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(0,255,255,0.4)]",
                isSaving ? "opacity-50 cursor-not-allowed" : "cursor-pointer hover:bg-neon-cyan/80 active:scale-95"
              )}
            >
              {isSaving ? (
                <>
                  <i className="fa-solid fa-circle-notch animate-spin"></i>
                  Salvando...
                </>
              ) : (
                <>
                  <i className="fa-solid fa-floppy-disk"></i>
                  Salvar Atleta
                </>
              )}
            </button>
          </div>

        </div>
      </div>
    </div>
  );
};

export default PlayerModal;
