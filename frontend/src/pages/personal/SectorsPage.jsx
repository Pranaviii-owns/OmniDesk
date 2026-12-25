import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  Landmark,
  GraduationCap,
  Plane,
  HeartPulse,
  Radio,
  Cpu,
  Globe,
  Plus,
  ArrowRight,
  Bookmark,
} from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { ErrorBanner, Skeleton } from '../../components/common/UIState';
import { AddWebsiteModal } from '../../components/personal/AddWebsiteModal';
import { catalogueService } from '../../services';
import { getErrorMessage } from '../../services/api';

const ICON_MAP = {
  ShoppingBag,
  Landmark,
  GraduationCap,
  Plane,
  HeartPulse,
  Radio,
  Cpu,
  Globe,
};

export default function SectorsPage() {
  const [sectors, setSectors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const navigate = useNavigate();

  const loadSectors = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await catalogueService.getSectors();
      setSectors(data.sectors || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load sectors from the server.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSectors();
  }, []);

  const handleCustomReady = (payload) => {
    if (payload.mode === 'saved') {
      navigate(`/personal/chat/saved/${payload.savedWebsite._id}`);
    } else {
      navigate('/personal/chat/session', { state: payload });
    }
  };

  return (
    <AppShell
      title="Personal Customer Support"
      subtitle="Select a sector to explore companies or add your own custom website"
      actions={
        <div className="flex items-center gap-2">
          <Link to="/personal/saved" className="btn btn-secondary btn-sm">
            <Bookmark size={15} /> Saved Websites
          </Link>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setAddOpen(true)}
            disabled={sectors.length === 0}
          >
            <Plus size={15} /> Add Your Own Website
          </button>
        </div>
      }
    >
      {error && (
        <div className="mb-4">
          <ErrorBanner message={error} onRetry={loadSectors} />
        </div>
      )}

      {loading ? (
        <div className="grid-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="card">
              <Skeleton height={44} width={44} style={{ marginBottom: 14 }} />
              <Skeleton height={22} width="60%" style={{ marginBottom: 8 }} />
              <Skeleton height={42} />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid-3">
          {sectors.map((sector) => {
            const Icon = ICON_MAP[sector.icon] || Globe;
            return (
              <Link
                key={sector._id}
                to={`/personal/sectors/${sector._id}`}
                className="card card-interactive"
                style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 18 }}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="icon-tile">
                      <Icon size={22} />
                    </div>
                    <span className="badge badge-indigo">
                      {sector.availableWebsitesCount}{' '}
                      {sector.availableWebsitesCount === 1 ? 'website' : 'websites'}
                    </span>
                  </div>
                  <h2 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: 6 }}>
                    {sector.sectorName}
                  </h2>
                  <p className="text-sm text-secondary" style={{ lineHeight: 1.6 }}>
                    {sector.description}
                  </p>
                </div>

                <div className="flex items-center justify-between text-sm font-semibold" style={{ color: 'var(--indigo-600)' }}>
                  <span>
                    {sector.savedCount > 0 ? `${sector.savedCount} saved · ` : ''}
                    Browse sector
                  </span>
                  <ArrowRight size={16} />
                </div>
              </Link>
            );
          })}
        </div>
      )}

      <AddWebsiteModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        sectors={sectors}
        onReady={handleCustomReady}
      />
    </AppShell>
  );
}
