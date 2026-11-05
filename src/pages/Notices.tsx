import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useOrganization } from '../store/OrganizationContext';
import { noticeService } from '../services/noticeService';
import type { AnnouncementType, Announcement } from '../types';
import { MoreVertical, Pencil, Trash2, X, Bell, AlertTriangle, Info } from 'lucide-react';
import clsx from 'clsx';

const Notices: React.FC = () => {
  const { organizationId, role } = useOrganization();
  const canManage = role === 'proprietario' || role === 'administrador';

  const [notices, setNotices] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [type, setType] = useState<AnnouncementType>('NORMAL');
  const [saving, setSaving] = useState(false);

  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Announcement | null>(null);
  const [deleting, setDeleting] = useState(false);

  const menuRef = useRef<HTMLDivElement>(null);

  const fetchNotices = useCallback(async () => {
    if (!organizationId) return;
    try {
      setLoading(true);
      setError(null);
      const data = await noticeService.getNotices(organizationId);
      setNotices(data);
    } catch (err) {
      console.error('Erro ao carregar avisos:', err);
      setError('Não foi possível carregar os avisos. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }, [organizationId]);

  useEffect(() => {
    fetchNotices();
  }, [fetchNotices]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenuId(null);
      }
    };
    if (openMenuId) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [openMenuId]);

  const resetForm = () => {
    setTitle('');
    setContent('');
    setType('NORMAL');
    setEditingId(null);
  };

  const openCreateModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const openEditModal = (ann: Announcement) => {
    setEditingId(ann.id);
    setTitle(ann.title);
    setContent(ann.content);
    setType(ann.type);
    setIsModalOpen(true);
    setOpenMenuId(null);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    resetForm();
  };

  const handleSave = async () => {
    if (!title.trim() || !content.trim()) {
      alert('Preencha título e mensagem.');
      return;
    }
    if (!organizationId) return;

    setSaving(true);
    try {
      if (editingId) {
        const updated = await noticeService.updateNotice(
          editingId,
          { title: title.trim(), content: content.trim(), type },
          organizationId
        );
        setNotices(prev => prev.map(a => (a.id === editingId ? updated : a)));
      } else {
        const created = await noticeService.createNotice(
          { title: title.trim(), content: content.trim(), type },
          organizationId
        );
        setNotices(prev => [created, ...prev]);
      }
      closeModal();
    } catch (err) {
      console.error('Erro ao salvar aviso:', err);
      alert('Não foi possível salvar o aviso. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget || !organizationId) return;
    setDeleting(true);
    try {
      await noticeService.deleteNotice(deleteTarget.id, organizationId);
      setNotices(prev => prev.filter(a => a.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      console.error('Erro ao excluir aviso:', err);
      alert('Não foi possível excluir o aviso. Tente novamente.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-4 pb-20">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-xl font-black text-white uppercase tracking-wider">Mural de Avisos</h1>
          <p className="text-xs text-slate-400">Comunique sua equipe.</p>
        </div>
        {canManage && (
          <button
            onClick={openCreateModal}
            className="bg-dark-800 text-neon-cyan font-bold text-xs px-3 py-2 rounded-xl neon-btn-cyan cursor-pointer transition hover:bg-neon-cyan/20"
          >
            + Novo Aviso
          </button>
        )}
      </div>

      {loading && (
        <div className="flex items-center justify-center py-12">
          <div className="flex items-center gap-3">
            <div className="w-5 h-5 border-2 border-neon-cyan border-t-transparent rounded-full animate-spin" />
            <span className="text-slate-400 text-sm">Carregando avisos...</span>
          </div>
        </div>
      )}

      {error && !loading && (
        <div className="text-center py-8">
          <p className="text-red-400 text-sm mb-3">{error}</p>
          <button
            onClick={fetchNotices}
            className="text-neon-cyan text-xs font-bold hover:underline cursor-pointer"
          >
            Tentar novamente
          </button>
        </div>
      )}

      {!loading && !error && (
        <div className="space-y-3.5 mt-4">
          {notices.length === 0 ? (
            <p className="text-center text-slate-500 py-4 text-xs italic">Nenhum aviso no mural.</p>
          ) : (
            notices.map(ann => {
              const isGrave = ann.type === 'GRAVE';
              const isImportante = ann.type === 'IMPORTANTE';
              const menuOpen = openMenuId === ann.id;

              return (
                <div key={ann.id} className={clsx(
                  "p-4 rounded-2xl border relative overflow-hidden",
                  isGrave ? "bg-red-500/5 border-red-500/30 animate-glow-grave" :
                  isImportante ? "bg-orange-500/5 border-orange-500/30 animate-glow-importante" :
                  "bg-dark-900 border-white/10 shadow-lg"
                )}>
                  {isGrave && <div className="absolute top-0 right-0 w-2 h-full bg-neon-red" />}
                  {isImportante && <div className="absolute top-0 right-0 w-2 h-full bg-neon-orange" />}

                  <div className="flex justify-between items-start gap-3">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className={clsx(
                        "text-xl shrink-0",
                        isGrave ? "text-neon-red" : isImportante ? "text-neon-orange" : "text-neon-cyan"
                      )}>
                        {isGrave ? <AlertTriangle className="w-5 h-5" /> :
                         isImportante ? <Info className="w-5 h-5" /> :
                         <Bell className="w-5 h-5" />}
                      </div>
                      <div className="min-w-0">
                        <h4 className={clsx(
                          "font-bold uppercase tracking-wide text-sm",
                          isGrave ? "text-red-400" : isImportante ? "text-orange-400" : "text-white"
                        )}>{ann.title}</h4>
                        <p className="text-slate-300 mt-1 text-sm leading-relaxed">{ann.content}</p>
                      </div>
                    </div>

                    {canManage && (
                      <div className="relative shrink-0" ref={menuOpen ? menuRef : undefined}>
                        <button
                          onClick={() => setOpenMenuId(menuOpen ? null : ann.id)}
                          aria-label="Ações do aviso"
                          className="w-8 h-8 rounded-lg bg-dark-800 border border-white/10 flex items-center justify-center text-slate-400 hover:text-white hover:bg-dark-700 hover:border-white/20 transition-all cursor-pointer"
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>

                        {menuOpen && (
                          <div className="absolute right-0 top-full mt-1 w-44 bg-dark-900 border border-white/10 rounded-xl shadow-2xl z-20 overflow-hidden">
                            <button
                              onClick={() => openEditModal(ann)}
                              className="w-full flex items-center gap-3 px-4 py-3 text-sm text-slate-300 hover:bg-dark-800 hover:text-white transition-colors cursor-pointer"
                            >
                              <Pencil className="w-4 h-4 text-neon-cyan" />
                              Editar aviso
                            </button>
                            <div className="h-px bg-white/5 mx-3" />
                            <button
                              onClick={() => { setDeleteTarget(ann); setOpenMenuId(null); }}
                              className="w-full flex items-center gap-3 px-4 py-3 text-sm text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                              Excluir aviso
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-dark-900 border border-white/10 w-full max-w-sm rounded-3xl shadow-2xl flex flex-col">
            <div className="p-4 border-b border-white/10 flex justify-between items-center bg-dark-950 rounded-t-3xl">
              <h3 className="font-black text-neon-cyan uppercase tracking-wider flex items-center gap-2 text-sm">
                <Bell className="w-4 h-4" />
                {editingId ? 'Editar Aviso' : 'Novo Aviso'}
              </h3>
              <button onClick={closeModal} className="w-8 h-8 rounded-full bg-dark-800 text-slate-400 hover:text-white flex items-center justify-center transition cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <label className="text-[10px] text-slate-400 uppercase font-bold ml-1">Título</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Título do aviso..."
                  className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-neon-cyan mt-1"
                />
              </div>

              <div>
                <label className="text-[10px] text-slate-400 uppercase font-bold ml-1">Tipo de Aviso</label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as AnnouncementType)}
                  className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-neon-cyan mt-1 appearance-none"
                >
                  <option value="NORMAL">Informativo</option>
                  <option value="IMPORTANTE">Importante</option>
                  <option value="GRAVE">Urgente/Grave</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] text-slate-400 uppercase font-bold ml-1">Mensagem</label>
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Escreva seu aviso aqui..."
                  rows={4}
                  className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-neon-cyan mt-1 resize-none"
                />
              </div>
            </div>

            <div className="p-4 border-t border-white/10 bg-dark-950 rounded-b-3xl flex gap-3">
              <button
                onClick={closeModal}
                disabled={saving}
                className="flex-1 py-3 rounded-xl font-bold text-xs uppercase bg-dark-800 text-slate-300 hover:bg-dark-700 transition disabled:opacity-50 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex-1 py-3 rounded-xl font-black text-xs uppercase text-slate-950 bg-neon-cyan shadow-[0_0_15px_rgba(0,240,255,0.4)] hover:bg-cyan-400 transition disabled:opacity-50 cursor-pointer"
              >
                {saving ? 'Salvando...' : editingId ? 'Salvar Alterações' : 'Publicar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-dark-900 border border-white/10 w-full max-w-sm rounded-3xl shadow-2xl flex flex-col">
            <div className="p-4 border-b border-white/10 flex justify-between items-center bg-dark-950 rounded-t-3xl">
              <h3 className="font-black text-red-400 uppercase tracking-wider flex items-center gap-2 text-sm">
                <Trash2 className="w-4 h-4" />
                Excluir Aviso
              </h3>
              <button onClick={() => setDeleteTarget(null)} className="w-8 h-8 rounded-full bg-dark-800 text-slate-400 hover:text-white flex items-center justify-center transition cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 text-center">
              <p className="text-slate-300 text-sm mb-3">Tem certeza que deseja excluir este aviso?</p>
              <p className="text-white font-bold text-sm mb-2">"{deleteTarget.title}"</p>
              <p className="text-slate-500 text-xs">Esta ação não poderá ser desfeita.</p>
            </div>

            <div className="p-4 border-t border-white/10 bg-dark-950 rounded-b-3xl flex gap-3">
              <button
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="flex-1 py-3 rounded-xl font-bold text-xs uppercase bg-dark-800 text-slate-300 hover:bg-dark-700 transition disabled:opacity-50 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={handleDeleteConfirm}
                disabled={deleting}
                className="flex-1 py-3 rounded-xl font-black text-xs uppercase text-white bg-red-600 hover:bg-red-500 transition disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {deleting ? 'Excluindo...' : 'Excluir Aviso'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Notices;
