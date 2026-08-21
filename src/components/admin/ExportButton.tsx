import { Download } from 'lucide-react'

interface ExportButtonProps {
  data: any[]
  filename: string
  label?: string
  className?: string
}

function escapeCSV(value: any): string {
  if (value === null || value === undefined) return ''
  const str = String(value)
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

function toCSV(data: any[]): string {
  if (data.length === 0) return ''
  const headers = Object.keys(data[0])
  const headerRow = headers.map(escapeCSV).join(',')
  const dataRows = data.map((row) =>
    headers.map((header) => escapeCSV(row[header])).join(',')
  )
  return [headerRow, ...dataRows].join('\r\n')
}

export default function ExportButton({
  data,
  filename,
  label = 'Exportar',
  className = '',
}: ExportButtonProps) {
  function handleExport() {
    if (!data || data.length === 0) return
    const csv = toCSV(data)
    const bom = '\uFEFF'
    const blob = new Blob([bom + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  return (
    <button
      onClick={handleExport}
      className={`bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-300 hover:text-white cursor-pointer transition-colors flex items-center gap-2 ${className}`}
    >
      <Download size={14} />
      {label}
    </button>
  )
}
