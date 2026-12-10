import { Crown, Star, AlertOctagon, AlertTriangle, Info } from 'lucide-react'

export type BadgeVariant = 'premium' | 'basic' | 'active' | 'trial' | 'past_due' | 'canceled' | 'expired' | 'suspended' | 'paid' | 'pending' | 'failed' | 'refunded' | 'info' | 'ticket_open' | 'ticket_in_progress' | 'ticket_waiting' | 'ticket_resolved' | 'ticket_closed' | 'priority_normal' | 'priority_important' | 'priority_urgent' | 'alert_high' | 'alert_medium' | 'alert_low'

interface AdminBadgeProps {
  variant: BadgeVariant
  label?: string
  className?: string
}

const variantStyles: Record<BadgeVariant, { bg: string; text: string; border: string; shadow?: string; icon?: React.ReactNode; defaultLabel: string }> = {
  premium: {
    bg: 'bg-yellow-500/10',
    text: 'text-yellow-400',
    border: 'border-yellow-500/40',
    shadow: 'shadow-[0_0_8px_rgba(234,179,8,0.15)]',
    icon: <Crown className="w-3.5 h-3.5 text-yellow-400 shrink-0" />,
    defaultLabel: 'PREMIUM',
  },
  basic: {
    bg: 'bg-blue-500/10',
    text: 'text-blue-400',
    border: 'border-blue-500/35',
    shadow: 'shadow-[0_0_8px_rgba(59,130,246,0.12)]',
    icon: <Star className="w-3.5 h-3.5 text-blue-400 shrink-0" />,
    defaultLabel: 'PREMIUM',
  },
  active: {
    bg: 'bg-green-500/10',
    text: 'text-green-400',
    border: 'border-green-500/35',
    defaultLabel: 'Ativa',
  },
  trial: {
    bg: 'bg-yellow-500/10',
    text: 'text-yellow-400',
    border: 'border-yellow-500/35',
    defaultLabel: 'Em Teste',
  },
  past_due: {
    bg: 'bg-orange-500/10',
    text: 'text-orange-400',
    border: 'border-orange-500/35',
    defaultLabel: 'P. Atrasado',
  },
  canceled: {
    bg: 'bg-red-500/10',
    text: 'text-red-400',
    border: 'border-red-500/35',
    defaultLabel: 'Cancelada',
  },
  expired: {
    bg: 'bg-slate-500/10',
    text: 'text-slate-400',
    border: 'border-slate-500/30',
    defaultLabel: 'Expirada',
  },
  suspended: {
    bg: 'bg-orange-500/10',
    text: 'text-orange-400',
    border: 'border-orange-500/35',
    defaultLabel: 'Suspensa',
  },
  paid: {
    bg: 'bg-green-500/15',
    text: 'text-green-400',
    border: 'border-green-500/40',
    shadow: 'shadow-[0_0_8px_rgba(0,255,136,0.2)]',
    defaultLabel: 'Pago',
  },
  pending: {
    bg: 'bg-yellow-500/15',
    text: 'text-yellow-400',
    border: 'border-yellow-500/35',
    defaultLabel: 'Pendente',
  },
  failed: {
    bg: 'bg-red-500/15',
    text: 'text-red-400',
    border: 'border-red-500/35',
    defaultLabel: 'Recusado',
  },
  refunded: {
    bg: 'bg-purple-500/15',
    text: 'text-purple-400',
    border: 'border-purple-500/35',
    defaultLabel: 'Estornado',
  },
  // Support Tickets
  ticket_open: {
    bg: 'bg-red-500/10',
    text: 'text-red-400',
    border: 'border-red-500/30',
    defaultLabel: 'Aberto',
  },
  ticket_in_progress: {
    bg: 'bg-yellow-500/10',
    text: 'text-yellow-400',
    border: 'border-yellow-500/30',
    defaultLabel: 'Em Progresso',
  },
  ticket_waiting: {
    bg: 'bg-orange-500/10',
    text: 'text-orange-400',
    border: 'border-orange-500/30',
    defaultLabel: 'Aguardando',
  },
  ticket_resolved: {
    bg: 'bg-green-500/10',
    text: 'text-green-400',
    border: 'border-green-500/30',
    defaultLabel: 'Resolvido',
  },
  ticket_closed: {
    bg: 'bg-slate-500/10',
    text: 'text-slate-400',
    border: 'border-slate-500/30',
    defaultLabel: 'Fechado',
  },
  priority_normal: {
    bg: 'bg-slate-500/10',
    text: 'text-slate-400',
    border: 'border-slate-500/30',
    defaultLabel: 'Normal',
  },
  priority_important: {
    bg: 'bg-orange-500/10',
    text: 'text-orange-400',
    border: 'border-orange-500/30',
    defaultLabel: 'Importante',
  },
  priority_urgent: {
    bg: 'bg-red-500/10',
    text: 'text-red-400',
    border: 'border-red-500/30',
    defaultLabel: 'Urgente',
  },
  // Alerts
  alert_high: {
    bg: 'bg-red-500/10',
    text: 'text-red-400',
    border: 'border-red-500/30',
    icon: <AlertOctagon className="w-3.5 h-3.5 text-red-400 shrink-0" />,
    defaultLabel: 'Alto',
  },
  alert_medium: {
    bg: 'bg-orange-500/10',
    text: 'text-orange-400',
    border: 'border-orange-500/30',
    icon: <AlertTriangle className="w-3.5 h-3.5 text-orange-400 shrink-0" />,
    defaultLabel: 'Médio',
  },
  alert_low: {
    bg: 'bg-slate-500/10',
    text: 'text-slate-400',
    border: 'border-slate-500/30',
    icon: <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" />,
    defaultLabel: 'Baixo',
  },
  info: {
    bg: 'bg-slate-500/10',
    text: 'text-slate-400',
    border: 'border-slate-500/30',
    defaultLabel: '-',
  },
}

export default function AdminBadge({ variant, label, className = '' }: AdminBadgeProps) {
  const style = variantStyles[variant] || variantStyles.info
  const displayLabel = label || style.defaultLabel

  return (
    <span
      className={`inline-flex items-center justify-center gap-1 px-2 py-1 min-h-[24px] sm:min-h-[28px] rounded-md text-[9px] sm:text-[10px] font-bold uppercase tracking-wider whitespace-nowrap border w-fit max-w-full ${style.bg} ${style.text} ${style.border} ${style.shadow || ''} ${className}`}
    >
      {style.icon}
      <span>{displayLabel}</span>
    </span>
  )
}
