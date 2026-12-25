import { useState } from 'react';
import { Globe, Loader2, CheckCircle2, Bookmark, Zap } from 'lucide-react';
import { Modal } from '../common/Modal';
import { knowledgeBaseService, savedWebsiteService } from '../../services';
import { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';

export function AddWebsiteModal({ open, onClose, sectors = [], defaultSectorId = '', onReady }) {
  const [url, setUrl] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [sectorId, setSectorId] = useState(defaultSectorId || sectors[0]?._id || '');
  const [step, setStep] = useState('form'); // form | processing | confirm | saving
  const [error, setError] = useState('');
  const [ingested, setIngested] = useState(null);
  const toast = useToast();

  const selectedSector = sectors.find((s) => s._id === (sectorId || defaultSectorId)) || sectors[0];

  const resetAndClose = () => {
    setUrl('');
    setDisplayName('');
    setError('');
    setStep('form');
    setIngested(null);
    onClose();
  };

  const handleIngest = async (e) => {
    e.preventDefault();
    setError('');
    if (!url.trim()) {
      setError('Please enter a valid public website URL.');
      return;
    }
    const targetSectorId = sectorId || defaultSectorId || sectors[0]?._id;
    if (!targetSectorId) {
      setError('Please choose a sector.');
      return;
    }

    setStep('processing');
    try {
      const result = await knowledgeBaseService.ingestUrl({
        url: url.trim(),
        displayName: displayName.trim() || undefined,
        sectorId: targetSectorId,
        isTemporary: true,
      });

      setIngested({
        ...result,
        sectorId: targetSectorId,
        sectorName: sectors.find((s) => s._id === targetSectorId)?.sectorName || 'Selected Sector',
        displayName: displayName.trim() || result.normalizedDomain,
      });
      setStep('confirm');
    } catch (err) {
      setError(getErrorMessage(err, 'Could not retrieve or process policy pages from this URL.'));
      setStep('form');
    }
  };

  const handleSave = async () => {
    if (!ingested) return;
    setStep('saving');
    setError('');
    try {
      const data = await savedWebsiteService.create({
        companyName: ingested.displayName,
        websiteUrl: ingested.normalizedUrl,
        sectorId: ingested.sectorId,
        knowledgeBaseId: ingested.knowledgeBase._id,
      });
      toast.success(`Saved "${ingested.displayName}" under ${ingested.sectorName}!`);
      const saved = data.savedWebsite;
      resetAndClose();
      if (onReady) onReady({ mode: 'saved', savedWebsite: saved, knowledgeBase: ingested.knowledgeBase });
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save website to your catalogue.'));
      setStep('confirm');
    }
  };

  const handleUseTemporary = () => {
    if (!ingested) return;
    toast.info('Using this website temporarily for your current session.');
    const payload = {
      mode: 'temp',
      companyName: ingested.displayName,
      sectorName: ingested.sectorName,
      websiteUrl: ingested.normalizedUrl,
      knowledgeBase: ingested.knowledgeBase,
    };
    resetAndClose();
    if (onReady) onReady(payload);
  };

  return (
    <Modal
      open={open}
      onClose={step === 'processing' || step === 'saving' ? undefined : resetAndClose}
      title={step === 'confirm' ? 'Website Ready!' : 'Add Your Own Website'}
      subtitle={
        step === 'confirm'
          ? `Indexed ${ingested?.ingestionSummary?.pagesProcessed || 1} page(s) and ${
              ingested?.ingestionSummary?.chunksCreated || 0
            } chunks.`
          : 'Retrieve permitted public policy, FAQ, refund, shipping, and terms pages.'
      }
      footer={
        step === 'form' ? (
          <>
            <button type="button" className="btn btn-secondary" onClick={resetAndClose}>
              Cancel
            </button>
            <button type="submit" form="add-website-form" className="btn btn-primary">
              <Globe size={16} /> Retrieve &amp; Process
            </button>
          </>
        ) : step === 'confirm' ? (
          <>
            <button type="button" className="btn btn-secondary" onClick={handleUseTemporary}>
              <Zap size={15} /> Use Only for Now
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleSave}
              disabled={ingested?.alreadySaved}
            >
              <Bookmark size={15} /> {ingested?.alreadySaved ? 'Already Saved' : 'Save Website'}
            </button>
          </>
        ) : null
      }
    >
      {error && (
        <div className="alert alert-error mb-4" role="alert">
          {error}
        </div>
      )}

      {step === 'form' && (
        <form id="add-website-form" onSubmit={handleIngest} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="field">
            <label className="field-label" htmlFor="custom-url">
              Website URL *
            </label>
            <input
              id="custom-url"
              type="url"
              className="input"
              placeholder="https://www.myntra.com"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              required
            />
            <span className="field-hint">
              Only public HTTP/HTTPS websites are permitted. Robots.txt and SSRF protections are enforced.
            </span>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="custom-name">
              Display Name (optional)
            </label>
            <input
              id="custom-name"
              type="text"
              className="input"
              placeholder="e.g., Myntra"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
          </div>

          <div className="field">
            <label className="field-label" htmlFor="custom-sector">
              Sector *
            </label>
            <select
              id="custom-sector"
              className="select"
              value={sectorId || defaultSectorId || sectors[0]?._id || ''}
              onChange={(e) => setSectorId(e.target.value)}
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
      )}

      {(step === 'processing' || step === 'saving') && (
        <div style={{ textAlign: 'center', padding: '26px 8px' }}>
          <Loader2 size={36} className="spin" style={{ color: 'var(--indigo-600)', margin: '0 auto 14px' }} />
          <h4 style={{ fontWeight: 700, marginBottom: 6 }}>
            {step === 'saving' ? 'Saving website to your catalogue...' : 'Processing website policies...'}
          </h4>
          <p className="text-sm text-muted">
            Validating URL security, checking robots.txt, extracting policy content, chunking, and
            generating Gemini embeddings.
          </p>
          <div className="progress-track mt-4">
            <div className="progress-fill" style={{ width: step === 'saving' ? '92%' : '68%' }} />
          </div>
        </div>
      )}

      {step === 'confirm' && ingested && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="alert alert-success">
            <CheckCircle2 size={19} style={{ flexShrink: 0 }} />
            <div>
              <strong>{ingested.displayName}</strong> is ready for RAG queries! (
              {ingested.ingestionSummary?.pagesProcessed || 1} page(s),{' '}
              {ingested.ingestionSummary?.chunksCreated || 0} chunks indexed)
            </div>
          </div>

          {ingested.ingestionSummary?.warnings?.length > 0 && (
            <div className="alert alert-warning text-xs">
              {ingested.ingestionSummary.warnings.join(' ')}
            </div>
          )}

          <p className="text-sm text-secondary" style={{ fontWeight: 500, lineHeight: 1.6 }}>
            Would you like to save this website under your{' '}
            <strong>{selectedSector?.sectorName || ingested.sectorName}</strong> sector for future
            use?
          </p>

          <p className="text-xs text-muted">
            If you choose <strong>Use Only for Now</strong>, temporary embeddings and files are
            automatically cleaned up according to the retention policy.
          </p>
        </div>
      )}
    </Modal>
  );
}
