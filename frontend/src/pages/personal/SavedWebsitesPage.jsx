import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bookmark,
  Plus,
  ExternalLink,
  RefreshCw,
  Pencil,
  Trash2,
  MessageSquare,
  Loader2,
} from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { EmptyState, ErrorBanner, Skeleton, StatusBadge } from '../../components/common/UIState';
import { Modal } from '../../components/common/Modal';
import { AddWebsiteModal } from '../../components/personal/AddWebsiteModal';
import { catalogueService, knowledgeBaseService, savedWebsiteService } from '../../services';
import { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';

export default function SavedWebsitesPage() {
  const [savedWebsites, setSavedWebsites] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [editName, setEditName] = useState('');
  const [editSectorId, setEditSectorId] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [refreshingId, setRefreshingId] = useState('');
  const [deleting, setDeleting] = useState(null);
  const [busyDelete, setBusyDelete] = useState(false);

  const toast = useToast();
  const navigate = useNavigate();

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [savedRes, sectorsRes] = await Promise.all([
        savedWebsiteService.list(),
        catalogueService.getSectors(),
      ]);
      setSavedWebsites(savedRes.savedWebsites || []);
      setSectors(sectorsRes.sectors || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load your saved websites.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const openEdit = (site) => {
    setEditing(site);
    setEditName(site.companyName);
    setEditSectorId(site.sectorId?._id || site.sectorId || '');
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editing) return;
    setSavingEdit(true);
    try {
      await savedWebsiteService.update(editing._id, {
        companyName: editName.trim(),
        sectorId: editSectorId,
      });
      toast.success('Saved website updated.');
      setEditing(null);
      await loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not update saved website.'));
    } finally {
      setSavingEdit(false);
    }
  };

  const handleRefresh = async (site) => {
    const kbId = site.knowledgeBaseId?._id || site.knowledgeBaseId;
    if (!kbId) return;
    setRefreshingId(site._id);
    try {
      await knowledgeBaseService.refresh(kbId);
      toast.success(`Refreshed knowledge base for "${site.companyName}".`);
      await loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Refresh failed.'));
    } finally {
      setRefreshingId('');
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setBusyDelete(true);
    try {
      await savedWebsiteService.remove(deleting._id);
      toast.success(`Removed "${deleting.companyName}" and its private knowledge base.`);
      setDeleting(null);
      await loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete saved website.'));
    } finally {
      setBusyDelete(false);
    }
  };

  return (
    <AppShell
      title="Saved Websites"
      subtitle="Your personal sector catalogue with private RAG knowledge bases"
      actions={
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => setAddOpen(true)}
          disabled={sectors.length === 0}
        >
          <Plus size={15} /> Add Your Own Website
        </button>
      }
    >
      {error && (
        <div className="mb-4">
          <ErrorBanner message={error} onRetry={loadAll} />
        </div>
      )}

      {loading ? (
        <div className="grid-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="card">
              <Skeleton height={44} width={44} style={{ marginBottom: 12 }} />
              <Skeleton height={20} width="65%" style={{ marginBottom: 8 }} />
              <Skeleton height={36} />
            </div>
          ))}
        </div>
      ) : savedWebsites.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No saved websites yet"
          description="Add any public website to extract its policies and optionally save it here for instant access on future logins."
          action={
            <button type="button" className="btn btn-primary" onClick={() => setAddOpen(true)}>
              <Plus size={16} /> Add Your Own Website
            </button>
          }
        />
      ) : (
        <div className="grid-3">
          {savedWebsites.map((site) => (
            <div
              key={site._id}
              className="card"
              style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16 }}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="company-avatar">{site.companyName.slice(0, 2).toUpperCase()}</div>
                  <StatusBadge status={site.knowledgeBaseId?.status} />
                </div>
                <h3 style={{ fontSize: '1.08rem', fontWeight: 700 }}>{site.companyName}</h3>
                <div className="flex flex-wrap gap-2 mt-2">
                  <span className="badge badge-indigo">{site.sectorId?.sectorName || 'Sector'}</span>
                  {site.knowledgeBaseId?.totalChunks > 0 && (
                    <span className="badge badge-neutral">
                      {site.knowledgeBaseId.totalChunks} chunks
                    </span>
                  )}
                </div>
                <a
                  href={site.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-muted flex items-center gap-1 mt-2"
                >
                  {site.normalizedDomain} <ExternalLink size={11} />
                </a>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <Link to={`/personal/chat/saved/${site._id}`} className="btn btn-primary btn-sm w-full">
                  <MessageSquare size={15} /> Open Chat
                </Link>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ flex: 1 }}
                    onClick={() => openEdit(site)}
                  >
                    <Pencil size={13} /> Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleRefresh(site)}
                    disabled={refreshingId === site._id}
                    title="Refresh knowledge base"
                  >
                    {refreshingId === site._id ? (
                      <Loader2 size={13} className="spin" />
                    ) : (
                      <RefreshCw size={13} />
                    )}
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ color: 'var(--danger-600)' }}
                    onClick={() => setDeleting(site)}
                    title="Remove saved website"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <AddWebsiteModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        sectors={sectors}
        onReady={(payload) => {
          if (payload.mode === 'saved') {
            loadAll();
          } else {
            navigate('/personal/chat/session', { state: payload });
          }
        }}
      />

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Edit Saved Website"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setEditing(null)}>
              Cancel
            </button>
            <button type="submit" form="edit-saved-form" className="btn btn-primary" disabled={savingEdit}>
              {savingEdit ? 'Saving...' : 'Save Changes'}
            </button>
          </>
        }
      >
        <form id="edit-saved-form" onSubmit={handleSaveEdit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="field">
            <label className="field-label" htmlFor="edit-name">
              Display Name
            </label>
            <input
              id="edit-name"
              type="text"
              className="input"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="edit-sector">
              Sector
            </label>
            <select
              id="edit-sector"
              className="select"
              value={editSectorId}
              onChange={(e) => setEditSectorId(e.target.value)}
              required
            >
              {sectors.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.sectorName}
                </option>
              ))}
            </select>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleting)}
        onClose={() => !busyDelete && setDeleting(null)}
        title="Remove Saved Website"
        subtitle="This will also delete the associated private knowledge base and embeddings."
        footer={
          <>
            <button type="button" className="btn btn-secondary" disabled={busyDelete} onClick={() => setDeleting(null)}>
              Cancel
            </button>
            <button type="button" className="btn btn-danger" disabled={busyDelete} onClick={handleDelete}>
              {busyDelete ? 'Removing...' : 'Remove Website'}
            </button>
          </>
        }
      >
        <p className="text-sm text-secondary">
          Are you sure you want to remove <strong>{deleting?.companyName}</strong>? Its private
          documents and ChromaDB vectors will be permanently deleted.
        </p>
      </Modal>
    </AppShell>
  );
}
