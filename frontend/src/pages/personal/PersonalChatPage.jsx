import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft, Bookmark, LayoutDashboard, RefreshCw, ExternalLink } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { ChatWorkspace } from '../../components/chat/ChatWorkspace';
import { ErrorBanner, Skeleton } from '../../components/common/UIState';
import { SUGGESTED_PERSONAL_QUESTIONS } from '../../config/constants';
import { useAuth } from '../../context/AuthContext';
import { catalogueService, savedWebsiteService, userService } from '../../services';
import { getErrorMessage } from '../../services/api';

export default function PersonalChatPage() {
  const { mode, id } = useParams(); // mode = 'saved' | 'catalogue' | 'session'
  const location = useLocation();
  const { profile } = useAuth();

  const [target, setTarget] = useState(null);
  const [savedList, setSavedList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const savedRes = await savedWebsiteService.list();
        if (!active) return;
        const allSaved = savedRes.savedWebsites || [];
        setSavedList(allSaved);

        if (mode === 'session' && location.state?.knowledgeBase) {
          const st = location.state;
          setTarget({
            companyName: st.companyName,
            sectorName: st.sectorName || 'Custom',
            websiteUrl: st.websiteUrl || '',
            knowledgeBaseId: st.knowledgeBase._id,
            knowledgeBaseStatus: st.knowledgeBase.status,
          });
          userService
            .recordRecentSelection({
              companyName: st.companyName,
              sectorName: st.sectorName || 'Custom',
              websiteId: st.websiteId || null,
            })
            .catch(() => {});
        } else if (mode === 'saved' && id) {
          const found = allSaved.find((s) => s._id === id);
          if (!found) {
            throw new Error('Saved website not found or you do not have permission to view it.');
          }
          setTarget({
            companyName: found.companyName,
            sectorName: found.sectorId?.sectorName || 'Saved',
            websiteUrl: found.websiteUrl,
            knowledgeBaseId: found.knowledgeBaseId?._id || found.knowledgeBaseId,
            knowledgeBaseStatus: found.knowledgeBaseId?.status || 'empty',
          });
          userService
            .recordRecentSelection({
              companyName: found.companyName,
              sectorName: found.sectorId?.sectorName || 'Saved',
              savedWebsiteId: found._id,
            })
            .catch(() => {});
        } else if (mode === 'catalogue' && id) {
          const { website } = await catalogueService.getWebsite(id);
          if (!website.hasVerifiedSharedKB) {
            throw new Error(
              `${website.companyName} does not yet have a verified shared knowledge base. Please return to the sector page to load its policy URL or upload a PDF.`
            );
          }
          setTarget({
            companyName: website.companyName,
            sectorName: website.sectorId?.sectorName || 'Catalogue',
            websiteUrl: website.officialWebsiteUrl,
            knowledgeBaseId: website.sharedKnowledgeBaseId._id,
            knowledgeBaseStatus: website.sharedKnowledgeBaseId.status,
          });
          userService
            .recordRecentSelection({
              companyName: website.companyName,
              sectorName: website.sectorId?.sectorName || 'Catalogue',
              websiteId: website._id,
            })
            .catch(() => {});
        } else {
          throw new Error('No company or knowledge base selected.');
        }
      } catch (err) {
        if (active) setError(getErrorMessage(err, 'Could not load chat session.'));
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    return () => {
      active = false;
    };
  }, [mode, id, location.state]);

  return (
    <AppShell
      title={target?.companyName || 'Personal Support Chat'}
      subtitle={target ? `${target.sectorName} · Grounded RAG Policy Assistant` : 'Loading...'}
      actions={
        <Link to="/personal/sectors" className="btn btn-secondary btn-sm">
          <RefreshCw size={14} /> Change Company
        </Link>
      }
    >
      {error && (
        <div className="mb-4">
          <ErrorBanner message={error} />
          <div className="mt-3">
            <Link to="/personal/sectors" className="btn btn-primary btn-sm">
              <ArrowLeft size={14} /> Browse Companies
            </Link>
          </div>
        </div>
      )}

      {loading ? (
        <div className="card" style={{ height: 480 }}>
          <Skeleton height={48} style={{ marginBottom: 20 }} />
          <Skeleton height={180} style={{ marginBottom: 16 }} />
          <Skeleton height={50} />
        </div>
      ) : target ? (
        <ChatWorkspace
          title={target.companyName}
          subtitle={`${target.sectorName} · Verified RAG Sources`}
          companyName={target.companyName}
          knowledgeBaseId={target.knowledgeBaseId}
          knowledgeBaseStatus={target.knowledgeBaseStatus}
          initialLanguage={profile?.preferredLanguage || 'English'}
          suggestedQuestions={SUGGESTED_PERSONAL_QUESTIONS}
          sidebarExtra={
            <>
              <div
                style={{
                  background: 'var(--white)',
                  border: '1px solid var(--border)',
                  borderRadius: 12,
                  padding: 14,
                }}
              >
                <div className="text-xs font-semibold text-muted">Selected Sector</div>
                <div className="font-semibold text-sm mt-1">{target.sectorName}</div>
                <div className="text-xs font-semibold text-muted mt-3">Selected Company</div>
                <div className="font-semibold text-sm mt-1">{target.companyName}</div>
                {target.websiteUrl && (
                  <a
                    href={target.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs flex items-center gap-1 mt-2"
                    style={{ color: 'var(--indigo-600)' }}
                  >
                    Visit official site <ExternalLink size={11} />
                  </a>
                )}
              </div>

              <div className="flex flex-col gap-2" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <Link to="/personal/sectors" className="btn btn-secondary btn-sm w-full">
                  <RefreshCw size={13} /> Change Company
                </Link>
                <Link to="/dashboard" className="btn btn-ghost btn-sm w-full">
                  <LayoutDashboard size={13} /> Return to Dashboard
                </Link>
              </div>

              {savedList.length > 0 && (
                <div>
                  <div className="text-xs font-semibold text-muted flex items-center gap-1 mb-2">
                    <Bookmark size={12} /> Saved Websites
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {savedList.slice(0, 6).map((site) => (
                      <Link
                        key={site._id}
                        to={`/personal/chat/saved/${site._id}`}
                        className="text-xs font-medium"
                        style={{
                          padding: '7px 10px',
                          borderRadius: 8,
                          background:
                            mode === 'saved' && id === site._id ? 'var(--indigo-50)' : 'transparent',
                          color:
                            mode === 'saved' && id === site._id
                              ? 'var(--indigo-700)'
                              : 'var(--text-secondary)',
                          border:
                            mode === 'saved' && id === site._id
                              ? '1px solid var(--indigo-100)'
                              : '1px solid transparent',
                        }}
                      >
                        {site.companyName}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </>
          }
        />
      ) : null}
    </AppShell>
  );
}
