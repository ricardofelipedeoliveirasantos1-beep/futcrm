import { useState } from 'react'
import { Calendar } from 'lucide-react'

interface PeriodFilterProps {
  value: string
  onChange: (value: string) => void
  className?: string
}

const periods = [
  { key: 'today', label: 'Hoje' },
  { key: '7d', label: '7 dias' },
  { key: '30d', label: '30 dias' },
  { key: 'month', label: 'Mês atual' },
  { key: 'year', label: 'Ano atual' },
  { key: 'custom', label: 'Personalizado' },
]

export default function PeriodFilter({ value, onChange, className = '' }: PeriodFilterProps) {
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')

  return (
    <div className={`space-y-3 ${className}`}>
      <div className="flex items-center gap-2 sm:gap-3">
        <div className="flex items-center gap-1.5 text-slate-400 shrink-0">
          <Calendar size={14} />
          <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider">Período</span>
        </div>
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="bg-slate-900 border border-slate-800 text-white rounded-lg px-3 py-2 text-xs sm:text-sm font-bold focus:outline-none focus:border-blue-500 cursor-pointer min-w-[130px]"
          style={{ backgroundColor: '#0f172a', color: '#fff' }}
        >
          {periods.map((period) => (
            <option key={period.key} value={period.key} style={{ backgroundColor: '#0f172a', color: '#fff' }}>
              {period.label}
            </option>
          ))}
        </select>
      </div>

      {value === 'custom' && (
        <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 pl-0 sm:pl-[72px]">
          <div className="flex items-center gap-2">
            <label className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase shrink-0">De:</label>
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="flex-1 bg-slate-900 border border-slate-800 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-blue-500"
              style={{ colorScheme: 'dark' }}
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase shrink-0">Até:</label>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="flex-1 bg-slate-900 border border-slate-800 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-blue-500"
              style={{ colorScheme: 'dark' }}
            />
          </div>
        </div>
      )}
    </div>
  )
}
