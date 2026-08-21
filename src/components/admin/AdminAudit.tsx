import { useState } from 'react'
import { FileText, Filter, Shield } from 'lucide-react'
import type { AuditLogEntry } from '../../types/admin'
import ExportButton from './ExportButton'

interface AdminAuditProps {
  logs: AuditLogEntry[]
  formatDate: (date: string) => string
  formatCurrency?: (value: number) => string
}

const AdminAudit = ({
  logs,
  formatDate,
}: AdminAuditProps) => {
  const [filterText, setFilterText] = useState('')

  const filteredLogs = logs.filter((log) => {
    const search = filterText.toLowerCase()
    return (
      log.action?.toLowerCase().includes(search) ||
      log.admin_name?.toLowerCase().includes(search)
    )
  })

  return (
    <div className="bg-[#1a1a2e] rounded-xl p-6 border border-white/5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <Shield className="w-6 h-6 text-cyan-400" />
          <div>
            <h2 className="text-xl font-bold text-white">
              Auditoria Administrativa (Logs)
            </h2>
            <p className="text-sm text-gray-400">
              Registro de ações executadas pelos Super Admins da plataforma.
            </p>
          </div>
        </div>
        <ExportButton
          data={filteredLogs}
          filename="auditoria_admin"
          label="Exportar Logs"
        />
      </div>

      <div className="mb-4">
        <div className="relative">
          <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Filtrar por ação ou admin..."
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-[#0d0d1a] border border-white/10 rounded-lg text-white placeholder-gray-500 text-sm focus:outline-none focus:border-cyan-500 transition-colors"
          />
        </div>
      </div>

      {filteredLogs.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          <FileText className="w-10 h-10 mx-auto mb-3 opacity-40" />
          <p className="text-sm">Nenhum log registrado.</p>
        </div>
      ) : (
        <>
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full table-fixed text-sm">
              <colgroup>
                <col className="w-[20%]" />
                <col className="w-[15%]" />
                <col className="w-[40%]" />
                <col className="w-[10%]" />
                <col className="w-[15%]" />
              </colgroup>
              <thead>
                <tr className="text-left text-gray-400 border-b border-white/10">
                  <th className="pb-3 font-medium">Data/Hora</th>
                  <th className="pb-3 font-medium">Admin</th>
                  <th className="pb-3 font-medium">Ação</th>
                  <th className="pb-3 font-medium">IP Origem</th>
                  <th className="pb-3 font-medium">Ref</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map((log, index) => (
                  <tr
                    key={log.id || index}
                    className="border-b border-white/5 hover:bg-white/5 transition-colors"
                  >
                    <td className="py-3 text-gray-300">
                      {formatDate(log.created_at)}
                    </td>
                    <td className="py-3 text-white font-medium">
                      {log.admin_name}
                    </td>
                    <td className="py-3 text-gray-300">
                      {log.action}
                    </td>
                    <td className="py-3 text-gray-400 font-mono text-xs">
                      {log.ip_address}
                    </td>
                    <td className="py-3 text-gray-400 truncate" title={log.organization_name || log.user_name || undefined}>
                      {log.organization_name || log.user_name || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="block md:hidden space-y-3">
            {filteredLogs.map((log, index) => (
              <div
                key={log.id || index}
                className="bg-[#0d0d1a] border border-white/10 rounded-lg p-4 space-y-2"
              >
                <div className="flex items-center justify-between text-xs text-gray-400">
                  <span>{formatDate(log.created_at)}</span>
                  <span className="font-mono">{log.ip_address}</span>
                </div>
                <p className="text-white font-medium text-sm">
                  {log.admin_name}
                </p>
                <p className="text-gray-300 text-sm">
                  {log.action}
                </p>
                {(log.organization_name || log.user_name) && (
                  <p className="text-gray-500 text-xs font-mono truncate">
                    Ref: {log.organization_name || log.user_name}
                  </p>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

export default AdminAudit
