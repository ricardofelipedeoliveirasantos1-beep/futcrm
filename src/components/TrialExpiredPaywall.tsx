import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, CheckCircle2, Copy, Crown, MessageCircle, RefreshCw } from 'lucide-react';
import { useAuth } from '../store/AuthContext';
import {
  DEFAULT_SAAS_CONFIG,
  PIX_KEY_TYPE_LABELS,
  formatBRL,
  normalizeWhatsAppNumber,
  saasConfigService,
  type SaasConfig,
} from '../services/saasConfigService';

export const SUPER_ADMIN_EMAIL = 'ricardofelipedeoliveirasantos1@gmail.com';
export const PIX_KEY = DEFAULT_SAAS_CONFIG.chave_pix;
export const MONTHLY_PRICE = formatBRL(DEFAULT_SAAS_CONFIG.valor_mensal);
export const WHATSAPP_NUMBER = DEFAULT_SAAS_CONFIG.whatsapp_suporte;

interface TrialExpiredPaywallProps {
  organizationName?: string;
  organizationId?: string;
  isBlocked?: boolean;
  verifying?: boolean;
  onVerify: () => void;
}

const BENEFITS = [
  'Jogadores e partidas ilimitadas',
  'Sorteio inteligente por potes',
  'Caixa completo, mensalistas e diaristas',
  'Rankings, artilharia e estatísticas',
];

const TrialExpiredPaywall: React.FC<TrialExpiredPaywallProps> = ({
  organizationName,
  isBlocked = false,
  verifying = false,
  onVerify,
}) => {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const [config, setConfig] = useState<SaasConfig>(DEFAULT_SAAS_CONFIG);
  const [copied, setCopied] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    let mounted = true;
    saasConfigService.getConfig().then((cfg) => {
      if (mounted) setConfig(cfg);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2500);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const fallbackCopy = () => {
    const field = document.createElement('textarea');
    field.value = config.chave_pix;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.opacity = '0';
    document.body.appendChild(field);
    field.select();
    document.execCommand('copy');
    document.body.removeChild(field);
  };

  const handleCopy = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(config.chave_pix);
      } else {
        fallbackCopy();
      }
      setCopied(true);
    } catch {
      fallbackCopy();
      setCopied(true);
    }
  };

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOut();
      navigate('/login', { replace: true });
    } finally {
      setSigningOut(false);
    }
  };

  const rachaLabel = organizationName || 'Meu Racha';
  const whatsappMessage = `Olá! Fiz o PIX para ativar o Plano Pro do racha ${rachaLabel}. Segue o comprovante:`;
  const normalizedWhatsapp = normalizeWhatsAppNumber(config.whatsapp_suporte);
  const whatsappUrl = normalizedWhatsapp
    ? `https://wa.me/${normalizedWhatsapp}?text=${encodeURIComponent(whatsappMessage)}`
    : `https://wa.me/?text=${encodeURIComponent(whatsappMessage)}`;

  return (
    <div className="min-h-dvh w-full bg-[#030508] text-white flex flex-col justify-center items-center px-4 py-5 relative overflow-x-hidden font-sans">
      <div className="pointer-events-none absolute top-1/4 left-1/2 -translate-x-1/2 w-[360px] h-[360px] bg-[#FFB800]/10 rounded-full blur-[130px]" />
      <div className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 w-[320px] h-[260px] bg-[#00F57A]/8 rounded-full blur-[120px]" />

      <div className="w-full max-w-md relative z-10 flex flex-col items-center gap-3.5">
        {/* Topo: Coroa Dourada + Título */}
        <div className="text-center flex flex-col items-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#FFB800]/40 bg-[#FFB800]/10 text-[#FFB800] shadow-[0_0_24px_rgba(255,184,0,0.18)]">
            <Crown className="h-7 w-7" strokeWidth={2.2} />
          </div>

          <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-white leading-tight">
            {isBlocked ? 'ACESSO SUSPENSO' : `SEU TESTE DE ${config.dias_trial} DIAS EXPIROU`}
          </h1>

          {organizationName && (
            <p className="mt-1 text-xs font-bold text-[#FFB800]">{organizationName}</p>
          )}
          <p className="mt-1 text-xs text-slate-400 leading-snug max-w-xs">
            Seus dados continuam 100% salvos. Faça o PIX e envie o comprovante para liberar seu acesso.
          </p>
        </div>

        {/* Resumo do Plano Premium */}
        <div className="w-full rounded-2xl border border-[#FFB800]/35 bg-gradient-to-b from-[#111522] to-[#070A10] p-4 shadow-[0_0_20px_rgba(255,184,0,0.08)]">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/[0.07]">
            <div className="flex items-center gap-2">
              <Crown className="w-4 h-4 text-[#FFB800]" />
              <span className="text-xs font-black uppercase tracking-wider text-[#FFB800]">
                Plano Premium
              </span>
            </div>
            <div className="text-right">
              <span className="text-xl font-black text-white leading-none">
                {formatBRL(config.valor_mensal)}
              </span>
              <span className="text-[10px] text-slate-400 ml-0.5">/mês</span>
            </div>
          </div>

          <ul className="mt-2.5 space-y-1.5 text-xs text-slate-200">
            {BENEFITS.map((item) => (
              <li key={item} className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#00F57A] shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Card Pagamento via PIX */}
        <div className="w-full rounded-2xl border border-white/10 bg-[#0B0F17]/95 p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-300">
              Pagamento via PIX
            </span>
            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-slate-400">
              {PIX_KEY_TYPE_LABELS[config.tipo_chave_pix] || 'Chave PIX'}
            </span>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#05080E] px-3.5 py-2.5 text-xs sm:text-sm font-mono text-white break-all select-all">
            {config.chave_pix}
          </div>

          {config.nome_recebedor && (
            <p className="text-[11px] text-slate-400">
              Titular / Recebedor:{' '}
              <strong className="text-slate-200 font-semibold">{config.nome_recebedor}</strong>
            </p>
          )}

          <button
            type="button"
            onClick={handleCopy}
            className="w-full h-11 rounded-xl bg-[#00F57A]/15 border border-[#00F57A]/50 text-[#00F57A] hover:bg-[#00F57A]/25 font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Copiado!' : 'COPIAR CHAVE PIX'}</span>
          </button>
        </div>

        {/* Botão Principal WhatsApp */}
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full h-12 rounded-xl bg-[#00F57A] text-black font-black text-xs sm:text-sm uppercase tracking-wide flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(0,245,122,0.3)] hover:brightness-110 active:scale-[0.98] transition"
        >
          <MessageCircle className="w-4 h-4 shrink-0" strokeWidth={2.5} />
          <span>ENVIAR COMPROVANTE NO WHATSAPP</span>
        </a>

        {/* Botão de Verificação + Sair da Conta */}
        <div className="w-full flex flex-col items-center gap-2 pt-1">
          <button
            type="button"
            onClick={onVerify}
            disabled={verifying}
            className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-cyan-300 hover:text-cyan-200 transition disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${verifying ? 'animate-spin' : ''}`} />
            <span>{verifying ? 'Verificando liberação...' : 'Já fiz o PIX — Verificar liberação'}</span>
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white py-1.5 px-3 rounded-lg hover:bg-white/5 transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{signingOut ? 'Saindo...' : 'Sair da conta'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default TrialExpiredPaywall;
