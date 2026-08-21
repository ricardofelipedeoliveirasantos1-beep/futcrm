import { useState } from 'react'
import {
  X,
  Crown,
  Users,
  CreditCard,
  Clock,
  BarChart3,
  TrendingUp,
  Building,
  AlertTriangle,
  CheckCircle,
  Ban,
} from 'lucide-react'
import type {
  OrganizationAdmin,
  OrgHistoryEvent,
  UserAdmin,
  TransactionAdmin,
} from '../../types/admin'

interface OrgDetailPanelProps {
  organization: OrganizationAdmin
  history: OrgHistoryEvent[]
  users: UserAdmin[]
  transactions: TransactionAdmin[]
  onClose: () => void
  formatDate: (date: string | null | undefined) => string
  formatCurrency: (amount: number) => string
  renderPlanBadge: (plan: string) => React.ReactElement
  renderStatusBadge: (status: string) => React.ReactElement
}

type Section = 'resumo' | 'usuarios' | 'assinatura' | 'pagamentos' | 'historico' | 'uso'

const HISTORY_DOT_COLORS: Record<string, string> = {
  org_created: 'bg-cyan-500',
  trial_started: 'bg-yellow-500',
  trial_extended: 'bg-yellow-500',
  plan_activated: 'bg-green-500',
  upgrade: 'bg-green-500',
  downgrade: 'bg-orange-500',
  payment_approved: 'bg-green-500',
  payment_pending: 'bg-yellow-500',
  payment_failed: 'bg-red-500',
  past_due: 'bg-orange-500',
  suspended: 'bg-red-500',
  reactivated: 'bg-green-500',
  canceled: 'bg-red-500',
  expired: 'bg-slate-500',
}

export default function OrgDetailPanel({
  organization: org,
  history,
  users,
  transactions,
  onClose,
  formatDate,
  formatCurrency,
  renderPlanBadge,
  renderStatusBadge,
}: OrgDetailPanelProps) {
  const [activeSection, setActiveSection] = useState<Section>('resumo')

  const sections: { key: Section; label: string; icon: React.ReactNode }[] = [
    { key: 'resumo', label: 'Resumo', icon: <Building className="w-4 h-4" /> },
    { key: 'usuarios', label: 'Usuários', icon: <Users className="w-4 h-4" /> },
    { key: 'assinatura', label: 'Assinatura', icon: <CreditCard className="w-4 h-4" /> },
    { key: 'pagamentos', label: 'Pagamentos', icon: <BarChart3 className="w-4 h-4" /> },
    { key: 'historico', label: 'Histórico', icon: <Clock className="w-4 h-4" /> },
    { key: 'uso', label: 'Uso do Sistema', icon: <TrendingUp className="w-4 h-4" /> },
  ]

  const orgUsers = users.filter(
    (u) => u.organizations.some(membership => membership.organization_id === org.organization_id)
  )

  const orgTransactions = transactions.filter(
    (t) => t.organization_id === org.organization_id
  )

  const sortedHistory = [...history].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  )

  const totalPayments = orgTransactions.reduce((sum, t) => {
    if (t.status === 'paid') {
      return sum + (t.amount || 0)
    }
    return sum
  }, 0)

  const orgMembersCount = orgUsers.length

  const renderField = (label: string, value: React.ReactNode) => (
    <div className="space-y-1">
      <p className="text-[11px] uppercase tracking-wider text-slate-500 font-medium">{label}</p>
      <div className="text-sm text-white">{value || <span className="text-slate-600">—</span>}</div>
    </div>
  )

  const renderResumo = () => (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-amber-300 break-words">{org.name}</h2>
        <p className="text-xs font-mono text-slate-500 mt-1">ID: {org.organization_id}</p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {renderField('Proprietário', org.owner_name || org.owner_email || '—')}
        {renderField('E-mail', org.owner_email || '—')}
      </div>

      <div className="grid grid-cols-2 gap-4">
        {renderField('Plano Atual', renderPlanBadge(org.plan_type || 'basico'))}
        {renderField('Status', renderStatusBadge(org.subscription_status || 'active'))}
      </div>

      <div className="grid grid-cols-2 gap-4">
        {renderField('Data de Cadastro', formatDate(org.created_at))}
        {renderField('Último Acesso', formatDate(org.last_activity))}
      </div>

      <div className="grid grid-cols-2 gap-4">
        {renderField('Início do Trial', formatDate(org.created_at))}
        {renderField('Fim do Trial', formatDate(org.trial_ends_at))}
      </div>

      <div className="grid grid-cols-2 gap-4">
        {renderField('Próxima Cobrança', formatDate(org.subscription_ends_at))}
        {renderField('Valor Mensal', org.plan_type === 'premium' ? formatCurrency(29.90) : formatCurrency(19.90))}
      </div>

      <div className="grid grid-cols-2 gap-4">
        {renderField('Membros', org.member_count ?? orgMembersCount)}
        {renderField('Jogadores', org.player_count ?? '—')}
      </div>

      <div className="grid grid-cols-2 gap-4">
        {renderField('Partidas Realizadas', org.match_count ?? '—')}
        {renderField('Assinatura Ativa', org.subscription_status === 'active' ? (
          <span className="flex items-center gap-1 text-green-400">
            <CheckCircle className="w-3.5 h-3.5" />
            Sim
          </span>
        ) : (
          <span className="text-slate-500">Não</span>
        ))}
      </div>
    </div>
  )

  const renderUsuarios = () => (
    <div className="space-y-3">
      {orgUsers.length === 0 ? (
        <p className="text-slate-500 text-sm text-center py-8">Nenhum usuário encontrado.</p>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-left">
                  <th className="pb-2 pr-4 text-[11px] uppercase tracking-wider text-slate-500 font-medium">Nome</th>
                  <th className="pb-2 pr-4 text-[11px] uppercase tracking-wider text-slate-500 font-medium">E-mail</th>
                  <th className="pb-2 pr-4 text-[11px] uppercase tracking-wider text-slate-500 font-medium">Papel</th>
                  <th className="pb-2 pr-4 text-[11px] uppercase tracking-wider text-slate-500 font-medium">Status</th>
                  <th className="pb-2 text-[11px] uppercase tracking-wider text-slate-500 font-medium">Data de Entrada</th>
                </tr>
              </thead>
              <tbody>
                {orgUsers.map((user) => {
                  const membership = user.organizations.find(m => m.organization_id === org.organization_id)
                  return (
                    <tr key={user.user_id} className="border-b border-slate-800/50 hover:bg-slate-900/50 transition-colors">
                      <td className="py-3 pr-4 text-white font-medium">{user.name || '—'}</td>
                      <td className="py-3 pr-4 text-slate-400">{user.email}</td>
                      <td className="py-3 pr-4">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${
                          membership?.role === 'owner' || membership?.role === 'admin'
                            ? 'bg-amber-500/10 text-amber-400'
                            : 'bg-slate-800 text-slate-400'
                        }`}>
                          {(membership?.role === 'owner' || membership?.role === 'admin') && <Crown className="w-3 h-3" />}
                          {membership?.role || 'member'}
                        </span>
                      </td>
                      <td className="py-3 pr-4">
                        <span className={`inline-flex items-center gap-1 text-xs ${
                          user.status === 'active' ? 'text-green-400' :
                          user.status === 'inactive' ? 'text-slate-500' :
                          'text-red-400'
                        }`}>
                          {user.status === 'active' ? <CheckCircle className="w-3 h-3" /> :
                           user.status === 'inactive' ? <Ban className="w-3 h-3" /> :
                           <Clock className="w-3 h-3" />}
                          {user.status || '—'}
                        </span>
                      </td>
                      <td className="py-3 text-slate-400">{formatDate(user.created_at)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden space-y-2">
            {orgUsers.map((user) => {
              const membership = user.organizations.find(m => m.organization_id === org.organization_id)
              return (
                <div key={user.user_id} className="bg-slate-900/50 rounded-lg p-3 border border-slate-800/50">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-white text-sm font-medium truncate">{user.name || '—'}</p>
                      <p className="text-slate-400 text-xs truncate">{user.email}</p>
                    </div>
                    <span className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium ${
                      membership?.role === 'owner' || membership?.role === 'admin'
                        ? 'bg-amber-500/10 text-amber-400'
                        : 'bg-slate-800 text-slate-400'
                    }`}>
                      {membership?.role || 'member'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between mt-2 text-xs text-slate-500">
                    <span className={`${
                      user.status === 'active' ? 'text-green-400' :
                      user.status === 'inactive' ? 'text-slate-500' :
                      'text-red-400'
                    }`}>{user.status || '—'}</span>
                    <span>{formatDate(user.created_at)}</span>
                  </div>
                </div>
              )
            })}
          </div>
        </>
      )}
    </div>
  )

  const renderAssinatura = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4">
        {renderField('Plano', renderPlanBadge(org.plan_type || 'basico'))}
        {renderField('Status', renderStatusBadge(org.subscription_status || 'active'))}
      </div>

      <div className="grid grid-cols-2 gap-4">
        {renderField('Início do Trial', formatDate(org.created_at))}
        {renderField('Fim do Trial', formatDate(org.trial_ends_at))}
      </div>

      <div className="grid grid-cols-2 gap-4">
        {renderField('Início da Assinatura', formatDate(org.created_at))}
        {renderField('Fim da Assinatura', formatDate(org.subscription_ends_at))}
      </div>

      <div className="grid grid-cols-2 gap-4">
        {renderField('Próxima Cobrança', formatDate(org.subscription_ends_at))}
        {renderField('Valor Mensal', org.plan_type === 'premium' ? formatCurrency(29.90) : formatCurrency(19.90))}
      </div>

      {org.subscription_status === 'past_due' && (
        <div className="flex items-center gap-2 bg-orange-500/10 border border-orange-500/20 rounded-lg px-3 py-2 text-sm text-orange-400">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          Pagamento atrasado. A assinatura pode ser cancelada em breve.
        </div>
      )}

      {org.subscription_status === 'canceled' && (
        <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2 text-sm text-red-400">
          <Ban className="w-4 h-4 shrink-0" />
          Assinatura cancelada. Acesso ao sistema pode estar limitado.
        </div>
      )}

      <div>
        <h4 className="text-[11px] uppercase tracking-wider text-slate-500 font-medium mb-3">Resumo de Pagamentos</h4>
        <div className="grid grid-cols-2 gap-4">
          {renderField('Total de Transações', orgTransactions.length.toString())}
          {renderField('Total Pago', formatCurrency(totalPayments))}
        </div>
      </div>
    </div>
  )

  const renderPagamentos = () => (
    <div className="space-y-4">
      {orgTransactions.length === 0 ? (
        <p className="text-slate-500 text-sm text-center py-8">Nenhuma transação encontrada.</p>
      ) : (
        <>
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-left">
                  <th className="pb-2 pr-4 text-[11px] uppercase tracking-wider text-slate-500 font-medium">Data</th>
                  <th className="pb-2 pr-4 text-[11px] uppercase tracking-wider text-slate-500 font-medium">Valor</th>
                  <th className="pb-2 pr-4 text-[11px] uppercase tracking-wider text-slate-500 font-medium">Método</th>
                  <th className="pb-2 pr-4 text-[11px] uppercase tracking-wider text-slate-500 font-medium">Status</th>
                  <th className="pb-2 text-[11px] uppercase tracking-wider text-slate-500 font-medium">Ref ID</th>
                </tr>
              </thead>
              <tbody>
                {orgTransactions.map((tx) => (
                  <tr key={tx.id} className="border-b border-slate-800/50 hover:bg-slate-900/50 transition-colors">
                    <td className="py-3 pr-4 text-slate-400">{formatDate(tx.created_at)}</td>
                    <td className="py-3 pr-4 text-white font-medium">{formatCurrency(tx.amount || 0)}</td>
                    <td className="py-3 pr-4 text-slate-400">{tx.payment_method || '—'}</td>
                    <td className="py-3 pr-4">
                      <span className={`inline-flex items-center gap-1 text-xs ${
                        tx.status === 'paid' ? 'text-green-400' :
                        tx.status === 'pending' ? 'text-yellow-400' :
                        'text-red-400'
                      }`}>
                        {tx.status === 'paid' && <CheckCircle className="w-3 h-3" />}
                        {tx.status === 'pending' && <Clock className="w-3 h-3" />}
                        {(tx.status === 'failed' || tx.status === 'refunded') && <AlertTriangle className="w-3 h-3" />}
                        {tx.status}
                      </span>
                    </td>
                    <td className="py-3 text-slate-500 font-mono text-xs">{tx.reference_id || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="md:hidden space-y-2">
            {orgTransactions.map((tx) => (
              <div key={tx.id} className="bg-slate-900/50 rounded-lg p-3 border border-slate-800/50">
                <div className="flex items-center justify-between">
                  <span className="text-white text-sm font-medium">{formatCurrency(tx.amount || 0)}</span>
                  <span className={`inline-flex items-center gap-1 text-xs ${
                    tx.status === 'paid' ? 'text-green-400' :
                    tx.status === 'pending' ? 'text-yellow-400' :
                    'text-red-400'
                  }`}>
                    {tx.status}
                  </span>
                </div>
                <div className="flex items-center justify-between mt-1 text-xs text-slate-500">
                  <span>{tx.payment_method || '—'}</span>
                  <span>{formatDate(tx.created_at)}</span>
                </div>
                {tx.reference_id && (
                  <p className="text-[11px] font-mono text-slate-600 mt-1 truncate">Ref: {tx.reference_id}</p>
                )}
              </div>
            ))}
          </div>

          <div className="border-t border-slate-800 pt-3 flex items-center justify-between text-sm">
            <span className="text-slate-400">Total Pago</span>
            <span className="text-white font-semibold">{formatCurrency(totalPayments)}</span>
          </div>
        </>
      )}
    </div>
  )

  const renderHistorico = () => (
    <div className="space-y-1">
      {sortedHistory.length === 0 ? (
        <p className="text-slate-500 text-sm text-center py-8">Nenhum evento registrado.</p>
      ) : (
        <div className="relative">
          <div className="absolute left-[7px] top-2 bottom-2 w-px bg-slate-800" />
          <div className="space-y-4">
            {sortedHistory.map((event) => {
              const dotColor = HISTORY_DOT_COLORS[event.event_type] || 'bg-slate-500'
              return (
                <div key={event.id} className="relative flex gap-3">
                  <div className={`relative z-10 mt-1.5 w-3.5 h-3.5 rounded-full ${dotColor} ring-2 ring-[#050508] shrink-0`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm text-white font-medium leading-snug">{event.title || event.event_type}</p>
                      <span className="text-[11px] text-slate-500 whitespace-nowrap shrink-0">
                        {formatDate(event.created_at)}
                      </span>
                    </div>
                    {event.description && (
                      <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{event.description}</p>
                    )}
                    {event.admin_name && (
                      <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
                        <Crown className="w-3 h-3 text-amber-500" />
                        {event.admin_name}
                      </p>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )

  const renderUso = () => {
    const playerCount = org.player_count ?? 0
    const matchCount = org.match_count ?? 0
    const lastActivity = org.last_activity

    const activityScore = (() => {
      if (!lastActivity) return 0
      const daysSince = Math.floor(
        (Date.now() - new Date(lastActivity).getTime()) / (1000 * 60 * 60 * 24)
      )
      if (daysSince <= 1) return 100
      if (daysSince <= 7) return 80
      if (daysSince <= 30) return 60
      if (daysSince <= 90) return 40
      if (daysSince <= 180) return 20
      return 5
    })()

    const matchActivityScore = Math.min(100, (matchCount / 100) * 100)

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-slate-900/50 rounded-lg p-4 border border-slate-800/50 text-center">
            <Users className="w-5 h-5 text-blue-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-white">{playerCount}</p>
            <p className="text-[11px] uppercase tracking-wider text-slate-500 mt-1">Jogadores</p>
          </div>
          <div className="bg-slate-900/50 rounded-lg p-4 border border-slate-800/50 text-center">
            <BarChart3 className="w-5 h-5 text-green-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-white">{matchCount}</p>
            <p className="text-[11px] uppercase tracking-wider text-slate-500 mt-1">Partidas</p>
          </div>
          <div className="bg-slate-900/50 rounded-lg p-4 border border-slate-800/50 text-center">
            <Clock className="w-5 h-5 text-amber-400 mx-auto mb-2" />
            <p className="text-sm font-bold text-white leading-tight">
              {lastActivity ? formatDate(lastActivity) : 'Nunca'}
            </p>
            <p className="text-[11px] uppercase tracking-wider text-slate-500 mt-1">Última Atividade</p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs text-slate-400 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" /> Atividade Recente
              </span>
              <span className="text-xs text-slate-500">{activityScore}%</span>
            </div>
            <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  activityScore >= 80 ? 'bg-green-500' :
                  activityScore >= 50 ? 'bg-yellow-500' :
                  activityScore >= 20 ? 'bg-orange-500' :
                  'bg-red-500'
                }`}
                style={{ width: `${activityScore}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs text-slate-400 flex items-center gap-1.5">
                <BarChart3 className="w-3.5 h-3.5" /> Volume de Partidas
              </span>
              <span className="text-xs text-slate-500">{matchActivityScore.toFixed(0)}%</span>
            </div>
            <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-500 rounded-full transition-all duration-500"
                style={{ width: `${matchActivityScore}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    )
  }

  const renderContent = () => {
    switch (activeSection) {
      case 'resumo':
        return renderResumo()
      case 'usuarios':
        return renderUsuarios()
      case 'assinatura':
        return renderAssinatura()
      case 'pagamentos':
        return renderPagamentos()
      case 'historico':
        return renderHistorico()
      case 'uso':
        return renderUso()
      default:
        return null
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="relative w-full h-full md:h-[90vh] md:max-w-4xl md:max-h-[90vh] md:rounded-2xl bg-[#050508] border border-slate-900 shadow-2xl flex flex-col overflow-hidden">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 p-2 rounded-lg bg-slate-900/80 hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Tabs */}
        <div className="shrink-0 border-b border-slate-900 overflow-x-auto scrollbar-hide">
          <div className="flex min-w-max px-4">
            {sections.map((section) => (
              <button
                key={section.key}
                onClick={() => setActiveSection(section.key)}
                className={`flex items-center gap-1.5 px-4 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                  activeSection === section.key
                    ? 'border-amber-400 text-amber-300'
                    : 'border-transparent text-slate-500 hover:text-slate-300'
                }`}
              >
                {section.icon}
                {section.label}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-5 py-6">
          {renderContent()}
        </div>
      </div>
    </div>
  )
}
