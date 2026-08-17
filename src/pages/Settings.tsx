import React, { useState } from 'react';
import { useAppContext } from '../store/AppContext';

const Settings: React.FC = () => {
  const { state, updateState } = useAppContext();

  const [customTeamNames, setCustomTeamNames] = useState(state.customTeamNames);
  const [defaultMensalistaVal, setDefaultMensalistaVal] = useState(state.defaultMensalistaVal || 60);
  const [defaultDiaristaVal, setDefaultDiaristaVal] = useState(state.defaultDiaristaVal || 20);

  const handleSave = () => {
    updateState({
      customTeamNames,
      defaultMensalistaVal,
      defaultDiaristaVal
    });
    alert('⚙️ Configurações salvas com sucesso!');
  };

  const handleTeamNameChange = (index: number, val: string) => {
    const newNames = [...customTeamNames];
    newNames[index] = val;
    setCustomTeamNames(newNames);
  };

  return (
    <div className="space-y-5 pb-20">
      <h1 className="text-xl font-black text-white uppercase tracking-wider">Configurações do Sistema</h1>
      
      <div className="neon-card p-4 rounded-2xl space-y-4 max-w-xl text-xs border border-white/10">
        <div className="space-y-3 border-b border-white/10 pb-4">
          <h3 className="font-bold text-white uppercase text-xs flex items-center gap-2">
            <i className="fa-solid fa-shield-halved text-neon-cyan"></i> Nomes Customizados dos Times
          </h3>
          <div className="grid grid-cols-2 gap-3">
            {[0, 1, 2, 3].map(i => (
              <div key={i}>
                <label className="text-[10px] text-slate-400 font-bold uppercase ml-1">Time {i + 1}</label>
                <input 
                  type="text" 
                  value={customTeamNames[i] || ''} 
                  onChange={(e) => handleTeamNameChange(i, e.target.value)}
                  className="w-full bg-dark-950 border border-white/10 p-2 rounded-xl text-white focus:outline-none focus:border-neon-cyan mt-1" 
                />
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-3 border-b border-white/10 pb-4">
          <h3 className="font-bold text-white uppercase text-xs">Valores Padrão</h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] text-slate-400 font-bold uppercase ml-1">Mensalidade (R$)</label>
              <input 
                type="number" 
                value={defaultMensalistaVal} 
                onChange={(e) => setDefaultMensalistaVal(parseFloat(e.target.value) || 0)}
                className="w-full bg-dark-950 border border-white/10 p-2 rounded-xl text-white font-bold focus:outline-none focus:border-neon-cyan mt-1" 
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-400 font-bold uppercase ml-1">Diária (R$)</label>
              <input 
                type="number" 
                value={defaultDiaristaVal} 
                onChange={(e) => setDefaultDiaristaVal(parseFloat(e.target.value) || 0)}
                className="w-full bg-dark-950 border border-white/10 p-2 rounded-xl text-white font-bold focus:outline-none focus:border-neon-cyan mt-1" 
              />
            </div>
          </div>
        </div>

        <button 
          onClick={handleSave} 
          className="w-full bg-dark-800 text-neon-green font-black py-3 rounded-xl text-xs uppercase tracking-wider neon-btn-green cursor-pointer transition"
        >
          <i className="fa-solid fa-floppy-disk mr-2"></i> SALVAR CONFIGURAÇÕES
        </button>
      </div>
    </div>
  );
};

export default Settings;
