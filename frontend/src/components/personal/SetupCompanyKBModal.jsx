import { useState } from 'react';
import { Globe, Upload, Loader2, ExternalLink } from 'lucide-react';
import { Modal } from '../common/Modal';
import { knowledgeBaseService } from '../../services';
import { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';

/**
 * Shown when a predefined company does not yet have a verified shared KB.
 * Lets the user ingest an official policy URL or upload a policy PDF/DOCX/TXT document.
 */
export function SetupCompanyKBModal({ open, onClose, company, sectorName, onReady }) {
  const [tab, setTab] = useState('url'); // url | file
  const [url, setUrl] = useState(company?.verifiedPolicySources?.[0]?.url || company?.officialWebsiteUrl || '');
  const [file, setFile] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const toast = useToast();

  if (!company) return null;

  const handleIngestUrl = async (e) => {
    e.preventDefault();
    setError('');
    if (!url.trim()) {
      setError('Please enter an official policy URL.');
      return;
    }
    setProcessing(true);
    try {
      const result = await knowledgeBaseService.ingestUrl({
        url: url.trim(),
        displayName: company.companyName,
        sectorId: company.sectorId?._id || company.sectorId,
        isTemporary: true,
      });
      toast.success(`Processed ${result.ingestionSummary?.pagesProcessed || 1} policy page(s) for ${company.companyName}!`);
      onReady({
        companyName: company.companyName,
        sectorName: sectorName || company.sectorId?.sectorName || '',
        websiteId: company._id,
        websiteUrl: result.normalizedUrl,
        knowledgeBase: result.knowledgeBase,
      });
    } catch (err) {
      setError(getErrorMessage(err, 'Could not fetch this policy URL. Try uploading a PDF/TXT document instead.'));
    } finally {
      setProcessing(false);
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    setError('');
    if (!file) {
      setError('Please choose a PDF, DOCX, or TXT file.');
      return;
    }
    setProcessing(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('displayName', `${company.companyName} — ${file.name}`);
      formData.append('isTemporary', 'true');
      const result = await knowledgeBaseService.uploadDocument(formData);
      toast.success(`Processed "${file.name}" for ${company.companyName}!`);
      onReady({
        companyName: company.companyName,
        sectorName: sectorName || company.sectorId?.sectorName || '',
        websiteId: company._id,
        websiteUrl: company.officialWebsiteUrl,
        knowledgeBase: result.knowledgeBase,
      });
    } catch (err) {
      setError(getErrorMessage(err, 'Document processing failed.'));
    } finally {
      setProcessing(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={processing ? undefined : onClose}
      title={`Set up ${company.companyName} Knowledge Base`}
      subtitle="No verified shared knowledge base is indexed yet. Provide an official policy URL or upload a policy document."
    >
      {error && (
        <div className="alert alert-error mb-4" role="alert">
          {error}
        </div>
      )}

      {company.verifiedPolicySources?.length > 0 && (
        <div className="mb-4">
          <div className="text-xs font-semibold text-muted mb-2">Verified Official Policy Sources</div>
          <div className="flex flex-wrap gap-2">
            {company.verifiedPolicySources.map((src) => (
              <button
                key={src.url}
                type="button"
                className="citation-chip"
                onClick={() => {
                  setTab('url');
                  setUrl(src.url);
                }}
              >
                <span>Use: {src.label}</span>
                <ExternalLink size={11} />
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="tabs" style={{ marginBottom: 16 }}>
        <button
          type="button"
          className={`tab-btn ${tab === 'url' ? 'active' : ''}`}
          onClick={() => setTab('url')}
        >
          <Globe size={15} /> Official Policy URL
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'file' ? 'active' : ''}`}
          onClick={() => setTab('file')}
        >
          <Upload size={15} /> Upload Policy Document
        </button>
      </div>

      {processing ? (
        <div style={{ textAlign: 'center', padding: '24px 8px' }}>
          <Loader2 size={32} className="spin" style={{ color: 'var(--indigo-600)', margin: '0 auto 12px' }} />
          <div className="font-semibold">Building knowledge base for {company.companyName}...</div>
          <p className="text-xs text-muted mt-1">
            Chatbot will open automatically once indexing succeeds.
          </p>
        </div>
      ) : tab === 'url' ? (
        <form onSubmit={handleIngestUrl} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="field">
            <label className="field-label" htmlFor="setup-url">
              Policy / Help URL
            </label>
            <input
              id="setup-url"
              type="url"
              className="input"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
              required
            />
          </div>
          <div className="flex justify-between gap-2 mt-2">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Process &amp; Open Chat
            </button>
          </div>
        </form>
      ) : (
        <form onSubmit={handleUpload} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="field">
            <label className="field-label" htmlFor="setup-file">
              Select PDF, DOCX, or TXT file (max 10 MB)
            </label>
            <input
              id="setup-file"
              type="file"
              accept=".pdf,.docx,.txt,.md"
              className="input"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              required
            />
          </div>
          <div className="flex justify-between gap-2 mt-2">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Upload &amp; Open Chat
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
