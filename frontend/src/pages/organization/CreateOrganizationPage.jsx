import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Building2, Loader2, Upload } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { INDUSTRIES, SUPPORTED_LANGUAGES } from '../../config/constants';
import { organizationService } from '../../services';
import { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';

export default function CreateOrganizationPage() {
  const [organizationName, setOrganizationName] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [industry, setIndustry] = useState(INDUSTRIES[0]);
  const [description, setDescription] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState('English');
  const [logo, setLogo] = useState('');
  const [saveKnowledgeBase, setSaveKnowledgeBase] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const navigate = useNavigate();
  const toast = useToast();

  const handleLogoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 300 * 1024) {
      setError('Logo image must be smaller than 300 KB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setLogo(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (organizationName.trim().length < 2) {
      setError('Organization name must be at least 2 characters.');
      return;
    }
    setSubmitting(true);
    try {
      const data = await organizationService.create({
        organizationName: organizationName.trim(),
        websiteUrl: websiteUrl.trim(),
        industry,
        description: description.trim(),
        preferredLanguage,
        logo,
        saveKnowledgeBase,
      });
      toast.success(`Created workspace for "${organizationName.trim()}"!`);
      navigate(`/organizations/${data.organization._id}`, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Could not create organization workspace.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell
      title="Create Organization AI Agent"
      subtitle="Set up an isolated workspace for your company's knowledge base and support agent"
      actions={
        <Link to="/organizations" className="btn btn-secondary btn-sm">
          <ArrowLeft size={14} /> Back to Workspaces
        </Link>
      }
    >
      <div className="card" style={{ maxWidth: 740 }}>
        {error && (
          <div className="alert alert-error mb-4" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="grid-2">
            <div className="field">
              <label className="field-label" htmlFor="org-name">
                Organization Name *
              </label>
              <input
                id="org-name"
                type="text"
                className="input"
                placeholder="e.g., Acme Commerce"
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="org-industry">
                Industry *
              </label>
              <select
                id="org-industry"
                className="select"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
              >
                {INDUSTRIES.map((ind) => (
                  <option key={ind} value={ind}>
                    {ind}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid-2">
            <div className="field">
              <label className="field-label" htmlFor="org-url">
                Organization Website URL (optional)
              </label>
              <input
                id="org-url"
                type="url"
                className="input"
                placeholder="https://www.yourcompany.com"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="org-lang">
                Preferred Response Language
              </label>
              <select
                id="org-lang"
                className="select"
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value)}
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="org-desc">
              Organization Description
            </label>
            <textarea
              id="org-desc"
              rows={3}
              className="textarea"
              placeholder="Briefly describe your products, services, and customer support scope..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="field">
            <label className="field-label" htmlFor="org-logo">
              Optional Logo Upload (PNG / JPG / WebP, max 300 KB)
            </label>
            <div className="flex items-center gap-4">
              {logo && (
                <img
                  src={logo}
                  alt="Preview"
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 10,
                    objectFit: 'cover',
                    border: '1px solid var(--border)',
                  }}
                />
              )}
              <label className="btn btn-secondary btn-sm" htmlFor="org-logo" style={{ cursor: 'pointer' }}>
                <Upload size={14} /> {logo ? 'Change Logo' : 'Upload Logo'}
              </label>
              <input
                id="org-logo"
                type="file"
                accept=".png,.jpg,.jpeg,.webp"
                onChange={handleLogoChange}
                style={{ display: 'none' }}
              />
            </div>
          </div>

          {/* Save vs Temporary Consent Option */}
          <div
            style={{
              padding: 16,
              borderRadius: 12,
              background: 'var(--indigo-50)',
              border: '1px solid var(--indigo-100)',
            }}
          >
            <div className="font-semibold text-sm mb-2">
              Would you like to save this knowledge base for future use?
            </div>
            <div className="flex flex-wrap gap-4 text-sm">
              <label className="flex items-center gap-2" style={{ cursor: 'pointer' }}>
                <input
                  type="radio"
                  name="saveKb"
                  checked={saveKnowledgeBase === true}
                  onChange={() => setSaveKnowledgeBase(true)}
                />
                <span>
                  <strong>Yes, save permanently</strong> (persistent documents &amp; vectors)
                </span>
              </label>
              <label className="flex items-center gap-2" style={{ cursor: 'pointer' }}>
                <input
                  type="radio"
                  name="saveKb"
                  checked={saveKnowledgeBase === false}
                  onChange={() => setSaveKnowledgeBase(false)}
                />
                <span>
                  <strong>No, temporary processing</strong> (auto-deleted per retention policy)
                </span>
              </label>
            </div>
          </div>

          <div className="flex justify-between gap-3 pt-2">
            <Link to="/organizations" className="btn btn-secondary">
              Cancel
            </Link>
            <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 size={17} className="spin" /> Creating workspace...
                </>
              ) : (
                <>
                  <Building2 size={17} /> Create Workspace
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
