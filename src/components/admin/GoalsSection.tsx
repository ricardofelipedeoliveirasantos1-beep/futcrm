import { Target, TrendingUp } from 'lucide-react'
import type { AdminGoal } from '../../types/admin'

interface GoalsSectionProps {
  goals: AdminGoal[]
  formatCurrency: (value: number) => string
}

function getProgressColor(percentage: number): string {
  if (percentage < 50) return 'bg-red-500'
  if (percentage <= 80) return 'bg-yellow-500'
  return 'bg-green-500'
}

function getProgressTextColor(percentage: number): string {
  if (percentage < 50) return 'text-red-400'
  if (percentage <= 80) return 'text-yellow-400'
  return 'text-green-400'
}

export default function GoalsSection({ goals, formatCurrency }: GoalsSectionProps) {
  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-3 mb-1">
          <Target className="w-6 h-6 text-purple-400" />
          <h2 className="text-xl font-bold text-white">Metas da Plataforma</h2>
        </div>
        <p className="text-gray-400 text-sm ml-9">
          Acompanhamento do desempenho em relação às metas estabelecidas
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {goals.map((goal) => {
          const percentage =
            goal.target_value > 0 ? Math.round((goal.current_value / goal.target_value) * 100) : 0
          const progressColor = getProgressColor(percentage)
          const textColor = getProgressTextColor(percentage)

          return (
            <div
              key={goal.title}
              className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-5"
            >
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="text-base font-bold text-white">{goal.title}</h3>
                  <p className="text-xs text-gray-400 mt-0.5">{goal.period}</p>
                </div>
                <TrendingUp className="w-5 h-5 text-gray-600" />
              </div>

              <div className="mb-3">
                <div className="flex items-baseline gap-1">
                  <span className="text-lg font-bold text-white">
                    {formatCurrency(goal.current_value)}
                  </span>
                  <span className="text-sm text-gray-500">
                    / {formatCurrency(goal.target_value)} {goal.unit}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="w-full h-2 bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${progressColor}`}
                    style={{ width: `${Math.min(percentage, 100)}%` }}
                  />
                </div>
                <div className="flex justify-end">
                  <span className={`text-sm font-semibold ${textColor}`}>
                    {percentage}%
                  </span>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
