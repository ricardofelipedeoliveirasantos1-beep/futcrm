import { useState } from 'react'
import {
  Send,
  Bell,
  Info,
  Wrench,
  Gift,
  CreditCard,
  AlertTriangle,
} from 'lucide-react'
import type { PlatformNotification } from '../../types/admin'

interface PlatformNotificationsProps {
  notifications: PlatformNotification[]
  formatDate: (date: string) => string
}

const typeConfig: Record<
  string,
  { icon: React.ReactNode; color: string; bg: string; label: string }
> = {
  info: {
    icon: <Info className="w-3.5 h-3.5" />,
    color: 'text-blue-400',
    bg: 'bg-blue-500/20',
    label: 'Informação',
  },
  maintenance: {
    icon: <Wrench className="w-3.5 h-3.5" />,
    color: 'text-yellow-400',
    bg: 'bg-yellow-500/20',
    label: 'Manutenção',
  },
  feature: {
    icon: <Gift className="w-3.5 h-3.5" />,
    color: 'text-green-400',
    bg: 'bg-green-500/20',
    label: 'Novidade',
  },
  billing: {
    icon: <CreditCard className="w-3.5 h-3.5" />,
    color: 'text-purple-400',
    bg: 'bg-purple-500/20',
    label: 'Cobrança',
  },
  important: {
    icon: <AlertTriangle className="w-3.5 h-3.5" />,
    color: 'text-red-400',
    bg: 'bg-red-500/20',
    label: 'Importante',
  },
}

const targetLabels: Record<string, string> = {
  all: 'Todos',
  premium: 'Premium',
  basico: 'Básico',
  trial: 'Trial',
}

export default function PlatformNotifications({
  notifications,
  formatDate,
}: PlatformNotificationsProps) {
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')
  const [target, setTarget] = useState('all')
  const [type, setType] = useState('info')

  const handleSend = () => {
    if (!title.trim() || !message.trim()) {
      alert('Preencha o título e a mensagem.')
      return
    }
    alert(
      `Aviso enviado!\n\nTítulo: ${title}\nMensagem: ${message}\nDestinatários: ${targetLabels[target]}\nTipo: ${typeConfig[type].label}`
    )
    setTitle('')
    setMessage('')
    setTarget('all')
    setType('info')
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-3 mb-1">
          <Bell className="w-6 h-6 text-orange-400" />
          <h2 className="text-xl font-bold text-white">
            Comunicados e Notificações
          </h2>
        </div>
        <p className="text-gray-400 text-sm ml-9">
          Gerencie avisos gerais e comunicados para os usuários da plataforma
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Panel - Create Broadcast */}
        <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-6 space-y-5">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Send className="w-5 h-5 text-orange-400" />
            Criar Aviso Geral (Broadcast)
          </h3>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">
                Título
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Nova funcionalidade disponível"
                className="w-full bg-gray-900/50 border border-gray-600/50 rounded-lg px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:border-orange-500/50 transition-all"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">
                Mensagem
              </label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Escreva o conteúdo do comunicado..."
                rows={4}
                className="w-full bg-gray-900/50 border border-gray-600/50 rounded-lg px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:border-orange-500/50 transition-all resize-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">
                Destinatários
              </label>
              <select
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                className="w-full bg-gray-900/50 border border-gray-600/50 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:border-orange-500/50 transition-all"
              >
                <option value="all">Todos</option>
                <option value="premium">Premium</option>
                <option value="basico">Básico</option>
                <option value="trial">Trial</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">
                Tipo
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full bg-gray-900/50 border border-gray-600/50 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:border-orange-500/50 transition-all"
              >
                <option value="info">Informação</option>
                <option value="maintenance">Manutenção</option>
                <option value="feature">Novidade</option>
                <option value="billing">Cobrança</option>
                <option value="important">Importante</option>
              </select>
            </div>

            <button
              onClick={handleSend}
              className="w-full bg-orange-600 hover:bg-orange-500 text-white font-semibold py-2.5 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              Enviar Comunicado
            </button>
          </div>
        </div>

        {/* Right Panel - Sent Notifications */}
        <div className="lg:col-span-2 bg-gray-800/50 border border-gray-700/50 rounded-xl p-6">
          <h3 className="text-lg font-bold text-white flex items-center gap-2 mb-5">
            <Bell className="w-5 h-5 text-orange-400" />
            Comunicados Enviados
          </h3>

          {notifications.length === 0 ? (
            <div className="text-center py-12">
              <Bell className="w-12 h-12 text-gray-600 mx-auto mb-3" />
              <p className="text-gray-500 text-sm">
                Nenhum comunicado enviado ainda.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {notifications.map((notification) => {
                const config =
                  typeConfig[notification.type] || typeConfig.info

                return (
                  <div
                    key={notification.id}
                    className="bg-gray-900/40 border border-gray-700/30 rounded-lg p-4"
                  >
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <span className="text-xs text-gray-500">
                        {formatDate(notification.created_at)}
                      </span>

                      <span
                        className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${config.bg} ${config.color}`}
                      >
                        {config.icon}
                        {config.label}
                      </span>

                      <span className="inline-flex items-center text-xs font-medium px-2 py-0.5 rounded-full bg-gray-700/50 text-gray-300">
                        {targetLabels[notification.target_type] || notification.target_type}
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-white mb-1">
                      {notification.title}
                    </h4>
                    <p className="text-sm text-gray-400 leading-relaxed">
                      {notification.message}
                    </p>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
