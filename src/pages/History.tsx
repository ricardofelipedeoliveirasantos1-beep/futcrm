import React from 'react';
import { useAppContext } from '../store/AppContext';

const History: React.FC = () => {
  const { state } = useAppContext();

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-black text-white uppercase tracking-wider">Histórico de Partidas Finalizadas</h1>
      
      <div className="space-y-3 pb-20">
        {!state.history || state.history.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-6">Nenhuma partida no histórico.</p>
        ) : (
          state.history.map((m) => (
            <div key={m.id} className="neon-card p-4 rounded-2xl space-y-2 border border-white/10">
              <div className="flex justify-between items-center">
                <span className="font-bold text-xs text-white uppercase">Partida {m.format}</span>
                <span className="text-[10px] text-neon-cyan font-mono">{new Date(m.date).toLocaleDateString('pt-BR')}</span>
              </div>
              <p className="text-[10px] text-slate-400">
                Times: {m.teams ? m.teams.map(t => t.name).join(', ') : ''}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default History;
