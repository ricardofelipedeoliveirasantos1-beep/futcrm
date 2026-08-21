import { useState, useRef, useEffect } from 'react'
import { MessageSquare, Send, X, Clock, AlertTriangle, User, Shield, CheckCircle, HelpCircle } from 'lucide-react'
import type { SupportTicket, SupportTicketMessage } from '../../types/admin'
import AdminBadge, { type BadgeVariant } from './AdminBadge'
import { supabase } from '../../lib/supabase'

interface SupportModuleProps {
  isDemo?: boolean
  tickets: SupportTicket[]
  onTicketUpdate: (tickets: SupportTicket[]) => void
  formatDate: (date: string) => string
}

const SMART_REPLIES = [
  "Como cadastrar jogador?",
  "Onde vejo minha assinatura?",
  "Como alterar dados do jogador?"
]

const SupportModule = ({
  isDemo = true,
  tickets,
  onTicketUpdate,
  formatDate,
}: SupportModuleProps) => {
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null)
  const [replyText, setReplyText] = useState('')
  const [isSending, setIsSending] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    if (selectedTicket) {
      scrollToBottom()
    }
  }, [selectedTicket?.messages?.length, selectedTicket?.id])

  // Update selected ticket when tickets array changes
  useEffect(() => {
    if (selectedTicket) {
      const updated = tickets.find(t => t.id === selectedTicket.id)
      if (updated) setSelectedTicket(updated)
    }
  }, [tickets])

  const getStatusPulse = (status: string) => {
    if (status === 'open') {
      return 'relative before:absolute before:-top-0.5 before:-right-0.5 before:w-2 before:h-2 before:bg-red-500 before:rounded-full before:animate-pulse'
    }
    return ''
  }

  const handleSendReply = async () => {
    if (!selectedTicket || !replyText.trim() || isSending) return

    setIsSending(true)
    try {
      if (isDemo) {
        // Fallback for demo mode
        const newMessage: SupportTicketMessage = {
          id: Math.random().toString(),
          ticket_id: selectedTicket.id,
          sender_type: 'admin',
          message: replyText,
          is_automatic: false,
          created_at: new Date().toISOString()
        }
        
        const updatedTickets = tickets.map(t => {
          if (t.id === selectedTicket.id) {
            const currentMessages = t.messages || [{
              id: 'initial',
              ticket_id: t.id,
              sender_type: 'client',
              message: t.message,
              is_automatic: false,
              created_at: t.created_at
            }]
            return {
              ...t,
              status: 'in_progress' as const,
              updated_at: new Date().toISOString(),
              messages: [...currentMessages, newMessage]
            }
          }
          return t
        })
        onTicketUpdate(updatedTickets)
      } else {
        // Real Supabase call
        const { error } = await supabase.rpc('add_support_message', {
          p_ticket_id: selectedTicket.id,
          p_sender_type: 'admin',
          p_message: replyText,
          p_is_automatic: false,
          p_new_status: 'in_progress'
        })
        
        if (error) throw error

        // Refetch tickets
        const { data } = await supabase.rpc('get_admin_support_tickets_v2', { p_limit: 100 })
        if (data) {
          onTicketUpdate(data as SupportTicket[])
        }
      }
      setReplyText('')
    } catch (err) {
      console.error('Error sending message:', err)
      alert('Erro ao enviar mensagem.')
    } finally {
      setIsSending(false)
    }
  }

  const handleStatusChange = async (ticketId: string, newStatus: string) => {
    try {
      if (isDemo) {
        const updatedTickets = tickets.map(t =>
          t.id === ticketId
            ? { ...t, status: newStatus as SupportTicket['status'], updated_at: new Date().toISOString() }
            : t
        )
        onTicketUpdate(updatedTickets)
      } else {
        if (newStatus === 'resolved') {
          const { error } = await supabase.rpc('resolve_support_ticket', {
            p_ticket_id: ticketId,
            p_resolution_note: 'Resolvido pelo admin',
            p_resolved_by_admin_id: null // handled by auth
          })
          if (error) throw error
        } else {
          // just changing status via generic message or a status RPC
          // For waiting_client, we could add a system message or just update status
          const { error } = await supabase.rpc('add_support_message', {
            p_ticket_id: ticketId,
            p_sender_type: 'system',
            p_message: `Status alterado para ${newStatus}`,
            p_is_automatic: true,
            p_new_status: newStatus
          })
          if (error) throw error
        }

        const { data } = await supabase.rpc('get_admin_support_tickets_v2', { p_limit: 100 })
        if (data) {
          onTicketUpdate(data as SupportTicket[])
        }
      }
    } catch (err) {
      console.error('Error changing status:', err)
      alert('Erro ao mudar status.')
    }
  }

  const sortedTickets = [...tickets].sort((a, b) => {
    const pWeight = (p: string) => ({ urgent: 3, important: 2, normal: 1 }[p] || 0)
    const sWeight = (s: string) => ({ open: 3, in_progress: 2, waiting_client: 2, resolved: 1, closed: 1 }[s] || 0)
    
    const pDiff = pWeight(b.priority) - pWeight(a.priority)
    if (pDiff !== 0) return pDiff
    
    const sDiff = sWeight(b.status) - sWeight(a.status)
    if (sDiff !== 0) return sDiff
    
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  })

  // Pending count for the title
  const pendingCount = tickets.filter(t => ['open', 'in_progress'].includes(t.status)).length

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 h-[calc(100vh-140px)]">
      {/* Left Panel - Tickets List */}
      <div className="xl:col-span-1 space-y-3 flex flex-col h-full bg-slate-950 border border-slate-900 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-900 bg-slate-950/60 shrink-0">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-primary" />
            Chamada do ADM
            <span className="text-sm font-normal text-slate-400">
              ({pendingCount})
            </span>
          </h2>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {tickets.length === 0 ? (
            <div className="bg-slate-900/50 rounded-xl p-8 border border-slate-800 text-center mt-4">
              <MessageSquare className="h-8 w-8 text-slate-600 mx-auto mb-3" />
              <p className="text-slate-400 text-sm">Nenhum chamado de suporte.</p>
            </div>
          ) : (
            sortedTickets.map((ticket) => (
              <div
                key={ticket.id}
                onClick={() => setSelectedTicket(ticket)}
                className={`
                  p-3 rounded-xl border cursor-pointer transition-all duration-200
                  ${
                    selectedTicket?.id === ticket.id
                      ? 'bg-primary/5 border-primary/30'
                      : 'bg-slate-900/50 border-slate-800 hover:bg-slate-900 hover:border-slate-700'
                  }
                `}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0 pr-3">
                    <div className="flex items-center gap-2 mb-2">
                      <span className={`inline-flex ${getStatusPulse(ticket.status)}`}>
                        <AdminBadge variant={(`ticket_${ticket.status}`) as BadgeVariant} />
                      </span>
                      <AdminBadge variant={(`priority_${ticket.priority}`) as BadgeVariant} />
                    </div>

                    <h3 className="text-xs font-bold text-white mb-1 truncate">
                      {ticket.subject}
                    </h3>
                    
                    <div className="text-[10px] text-slate-400 truncate mb-2">
                      {ticket.organization_name ? `${ticket.organization_name} • ` : ''}{ticket.user_name}
                    </div>
                  </div>

                  <div className="text-[9px] text-slate-500 font-mono whitespace-nowrap shrink-0">
                    {formatDate(ticket.created_at).split(' ')[0]}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Right Panel - Chat UI */}
      <div className="xl:col-span-2 flex flex-col h-full bg-slate-950 border border-slate-900 rounded-xl overflow-hidden relative">
        {selectedTicket ? (
          <>
            {/* Header */}
            <div className="p-4 border-b border-slate-900 bg-slate-950/60 shrink-0 flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="text-base font-bold text-white">
                    {selectedTicket.subject}
                  </h3>
                  <span className="text-[10px] font-mono text-slate-500 bg-slate-900 px-1.5 py-0.5 rounded">
                    #{selectedTicket.id.slice(-6)}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <span className="text-amber-400 font-semibold flex items-center gap-1">
                    <User className="w-3.5 h-3.5" /> {selectedTicket.user_name}
                  </span>
                  {selectedTicket.organization_name && (
                    <span className="text-slate-400 flex items-center gap-1">
                      <Shield className="w-3.5 h-3.5" /> {selectedTicket.organization_name}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <AdminBadge variant={(`ticket_${selectedTicket.status}`) as BadgeVariant} />
                <button
                  onClick={() => setSelectedTicket(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-900 transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Chat History */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
              {/* Fallback to ticket.message if no messages array (e.g. mock or migration pending) */}
              {(!selectedTicket.messages || selectedTicket.messages.length === 0) && (
                <div className="flex flex-col gap-1 items-start">
                  <div className="bg-slate-900 border border-slate-800 rounded-2xl rounded-tl-none px-4 py-3 max-w-[85%] sm:max-w-[75%]">
                    <p className="text-sm text-slate-300 whitespace-pre-wrap leading-relaxed">
                      {selectedTicket.message}
                    </p>
                  </div>
                  <span className="text-[10px] text-slate-500 px-1">Cliente • {formatDate(selectedTicket.created_at)}</span>
                </div>
              )}

              {selectedTicket.messages?.map((msg) => {
                const isClient = msg.sender_type === 'client';
                const isSystem = msg.sender_type === 'system';
                
                if (isSystem) {
                  return (
                    <div key={msg.id} className="flex justify-center my-4">
                      <div className="bg-slate-900/50 border border-slate-800/50 rounded-full px-3 py-1.5 flex items-center gap-2 text-[10px] text-slate-400">
                        <AlertTriangle className="w-3 h-3 text-primary/50" />
                        {msg.message}
                      </div>
                    </div>
                  )
                }

                return (
                  <div key={msg.id} className={`flex flex-col gap-1 ${isClient ? 'items-start' : 'items-end'}`}>
                    <div className={`px-4 py-3 max-w-[85%] sm:max-w-[75%] ${
                      isClient 
                        ? 'bg-slate-900 border border-slate-800 rounded-2xl rounded-tl-none' 
                        : 'bg-primary/10 border border-primary/20 rounded-2xl rounded-tr-none'
                    }`}>
                      <p className={`text-sm whitespace-pre-wrap leading-relaxed ${isClient ? 'text-slate-300' : 'text-primary-100'}`}>
                        {msg.message}
                      </p>
                    </div>
                    <span className="text-[10px] text-slate-500 px-1 flex items-center gap-1">
                      {isClient ? 'Cliente' : (
                        <>
                          <Shield className="w-2.5 h-2.5 text-primary" /> ADM
                        </>
                      )} 
                      • {formatDate(msg.created_at)}
                    </span>
                  </div>
                )
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            {(selectedTicket.status === 'open' || selectedTicket.status === 'in_progress' || selectedTicket.status === 'waiting_client') ? (
              <div className="p-4 bg-slate-950/80 border-t border-slate-900 shrink-0">
                
                {/* Smart Replies */}
                <div className="flex flex-wrap gap-2 mb-3">
                  <span className="text-[10px] font-bold text-slate-500 uppercase flex items-center gap-1">
                    <HelpCircle className="w-3 h-3" /> Respostas Inteligentes:
                  </span>
                  {SMART_REPLIES.map((sr, idx) => (
                    <button
                      key={idx}
                      onClick={() => setReplyText(prev => prev ? `${prev} ${sr}` : sr)}
                      className="px-2 py-1 rounded border border-slate-800 bg-slate-900 hover:bg-slate-800 text-[10px] text-slate-400 hover:text-white transition-colors"
                    >
                      {sr}
                    </button>
                  ))}
                </div>

                <div className="flex items-end gap-3">
                  <textarea
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Digite sua resposta..."
                    className="flex-1 bg-slate-900 border border-slate-800 rounded-xl p-3 text-sm text-white placeholder-slate-500 resize-none focus:outline-none focus:border-primary/50 min-h-[60px] max-h-[120px]"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault()
                        handleSendReply()
                      }
                    }}
                  />
                  <div className="flex flex-col gap-2 shrink-0">
                    <button
                      onClick={handleSendReply}
                      disabled={!replyText.trim() || isSending}
                      className="h-10 px-4 bg-primary hover:bg-primary/90 disabled:bg-slate-800 disabled:text-slate-500 text-white rounded-xl text-xs font-bold transition-colors flex items-center gap-2 justify-center shadow-lg shadow-primary/20"
                    >
                      <Send className="w-4 h-4" /> Enviar
                    </button>
                  </div>
                </div>

                {/* Status Actions */}
                <div className="flex items-center justify-between gap-3 mt-4 pt-4 border-t border-slate-900/50">
                  <button
                    onClick={() => handleStatusChange(selectedTicket.id, 'waiting_client')}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-orange-500/20 bg-orange-500/10 text-orange-400 hover:bg-orange-500/20 text-[10px] font-bold uppercase transition-colors"
                  >
                    <Clock className="w-3 h-3" /> Aguardando Cliente
                  </button>
                  
                  <button
                    onClick={() => handleStatusChange(selectedTicket.id, 'resolved')}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-green-500/20 bg-green-500/10 text-green-400 hover:bg-green-500/20 text-[10px] font-bold uppercase transition-colors"
                  >
                    <CheckCircle className="w-3 h-3" /> Resolver Chamado
                  </button>
                </div>

              </div>
            ) : (
              <div className="p-4 bg-slate-950/80 border-t border-slate-900 shrink-0 text-center">
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-slate-900 border border-slate-800">
                  {selectedTicket.status === 'resolved' ? (
                    <CheckCircle className="w-4 h-4 text-green-500" />
                  ) : (
                    <X className="w-4 h-4 text-slate-500" />
                  )}
                  <span className="text-xs font-bold text-slate-400 uppercase">
                    Chamado {selectedTicket.status === 'resolved' ? 'Resolvido' : 'Fechado'}
                  </span>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center p-8 opacity-50">
            <MessageSquare className="w-16 h-16 text-slate-700 mb-4" />
            <p className="text-slate-400 text-sm max-w-xs">
              Selecione um chamado na lista ao lado para iniciar o atendimento.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default SupportModule
