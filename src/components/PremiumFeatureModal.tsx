import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Crown, X } from 'lucide-react';

interface PremiumFeatureModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const PremiumFeatureModal: React.FC<PremiumFeatureModalProps> = ({ isOpen, onClose }) => {
  const navigate = useNavigate();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="bg-dark-900 border border-slate-800 rounded-3xl w-full max-w-sm relative z-10 overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-200">
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-neon-orange via-yellow-500 to-neon-orange" />
        
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full bg-slate-800/50 text-slate-400 hover:text-white hover:bg-slate-700 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="p-6 text-center mt-2">
          <div className="w-16 h-16 bg-gradient-to-br from-orange-500/20 to-yellow-500/20 rounded-full flex items-center justify-center mx-auto mb-4 border border-orange-500/20 shadow-[0_0_20px_rgba(255,165,0,0.15)]">
            <Crown className="w-8 h-8 text-neon-orange" />
          </div>

          <h3 className="text-xl font-black text-white uppercase tracking-tight mb-2">
            Recurso Premium
          </h3>
          
          <p className="text-sm text-slate-400 mb-6 leading-relaxed">
            Este recurso está disponível no <strong className="text-neon-orange">Plano Premium</strong>.
            Tenha acesso a rankings completos, financeiro, relatórios, comunicação com os integrantes e outros recursos avançados.
          </p>

          <div className="flex flex-col gap-3">
            <button
              onClick={() => {
                onClose();
                navigate('/landing', { state: { showPlans: true, highlightPlan: 'premium' } });
              }}
              className="w-full bg-gradient-to-r from-neon-orange to-orange-500 hover:from-orange-500 hover:to-orange-600 text-dark-950 font-black uppercase tracking-wider py-3.5 rounded-xl transition-all shadow-[0_0_15px_rgba(255,165,0,0.3)] hover:shadow-[0_0_25px_rgba(255,165,0,0.5)] transform hover:scale-[1.02]"
            >
              Conhecer Premium
            </button>
            <button
              onClick={onClose}
              className="w-full bg-transparent border border-slate-700 hover:bg-slate-800 text-slate-300 font-bold uppercase tracking-wider py-3.5 rounded-xl transition-colors"
            >
              Agora não
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PremiumFeatureModal;
