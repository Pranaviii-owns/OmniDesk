import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Database,
  Globe,
  MessageSquare,
  Sliders,
  Settings,
  Plus,
  Trash2,
  RefreshCw,
  Loader2,
  FileText,
  HelpCircle,
  Save,
  AlertTriangle,
  Bookmark,
} from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { EmptyState, ErrorBanner, Skeleton, StatusBadge } from '../../components/common/UIState';
import { Modal } from '../../components/common/Modal';
import { FileDropzone } from '../../components/organization/FileDropzone';
import { FaqFormModal } from '../../components/organization/FaqFormModal';
import { ChatWorkspace } from '../../components/chat/ChatWorkspace';
import { INDUSTRIES, RESPONSE_TONES, SUPPORTED_LANGUAGES } from '../../config/constants';
import { knowledgeBaseService, organizationService } from '../../services';
import { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';

export default function OrganizationDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [tab, setTab] = useState('kb'); // kb | agent | test | settings
  const [org, setOrg] = useState(null);
  const [kb, setKb] = useState(null);
  const [sources, setSources] = useState([]);
  const [agent, setAgent] = useState({
    agentName: '',
    welcomeMessage: '',
    responseLanguage: 'English',
    responseTone: 'professional and helpful',
    fallbackMessage: '',
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // KB ingestion states
  const [crawlUrl, setCrawlUrl] = useState('');
  const [crawling, setCrawling] = useState(false);
  const [faqOpen, setFaqOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [persisting, setPersisting] = useState(false);

  // Agent config state
  const [savingAgent, setSavingAgent] = useState(false);

  // Org settings state
  const [orgForm, setOrgForm] = useState({
    organizationName: '',
    websiteUrl: '',
    industry: INDUSTRIES[0],
    description: '',
    preferredLanguage: 'English',
  });
  const [savingOrg, setSavingOrg] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletingOrg, setDeletingOrg] = useState(false);

  const loadWorkspace = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await organizationService.get(id);
      const o = data.organization;
      setOrg(o);
      setKb(o.knowledgeBaseId || null);
      setOrgForm({
        organizationName: o.organizationName || '',
        websiteUrl: o.websiteUrl || '',
        industry: o.industry || INDUSTRIES[0],
        description: o.description || '',
        preferredLanguage: o.preferredLanguage || 'English',
      });
      if (data.agentConfiguration) {
        setAgent({
          agentName: data.agentConfiguration.agentName || '',
          welcomeMessage: data.agentConfiguration.welcomeMessage || '',
          responseLanguage: data.agentConfiguration.responseLanguage || o.preferredLanguage || 'English',
          responseTone: data.agentConfiguration.responseTone || 'professional and helpful',
          fallbackMessage: data.agentConfiguration.fallbackMessage || '',
        });
      }
      if (o.websiteUrl) setCrawlUrl((prev) => prev || o.websiteUrl);

      if (o.knowledgeBaseId?._id) {
        const srcRes = await knowledgeBaseService.getSources(o.knowledgeBaseId._id);
        setSources(srcRes.sources || []);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load organization workspace.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkspace();
  }, [id]);

  const reloadSources = async () => {
    if (!kb?._id) return;
    try {
      const [statusRes, srcRes] = await Promise.all([
        knowledgeBaseService.getStatus(kb._id),
        knowledgeBaseService.getSources(kb._id),
      ]);
      setKb(statusRes.knowledgeBase);
      setSources(srcRes.sources || []);
    } catch {
      // ignore transient error
    }
  };

  const handleCrawlUrl = async (e) => {
    e.preventDefault();
    if (!crawlUrl.trim() || !kb?._id) return;
    setCrawling(true);
    try {
      const result = await knowledgeBaseService.ingestUrl({
        url: crawlUrl.trim(),
        knowledgeBaseId: kb._id,
        organizationId: org._id,
        isTemporary: kb.isTemporary,
      });
      setKb(result.knowledgeBase);
      toast.success(
        `Crawled ${result.ingestionSummary?.pagesProcessed || 1} page(s) (${
          result.ingestionSummary?.chunksCreated || 0
        } chunks).`
      );
      await reloadSources();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Website ingestion failed.'));
    } finally {
      setCrawling(false);
    }
  };

  const handleDeleteSource = async (source) => {
    if (!kb?._id) return;
    try {
      await knowledgeBaseService.deleteSource(kb._id, source._id);
      toast.success(`Removed "${source.sourceName}".`);
      await reloadSources();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not remove source.'));
    }
  };

  const handleRefreshKb = async () => {
    if (!kb?._id) return;
    setRefreshing(true);
    try {
      const result = await knowledgeBaseService.refresh(kb._id);
      setKb(result.knowledgeBase);
      toast.success('Refreshed website sources.');
      await reloadSources();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Refresh failed.'));
    } finally {
      setRefreshing(false);
    }
  };

  const handlePersistKb = async () => {
    if (!kb?._id) return;
    setPersisting(true);
    try {
      const res = await knowledgeBaseService.persist(kb._id);
      setKb(res.knowledgeBase);
      toast.success('Knowledge base saved permanently for future use!');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not save knowledge base.'));
    } finally {
      setPersisting(false);
    }
  };

  const handleSaveAgent = async (e) => {
    e.preventDefault();
    setSavingAgent(true);
    try {
      const data = await organizationService.updateAgent(org._id, agent);
      setAgent({
        agentName: data.agentConfiguration.agentName,
        welcomeMessage: data.agentConfiguration.welcomeMessage,
        responseLanguage: data.agentConfiguration.responseLanguage,
        responseTone: data.agentConfiguration.responseTone,
        fallbackMessage: data.agentConfiguration.fallbackMessage,
      });
      toast.success('Agent configuration saved.');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not save agent settings.'));
    } finally {
      setSavingAgent(false);
    }
  };

  const handleUpdateOrg = async (e) => {
    e.preventDefault();
    setSavingOrg(true);
    try {
      const data = await organizationService.update(org._id, orgForm);
      setOrg((prev) => ({ ...prev, ...data.organization }));
      toast.success('Organization details updated.');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not update organization.'));
    } finally {
      setSavingOrg(false);
    }
  };

  const handleDeleteOrg = async () => {
    setDeletingOrg(true);
    try {
      await organizationService.remove(org._id);
      toast.success(`Deleted "${org.organizationName}" and all associated data.`);
      navigate('/organizations', { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete organization.'));
    } finally {
      setDeletingOrg(false);
    }
  };

  return (
    <AppShell
      title={org?.organizationName || 'Organization Workspace'}
      subtitle={org ? `${org.industry} · ${kb?.totalChunks || 0} indexed chunks` : 'Loading workspace...'}
      actions={
        <div className="flex items-center gap-2">
          {kb && <StatusBadge status={kb.status} />}
          <Link to="/organizations" className="btn btn-secondary btn-sm">
            <ArrowLeft size={14} /> Workspaces
          </Link>
        </div>
      }
    >
      {error && (
        <div className="mb-4">
          <ErrorBanner message={error} onRetry={loadWorkspace} />
        </div>
      )}

      {loading ? (
        <div className="card">
          <Skeleton height={44} style={{ marginBottom: 18 }} />
          <Skeleton height={220} />
        </div>
      ) : org ? (
        <>
          {kb?.isTemporary && (
            <div className="alert alert-warning mb-4" style={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
              <span>
                This knowledge base is currently <strong>temporary</strong> and will be automatically
                deleted per the retention policy. Would you like to save this knowledge base for
                future use?
              </span>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handlePersistKb}
                disabled={persisting}
              >
                {persisting ? <Loader2 size={14} className="spin" /> : <Bookmark size={14} />} Save
                Knowledge Base
              </button>
            </div>
          )}

          {/* Workspace Tabs */}
          <div className="tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'kb'}
              className={`tab-btn ${tab === 'kb' ? 'active' : ''}`}
              onClick={() => setTab('kb')}
            >
              <Database size={16} /> Knowledge Base ({sources.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'agent'}
              className={`tab-btn ${tab === 'agent' ? 'active' : ''}`}
              onClick={() => setTab('agent')}
            >
              <Sliders size={16} /> Agent Configuration
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'test'}
              className={`tab-btn ${tab === 'test' ? 'active' : ''}`}
              onClick={() => setTab('test')}
            >
              <MessageSquare size={16} /> Test Your AI Agent
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'settings'}
              className={`tab-btn ${tab === 'settings' ? 'active' : ''}`}
              onClick={() => setTab('settings')}
            >
              <Settings size={16} /> Workspace Settings
            </button>
          </div>

          {/* Tab 1: Knowledge Base */}
          {tab === 'kb' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
              <div className="grid-2">
                {/* Source 1: Website URL */}
                <div className="card">
                  <div className="flex items-center gap-2 mb-3">
                    <Globe size={18} color="var(--indigo-600)" />
                    <h2 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Source 1: Website URL</h2>
                  </div>
                  <p className="text-sm text-muted mb-4">
                    Safely crawl permitted policy, FAQ, and support pages within configured depth and
                    page limits (respects robots.txt).
                  </p>
                  <form onSubmit={handleCrawlUrl} style={{ display: 'flex', gap: 8 }}>
                    <input
                      type="url"
                      className="input"
                      placeholder="https://www.yourcompany.com/help"
                      value={crawlUrl}
                      onChange={(e) => setCrawlUrl(e.target.value)}
                      required
                    />
                    <button type="submit" className="btn btn-primary" disabled={crawling}>
                      {crawling ? <Loader2 size={16} className="spin" /> : 'Ingest'}
                    </button>
                  </form>
                </div>

                {/* Source 3: Manual FAQs */}
                <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <HelpCircle size={18} color="var(--violet-600)" />
                      <h2 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Source 3: Manual FAQs</h2>
                    </div>
                    <p className="text-sm text-muted mb-4">
                      Enter exact Question, Answer, and Category pairs to guarantee precise answers on
                      high-frequency customer inquiries.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ alignSelf: 'flex-start' }}
                    onClick={() => setFaqOpen(true)}
                  >
                    <Plus size={15} /> Add Manual FAQ Entries
                  </button>
                </div>
              </div>

              {/* Source 2: File Uploads */}
              <div className="card">
                <div className="flex items-center gap-2 mb-3">
                  <FileText size={18} color="var(--indigo-600)" />
                  <h2 style={{ fontSize: '1.05rem', fontWeight: 700 }}>
                    Source 2: Upload Documents (PDF, DOCX, TXT)
                  </h2>
                </div>
                <FileDropzone
                  knowledgeBaseId={kb?._id}
                  organizationId={org._id}
                  onUploaded={reloadSources}
                />
              </div>

              {/* Indexed Sources List */}
              <div className="card">
                <div className="flex items-center justify-between mb-4">
                  <h2 style={{ fontSize: '1.08rem', fontWeight: 700 }}>
                    Indexed Knowledge Sources ({sources.length})
                  </h2>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={handleRefreshKb}
                    disabled={refreshing || !sources.some((s) => s.sourceType === 'url')}
                  >
                    {refreshing ? <Loader2 size={14} className="spin" /> : <RefreshCw size={14} />} Refresh
                    URLs
                  </button>
                </div>

                {sources.length === 0 ? (
                  <EmptyState
                    icon={Database}
                    title="No knowledge sources added yet"
                    description="Ingest your website URL, upload a policy PDF/DOCX/TXT document, or add manual FAQs above to power your AI agent."
                  />
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {sources.map((src) => (
                      <div
                        key={src._id}
                        className="flex flex-wrap items-center justify-between gap-3"
                        style={{
                          padding: '14px 16px',
                          borderRadius: 12,
                          background: 'var(--bg-page)',
                          border: '1px solid var(--border)',
                        }}
                      >
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-sm">{src.sourceName}</span>
                            <span className="badge badge-neutral" style={{ textTransform: 'uppercase' }}>
                              {src.sourceType}
                            </span>
                            {src.isStale && <span className="badge badge-warning">Stale</span>}
                          </div>
                          <div className="text-xs text-muted mt-1">
                            {src.sourceURL ? `${src.sourceURL} · ` : ''}
                            {src.chunkCount || 0} chunks · {src.pagesProcessed || 0} page(s)/item(s)
                            {src.errorMessage && (
                              <span style={{ color: 'var(--danger-700)', display: 'block', marginTop: 3 }}>
                                Error: {src.errorMessage}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <StatusBadge status={src.processingStatus} />
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon"
                            style={{ color: 'var(--danger-600)' }}
                            onClick={() => handleDeleteSource(src)}
                            aria-label={`Remove ${src.sourceName}`}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Tab 2: Agent Configuration */}
          {tab === 'agent' && (
            <div className="card" style={{ maxWidth: 680 }}>
              <h2 style={{ fontSize: '1.12rem', fontWeight: 700, marginBottom: 6 }}>
                Agent Persona &amp; Grounding Rules
              </h2>
              <p className="text-sm text-muted mb-6">
                Customize how your AI agent greets users, responds, and handles unanswered questions.
              </p>

              <form onSubmit={handleSaveAgent} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div className="field">
                  <label className="field-label" htmlFor="agent-name">
                    Agent Name
                  </label>
                  <input
                    id="agent-name"
                    type="text"
                    className="input"
                    value={agent.agentName}
                    onChange={(e) => setAgent((prev) => ({ ...prev, agentName: e.target.value }))}
                    required
                  />
                </div>

                <div className="grid-2">
                  <div className="field">
                    <label className="field-label" htmlFor="agent-lang">
                      Default Response Language
                    </label>
                    <select
                      id="agent-lang"
                      className="select"
                      value={agent.responseLanguage}
                      onChange={(e) => setAgent((prev) => ({ ...prev, responseLanguage: e.target.value }))}
                    >
                      {SUPPORTED_LANGUAGES.map((l) => (
                        <option key={l} value={l}>
                          {l}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="field">
                    <label className="field-label" htmlFor="agent-tone">
                      Response Tone
                    </label>
                    <select
                      id="agent-tone"
                      className="select"
                      value={agent.responseTone}
                      onChange={(e) => setAgent((prev) => ({ ...prev, responseTone: e.target.value }))}
                    >
                      {RESPONSE_TONES.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="agent-welcome">
                    Welcome Message
                  </label>
                  <textarea
                    id="agent-welcome"
                    rows={3}
                    className="textarea"
                    value={agent.welcomeMessage}
                    onChange={(e) => setAgent((prev) => ({ ...prev, welcomeMessage: e.target.value }))}
                  />
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="agent-fallback">
                    Fallback Message (when answer is not found in sources)
                  </label>
                  <textarea
                    id="agent-fallback"
                    rows={3}
                    className="textarea"
                    value={agent.fallbackMessage}
                    onChange={(e) => setAgent((prev) => ({ ...prev, fallbackMessage: e.target.value }))}
                  />
                </div>

                <div>
                  <button type="submit" className="btn btn-primary" disabled={savingAgent}>
                    {savingAgent ? <Loader2 size={15} className="spin" /> : <Save size={15} />} Save Agent
                    Configuration
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Tab 3: Test Your AI Agent */}
          {tab === 'test' && (
            <ChatWorkspace
              title={agent.agentName || `${org.organizationName} Support AI`}
              subtitle={`Testing mode · ${org.organizationName} · Grounded RAG`}
              companyName={org.organizationName}
              organizationId={org._id}
              knowledgeBaseId={kb?._id}
              knowledgeBaseStatus={kb?.status || 'empty'}
              welcomeMessage={agent.welcomeMessage}
              initialLanguage={agent.responseLanguage || org.preferredLanguage || 'English'}
              suggestedQuestions={[
                'What policies are covered in your documentation?',
                'How can a customer request a refund or cancellation?',
                'What is your support escalation process?',
              ]}
              sidebarExtra={
                <div
                  style={{
                    background: 'var(--white)',
                    border: '1px solid var(--border)',
                    borderRadius: 12,
                    padding: 14,
                  }}
                >
                  <div className="text-xs font-semibold text-muted">Organization</div>
                  <div className="font-semibold text-sm mt-1">{org.organizationName}</div>
                  <div className="text-xs font-semibold text-muted mt-3">Tone</div>
                  <div className="text-xs mt-1" style={{ textTransform: 'capitalize' }}>
                    {agent.responseTone}
                  </div>
                  <div className="text-xs font-semibold text-muted mt-3">Indexed Sources</div>
                  <div className="text-xs mt-1">
                    {sources.filter((s) => s.processingStatus === 'ready').length} ready ({kb?.totalChunks || 0}{' '}
                    chunks)
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm w-full mt-3"
                    onClick={() => setTab('kb')}
                  >
                    Manage Knowledge Base
                  </button>
                </div>
              }
            />
          )}

          {/* Tab 4: Settings */}
          {tab === 'settings' && (
            <div style={{ maxWidth: 680, display: 'flex', flexDirection: 'column', gap: 22 }}>
              <div className="card">
                <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 16 }}>
                  Organization Details
                </h2>
                <form onSubmit={handleUpdateOrg} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div className="field">
                    <label className="field-label">Organization Name</label>
                    <input
                      type="text"
                      className="input"
                      value={orgForm.organizationName}
                      onChange={(e) => setOrgForm((p) => ({ ...p, organizationName: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="grid-2">
                    <div className="field">
                      <label className="field-label">Website URL</label>
                      <input
                        type="url"
                        className="input"
                        value={orgForm.websiteUrl}
                        onChange={(e) => setOrgForm((p) => ({ ...p, websiteUrl: e.target.value }))}
                      />
                    </div>
                    <div className="field">
                      <label className="field-label">Industry</label>
                      <select
                        className="select"
                        value={orgForm.industry}
                        onChange={(e) => setOrgForm((p) => ({ ...p, industry: e.target.value }))}
                      >
                        {INDUSTRIES.map((i) => (
                          <option key={i} value={i}>
                            {i}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="field">
                    <label className="field-label">Description</label>
                    <textarea
                      rows={3}
                      className="textarea"
                      value={orgForm.description}
                      onChange={(e) => setOrgForm((p) => ({ ...p, description: e.target.value }))}
                    />
                  </div>
                  <div>
                    <button type="submit" className="btn btn-primary" disabled={savingOrg}>
                      {savingOrg ? 'Saving...' : 'Update Organization'}
                    </button>
                  </div>
                </form>
              </div>

              <div className="card" style={{ borderColor: 'var(--danger-100)' }}>
                <div className="flex items-center gap-2 mb-2" style={{ color: 'var(--danger-700)' }}>
                  <AlertTriangle size={18} />
                  <h2 style={{ fontSize: '1.06rem', fontWeight: 700 }}>Delete Organization Workspace</h2>
                </div>
                <p className="text-sm text-secondary mb-4">
                  Removes this organization, its agent configuration, all uploaded source files,
                  MongoDB records, and ChromaDB vector embeddings permanently.
                </p>
                <button type="button" className="btn btn-danger btn-sm" onClick={() => setDeleteOpen(true)}>
                  <Trash2 size={14} /> Delete Workspace
                </button>
              </div>
            </div>
          )}

          <FaqFormModal
            open={faqOpen}
            onClose={() => setFaqOpen(false)}
            knowledgeBaseId={kb?._id}
            onAdded={reloadSources}
          />

          <Modal
            open={deleteOpen}
            onClose={() => !deletingOrg && setDeleteOpen(false)}
            title="Delete Organization Workspace"
            subtitle="This action cannot be undone."
            footer={
              <>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={deletingOrg}
                  onClick={() => setDeleteOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-danger"
                  disabled={deletingOrg}
                  onClick={handleDeleteOrg}
                >
                  {deletingOrg ? 'Deleting...' : 'Delete Permanently'}
                </button>
              </>
            }
          >
            <p className="text-sm text-secondary">
              Delete <strong>{org.organizationName}</strong> along with all documents, FAQs, agent
              settings, and vector embeddings?
            </p>
          </Modal>
        </>
      ) : null}
    </AppShell>
  );
}
