import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Plus, ArrowRight, ExternalLink, Database, Globe2 } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { EmptyState, ErrorBanner, Skeleton, StatusBadge } from '../../components/common/UIState';
import { organizationService } from '../../services';
import { getErrorMessage } from '../../services/api';

export default function OrganizationsPage() {
  const [organizations, setOrganizations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOrgs = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await organizationService.list();
      setOrganizations(data.organizations || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load your organization workspaces.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrgs();
  }, []);

  return (
    <AppShell
      title="Organization Workspaces"
      subtitle="Build, configure, and test dedicated AI customer-support agents"
      actions={
        <Link to="/organizations/new" className="btn btn-primary btn-sm">
          <Plus size={15} /> Create Organization Agent
        </Link>
      }
    >
      {error && (
        <div className="mb-4">
          <ErrorBanner message={error} onRetry={loadOrgs} />
        </div>
      )}

      {loading ? (
        <div className="grid-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="card">
              <Skeleton height={48} width={48} style={{ marginBottom: 14 }} />
              <Skeleton height={22} width="65%" style={{ marginBottom: 8 }} />
              <Skeleton height={42} />
            </div>
          ))}
        </div>
      ) : organizations.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No organization workspaces yet"
          description="Create an organization workspace to ingest your company website, upload PDF/DOCX/TXT policy docs, add FAQs, and test your grounded AI agent."
          action={
            <Link to="/organizations/new" className="btn btn-primary">
              <Plus size={16} /> Create Organization Agent
            </Link>
          }
        />
      ) : (
        <div className="grid-3">
          {organizations.map((org) => (
            <Link
              key={org._id}
              to={`/organizations/${org._id}`}
              className="card card-interactive"
              style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 18 }}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-4">
                  {org.logo ? (
                    <img
                      src={org.logo}
                      alt={org.organizationName}
                      style={{
                        width: 46,
                        height: 46,
                        borderRadius: 10,
                        objectFit: 'cover',
                        border: '1px solid var(--border)',
                      }}
                    />
                  ) : (
                    <div className="company-avatar" style={{ width: 46, height: 46 }}>
                      {org.organizationName.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <StatusBadge status={org.knowledgeBaseId?.status} />
                </div>

                <h2 style={{ fontSize: '1.12rem', fontWeight: 700 }}>{org.organizationName}</h2>
                <p className="text-xs text-muted mt-1">{org.industry}</p>
                {org.description && (
                  <p className="text-sm text-secondary mt-2" style={{ lineHeight: 1.55 }}>
                    {org.description.length > 110 ? `${org.description.slice(0, 107)}...` : org.description}
                  </p>
                )}

                <div className="flex flex-wrap gap-2 mt-3">
                  <span className="badge badge-neutral">
                    <Globe2 size={11} /> {org.preferredLanguage}
                  </span>
                  <span className="badge badge-indigo">
                    <Database size={11} /> {org.knowledgeBaseId?.totalChunks || 0} chunks
                  </span>
                  {org.knowledgeBaseId?.isTemporary && (
                    <span className="badge badge-warning">Temporary</span>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between text-sm font-semibold" style={{ color: 'var(--indigo-600)' }}>
                <span className="flex items-center gap-1">
                  Manage workspace <ArrowRight size={15} />
                </span>
                {org.websiteUrl && <ExternalLink size={13} color="var(--text-muted)" />}
              </div>
            </Link>
          ))}
        </div>
      )}
    </AppShell>
  );
}
