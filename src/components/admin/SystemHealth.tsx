import { Activity, CheckCircle, AlertTriangle, XCircle } from 'lucide-react'
import type { SystemHealthItem } from '../../types/admin'

interface SystemHealthProps {
  items: SystemHealthItem[]
}

const statusConfig: Record<
  string,
  { icon: React.ReactNode; color: string; border: string; text: string }
> = {
  normal: {
    icon: <CheckCircle className="w-5 h-5 text-green-400" />,
    color: 'text-green-400',
    border: 'border-l-green-500',
    text: 'Operacional',
  },
  attention: {
    icon: <AlertTriangle className="w-5 h-5 text-yellow-400" />,
    color: 'text-yellow-400',
    border: 'border-l-yellow-500',
    text: 'Atenção',
  },
  error: {
    icon: <XCircle className="w-5 h-5 text-red-400" />,
    color: 'text-red-400',
    border: 'border-l-red-500',
    text: 'Erro',
  },
}

export default function SystemHealth({ items }: SystemHealthProps) {
  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-3 mb-1">
          <Activity className="w-6 h-6 text-cyan-400" />
          <h2 className="text-xl font-bold text-white">Saúde do Sistema</h2>
        </div>
        <p className="text-gray-400 text-sm ml-9">
          Status dos serviços essenciais da plataforma
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {items.map((item) => {
          const config = statusConfig[item.status] || statusConfig.error

          return (
            <div
              key={item.service}
              className={`bg-gray-800/50 border border-gray-700/50 rounded-xl p-4 border-l-4 ${config.border}`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-medium text-white truncate">
                  {item.service}
                </span>
                {config.icon}
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-semibold ${config.color}`}>
                    {config.text}
                  </span>
                </div>

                <p className="text-xs text-gray-500">
                  Última verificação: {item.last_check}
                </p>

                {item.details && (
                  <p className="text-xs text-gray-400 leading-relaxed">
                    {item.details}
                  </p>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
