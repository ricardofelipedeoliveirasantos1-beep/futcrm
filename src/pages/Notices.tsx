import React, { useState } from 'react';
import { useAppContext } from '../store/AppContext';
import type { AnnouncementType } from '../types';
import clsx from 'clsx';

const Notices: React.FC = () => {
  const { state, updateState } = useAppContext();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [type, setType] = useState<AnnouncementType>('NORMAL');

  const handleDelete = (id: string) => {
    if (confirm("Deseja realmente excluir este aviso?")) {
      updateState({
        announcements: state.announcements.filter(a => a.id !== id)
      });
    }
  };

  const handleSave = () => {
    if (!title || !content) {
      alert("Preencha título e conteúdo.");
      return;
    }

    const newAnnouncement = {
      id: 'ann_' + Date.now(),
      title,
      content,
      type
    };

    updateState({
      announcements: [newAnnouncement, ...state.announcements]
    });

    setIsModalOpen(false);
    setTitle('');
    setContent('');
    setType('NORMAL');
  };

  return (
    <div className="space-y-4 pb-20">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-xl font-black text-white uppercase tracking-wider">Mural de Avisos</h1>
          <p className="text-xs text-slate-400">Comunique sua equipe.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-dark-800 text-neon-cyan font-bold text-xs px-3 py-2 rounded-xl neon-btn-cyan cursor-pointer transition hover:bg-neon-cyan/20"
        >
          + Novo Aviso
        </button>
      </div>

      <div className="space-y-3.5 mt-4">
        {state.announcements.length === 0 ? (
          <p className="text-center text-slate-500 py-4 text-xs italic">Nenhum aviso no mural.</p>
        ) : (
          state.announcements.map(ann => {
            const isGrave = ann.type === 'GRAVE';
            const isImportante = ann.type === 'IMPORTANTE';
            
            return (
              <div key={ann.id} className={clsx(
                "p-4 rounded-2xl border relative overflow-hidden",
                isGrave ? "bg-red-500/5 border-red-500/30 animate-glow-grave" :
                isImportante ? "bg-orange-500/5 border-orange-500/30 animate-glow-importante" :
                "bg-dark-900 border-white/10 shadow-lg"
              )}>
                {isGrave && <div className="absolute top-0 right-0 w-2 h-full bg-neon-red"></div>}
                {isImportante && <div className="absolute top-0 right-0 w-2 h-full bg-neon-orange"></div>}

                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-3">
                    <div className={clsx(
                      "text-xl",
                      isGrave ? "text-neon-red" : isImportante ? "text-neon-orange" : "text-neon-cyan"
                    )}>
                      {isGrave ? <i className="fa-solid fa-triangle-exclamation"></i> :
                       isImportante ? <i className="fa-solid fa-circle-exclamation"></i> :
                       <i className="fa-solid fa-bell"></i>}
                    </div>
                    <div>
                      <h4 className={clsx(
                        "font-bold uppercase tracking-wide",
                        isGrave ? "text-red-400" : isImportante ? "text-orange-400" : "text-white"
                      )}>{ann.title}</h4>
                      <p className="text-slate-300 mt-1 text-sm">{ann.content}</p>
                    </div>
                  </div>
                  <button onClick={() => handleDelete(ann.id)} className="w-8 h-8 rounded-full bg-dark-800 border border-white/10 flex items-center justify-center text-slate-400 hover:text-neon-red hover:bg-neon-red/10 transition cursor-pointer">
                    <i className="fa-solid fa-trash text-xs"></i>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-dark-900 border border-white/10 w-full max-w-sm rounded-3xl shadow-2xl flex flex-col">
            <div className="p-4 border-b border-white/10 flex justify-between items-center bg-dark-950 rounded-t-3xl">
              <h3 className="font-black text-neon-cyan uppercase tracking-wider flex items-center gap-2">
                <i className="fa-solid fa-bullhorn"></i> Novo Aviso
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="w-8 h-8 rounded-full bg-dark-800 text-slate-400 hover:text-white flex items-center justify-center transition">
                <i className="fa-solid fa-xmark"></i>
              </button>
            </div>
            
            <div className="p-5 space-y-4">
              <div>
                <label className="text-[10px] text-slate-400 uppercase font-bold ml-1">Título</label>
                <input 
                  type="text" 
                  value={title} 
                  onChange={(e) => setTitle(e.target.value)} 
                  placeholder="Título..." 
                  className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-neon-cyan mt-1"
                />
              </div>

              <div>
                <label className="text-[10px] text-slate-400 uppercase font-bold ml-1">Tipo de Aviso</label>
                <select 
                  value={type} 
                  onChange={(e) => setType(e.target.value as AnnouncementType)} 
                  className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-neon-cyan mt-1 appearance-none"
                >
                  <option value="NORMAL">Informativo</option>
                  <option value="IMPORTANTE">Importante</option>
                  <option value="GRAVE">Urgente/Grave</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] text-slate-400 uppercase font-bold ml-1">Mensagem</label>
                <textarea 
                  value={content} 
                  onChange={(e) => setContent(e.target.value)} 
                  placeholder="Escreva seu aviso aqui..." 
                  rows={4}
                  className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-neon-cyan mt-1 resize-none"
                />
              </div>
            </div>

            <div className="p-4 border-t border-white/10 bg-dark-950 rounded-b-3xl flex gap-3">
              <button onClick={() => setIsModalOpen(false)} className="flex-1 py-3 rounded-xl font-bold text-xs uppercase bg-dark-800 text-slate-300 hover:bg-dark-700 transition">
                Cancelar
              </button>
              <button onClick={handleSave} className="flex-1 py-3 rounded-xl font-black text-xs uppercase text-slate-950 bg-neon-cyan shadow-[0_0_15px_rgba(0,240,255,0.4)] hover:bg-cyan-400 transition">
                Publicar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Notices;
