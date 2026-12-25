import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  Building2,
  Compass,
  Globe2,
  History,
  Settings,
  ExternalLink,
} from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { ErrorBanner, Skeleton, StatusBadge } from '../components/common/UIState';
import { useAuth } from '../context/AuthContext';
import { organizationService, savedWebsiteService } from '../services';
import { getErrorMessage } from '../services/api';

export default function DashboardPage() {
  const { profile, profileError, refreshProfile } = useAuth();
  const [savedWebsites, setSavedWebsites] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const [savedRes, orgRes] = await Promise.all([
        savedWebsiteService.list(),
        organizationService.list(),
      ]);
      setSavedWebsites(savedRes.savedWebsites || []);
      setOrganizations(orgRes.organizations || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load dashboard items.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
    refreshProfile();
  }, [refreshProfile]);

  const firstName = (profile?.fullName || 'there').split(' ')[0];
  const recentSelections = profile?.recentSelections || [];

  return (
    <AppShell
      title={`Welcome, ${firstName}`}
      subtitle={`Preferred response language: ${profile?.preferredLanguage || 'English'}`}
      actions={
        <Link to="/settings" className="btn btn-secondary btn-sm">
          <Settings size={15} /> Profile Settings
        </Link>
      }
    >
      {(profileError || error) && (
        <div className="mb-4">
          <ErrorBanner message={profileError || error} onRetry={loadDashboard} />
        </div>
      )}

      {/* Primary Option A & Option B Cards */}
      <div className="grid-2 mb-6">
        <div
          className="card card-interactive"
          style={{
            padding: 30,
            borderColor: 'var(--indigo-100)',
            background: 'linear-gradient(180deg, #f8faff 0%, #ffffff 100%)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="icon-tile" style={{ width: 52, height: 52 }}>
                <Compass size={26} />
              </div>
              <span className="badge badge-indigo">Option A · Personal</span>
            </div>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 700, marginBottom: 10 }}>
              Personal Customer Support
            </h2>
            <p className="text-secondary" style={{ lineHeight: 1.65 }}>
              Explore companies, understand their policies, and get instant answers from trusted
              information sources.
            </p>
          </div>
          <div className="mt-6">
            <Link to="/personal/sectors" className="btn btn-primary">
              Explore Companies <ArrowRight size={16} />
            </Link>
          </div>
        </div>

        <div
          className="card card-navy card-interactive"
          style={{
            padding: 30,
            background: 'linear-gradient(155deg, var(--navy-900) 0%, #1a2448 100%)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <div className="flex items-center justify-between mb-4">
              <div
                className="icon-tile"
                style={{
                  width: 52,
                  height: 52,
                  background: 'rgba(124,58,237,0.28)',
                  color: '#ddd6fe',
                }}
              >
                <Building2 size={26} />
              </div>
              <span
                className="badge"
                style={{
                  background: 'rgba(124,58,237,0.24)',
                  color: '#ddd6fe',
                  borderColor: 'rgba(196,181,253,0.32)',
                }}
              >
                Option B · Organization
              </span>
            </div>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 700, marginBottom: 10, color: '#fff' }}>
              Organization Customer Support
            </h2>
            <p style={{ color: '#cbd5e1', lineHeight: 1.65 }}>
              Build your own AI customer-support agent using your organization's website, policies,
              FAQs, and documents.
            </p>
          </div>
          <div className="mt-6">
            <Link to="/organizations/new" className="btn btn-outline-light">
              Create Organization Agent <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </div>

      {/* Saved Websites & Organizations */}
      <div className="grid-2 mb-6">
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Bookmark size={18} color="var(--indigo-600)" />
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Saved Websites</h3>
            </div>
            <Link to="/personal/saved" className="text-sm font-medium" style={{ color: 'var(--indigo-600)' }}>
              Manage all
            </Link>
          </div>

          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <Skeleton height={54} />
              <Skeleton height={54} />
            </div>
          ) : savedWebsites.length === 0 ? (
            <div className="text-sm text-muted" style={{ padding: '18px 0' }}>
              No saved custom websites yet. Explore a sector and add your own website to save it
              here for quick access.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {savedWebsites.slice(0, 4).map((site) => (
                <Link
                  key={site._id}
                  to={`/personal/chat/saved/${site._id}`}
                  className="flex items-center justify-between gap-3"
                  style={{
                    padding: '12px 14px',
                    borderRadius: 10,
                    border: '1px solid var(--border)',
                    background: 'var(--bg-page)',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div className="font-semibold text-sm">{site.companyName}</div>
                    <div className="text-xs text-muted" style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {site.sectorId?.sectorName || 'Custom'} · {site.normalizedDomain}
                    </div>
                  </div>
                  <StatusBadge status={site.knowledgeBaseId?.status} />
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Building2 size={18} color="var(--violet-600)" />
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Organization Workspaces</h3>
            </div>
            <Link to="/organizations" className="text-sm font-medium" style={{ color: 'var(--indigo-600)' }}>
              View all
            </Link>
          </div>

          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <Skeleton height={54} />
              <Skeleton height={54} />
            </div>
          ) : organizations.length === 0 ? (
            <div className="text-sm text-muted" style={{ padding: '18px 0' }}>
              No organization workspaces created yet. Create one to upload PDFs, crawl your docs,
              and test your AI support agent.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {organizations.slice(0, 4).map((org) => (
                <Link
                  key={org._id}
                  to={`/organizations/${org._id}`}
                  className="flex items-center justify-between gap-3"
                  style={{
                    padding: '12px 14px',
                    borderRadius: 10,
                    border: '1px solid var(--border)',
                    background: 'var(--bg-page)',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div className="font-semibold text-sm">{org.organizationName}</div>
                    <div className="text-xs text-muted">
                      {org.industry} · {org.preferredLanguage}
                    </div>
                  </div>
                  <StatusBadge status={org.knowledgeBaseId?.status} />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Company Selections (Metadata Only) & Language Banner */}
      <div className="grid-2">
        <div className="card">
          <div className="flex items-center gap-2 mb-3">
            <History size={18} color="var(--text-secondary)" />
            <h3 style={{ fontSize: '1.02rem', fontWeight: 700 }}>Recent Company Selections</h3>
            <span className="badge badge-neutral">Metadata Only</span>
          </div>
          {recentSelections.length === 0 ? (
            <p className="text-sm text-muted">
              Companies you open will appear here for convenience. Conversation content is never
              stored by default.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {recentSelections.map((item, idx) => (
                <Link
                  key={`${item.companyName}-${idx}`}
                  to={
                    item.savedWebsiteId
                      ? `/personal/chat/saved/${item.savedWebsiteId}`
                      : item.websiteId
                      ? `/personal/chat/catalogue/${item.websiteId}`
                      : '/personal/sectors'
                  }
                  className="citation-chip"
                >
                  <span>{item.companyName}</span>
                  {item.sectorName && (
                    <span className="text-xs" style={{ opacity: 0.75 }}>
                      ({item.sectorName})
                    </span>
                  )}
                  <ExternalLink size={11} />
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
          <div className="flex items-center gap-3">
            <div className="icon-tile icon-tile-violet">
              <Globe2 size={22} />
            </div>
            <div>
              <div className="font-semibold">Preferred Language</div>
              <div className="text-sm text-muted">
                Default chatbot reply language:{' '}
                <strong style={{ color: 'var(--text-primary)' }}>
                  {profile?.preferredLanguage || 'English'}
                </strong>
              </div>
            </div>
          </div>
          <Link to="/settings" className="btn btn-secondary btn-sm">
            Change
          </Link>
        </div>
      </div>
    </AppShell>
  );
}
