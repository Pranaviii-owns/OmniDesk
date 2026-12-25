import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, ExternalLink, MessageSquare, Bookmark, Globe } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { EmptyState, ErrorBanner, Skeleton, StatusBadge } from '../../components/common/UIState';
import { AddWebsiteModal } from '../../components/personal/AddWebsiteModal';
import { SetupCompanyKBModal } from '../../components/personal/SetupCompanyKBModal';
import { catalogueService } from '../../services';
import { getErrorMessage } from '../../services/api';

export default function SectorWebsitesPage() {
  const { sectorId } = useParams();
  const navigate = useNavigate();

  const [sector, setSector] = useState(null);
  const [sectors, setSectors] = useState([]);
  const [websites, setWebsites] = useState([]);
  const [savedWebsites, setSavedWebsites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [setupCompany, setSetupCompany] = useState(null);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [detailRes, allSectorsRes] = await Promise.all([
        catalogueService.getSectorWebsites(sectorId),
        catalogueService.getSectors(),
      ]);
      setSector(detailRes.sector);
      setWebsites(detailRes.websites || []);
      setSavedWebsites(detailRes.savedWebsites || []);
      setSectors(allSectorsRes.sectors || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load websites for this sector.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [sectorId]);

  const handleSelectPredefined = (site) => {
    if (site.hasVerifiedSharedKB && site.sharedKnowledgeBaseId?._id) {
      navigate(`/personal/chat/catalogue/${site._id}`);
    } else {
      setSetupCompany(site);
    }
  };

  const handleCustomReady = (payload) => {
    if (payload.mode === 'saved') {
      navigate(`/personal/chat/saved/${payload.savedWebsite._id}`);
    } else {
      navigate('/personal/chat/session', { state: payload });
    }
  };

  const handleSetupReady = (payload) => {
    setSetupCompany(null);
    navigate('/personal/chat/session', { state: payload });
  };

  return (
    <AppShell
      title={sector?.sectorName || 'Sector Websites'}
      subtitle={sector?.description || 'Choose a company or add your own custom website'}
      actions={
        <div className="flex items-center gap-2">
          <Link to="/personal/sectors" className="btn btn-secondary btn-sm">
            <ArrowLeft size={15} /> All Sectors
          </Link>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setAddOpen(true)}>
            <Plus size={15} /> Add Your Own Website
          </button>
        </div>
      }
    >
      {error && (
        <div className="mb-4">
          <ErrorBanner message={error} onRetry={loadData} />
        </div>
      )}

      {loading ? (
        <div className="grid-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="card">
              <Skeleton height={44} width={44} style={{ marginBottom: 12 }} />
              <Skeleton height={20} width="55%" style={{ marginBottom: 8 }} />
              <Skeleton height={40} />
            </div>
          ))}
        </div>
      ) : (
        <>
          {/* User's Saved Websites in this Sector */}
          {savedWebsites.length > 0 && (
            <section className="mb-6">
              <div className="flex items-center gap-2 mb-3">
                <Bookmark size={17} color="var(--violet-600)" />
                <h2 style={{ fontSize: '1.08rem', fontWeight: 700 }}>Your Saved Websites</h2>
              </div>
              <div className="grid-3">
                {savedWebsites.map((site) => (
                  <div
                    key={site._id}
                    className="card card-interactive"
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: 16,
                      borderColor: 'var(--violet-100)',
                    }}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <div className="company-avatar">{site.companyName.slice(0, 2).toUpperCase()}</div>
                        <StatusBadge status={site.knowledgeBaseId?.status} />
                      </div>
                      <h3 style={{ fontSize: '1.08rem', fontWeight: 700 }}>{site.companyName}</h3>
                      <a
                        href={site.websiteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-muted flex items-center gap-1 mt-1"
                      >
                        {site.normalizedDomain} <ExternalLink size={11} />
                      </a>
                    </div>
                    <Link to={`/personal/chat/saved/${site._id}`} className="btn btn-primary btn-sm w-full">
                      <MessageSquare size={15} /> Open Chat
                    </Link>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Predefined Catalogue */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 style={{ fontSize: '1.08rem', fontWeight: 700 }}>
                Predefined Companies ({websites.length})
              </h2>
            </div>

            {websites.length === 0 ? (
              <EmptyState
                icon={Globe}
                title="No predefined companies in this sector yet"
                description="Add any publicly accessible company website in this sector to ingest its policies and start asking questions."
                action={
                  <button type="button" className="btn btn-primary" onClick={() => setAddOpen(true)}>
                    <Plus size={16} /> Add Your Own Website
                  </button>
                }
              />
            ) : (
              <div className="grid-3">
                {websites.map((site) => (
                  <div
                    key={site._id}
                    className="card card-interactive"
                    style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16 }}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <div className="company-avatar">{site.companyName.slice(0, 2).toUpperCase()}</div>
                        {site.hasVerifiedSharedKB ? (
                          <span className="badge badge-success">Verified KB Ready</span>
                        ) : (
                          <span className="badge badge-neutral">URL / PDF Setup</span>
                        )}
                      </div>
                      <h3 style={{ fontSize: '1.08rem', fontWeight: 700 }}>{site.companyName}</h3>
                      <p className="text-sm text-secondary mt-1" style={{ lineHeight: 1.5 }}>
                        {site.description}
                      </p>
                      <a
                        href={site.officialWebsiteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs flex items-center gap-1 mt-2"
                        style={{ color: 'var(--indigo-600)' }}
                      >
                        {site.normalizedDomain} <ExternalLink size={11} />
                      </a>
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm w-full"
                      onClick={() => handleSelectPredefined(site)}
                    >
                      <MessageSquare size={15} />{' '}
                      {site.hasVerifiedSharedKB ? 'Start Chat' : 'Load Policies & Chat'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      <AddWebsiteModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        sectors={sectors}
        defaultSectorId={sectorId}
        onReady={handleCustomReady}
      />

      <SetupCompanyKBModal
        open={Boolean(setupCompany)}
        onClose={() => setSetupCompany(null)}
        company={setupCompany}
        sectorName={sector?.sectorName}
        onReady={handleSetupReady}
      />
    </AppShell>
  );
}
