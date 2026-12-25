import { useRef, useState } from 'react';
import { Upload, FileText, Loader2, AlertCircle } from 'lucide-react';
import { knowledgeBaseService } from '../../services';
import { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';

const ALLOWED_EXT = ['.pdf', '.docx', '.txt', '.md'];
const MAX_MB = 10;

export function FileDropzone({ knowledgeBaseId, organizationId, onUploaded }) {
  const inputRef = useRef(null);
  const [dragover, setDragover] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [currentFile, setCurrentFile] = useState('');
  const toast = useToast();

  const validateAndUpload = async (file) => {
    setError('');
    if (!file) return;

    const lower = file.name.toLowerCase();
    if (!ALLOWED_EXT.some((ext) => lower.endsWith(ext))) {
      setError(`Unsupported file type "${file.name}". Allowed: PDF, DOCX, TXT, MD.`);
      return;
    }
    if (file.size === 0) {
      setError('The selected file is empty.');
      return;
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      setError(`File exceeds the ${MAX_MB} MB upload limit.`);
      return;
    }

    setUploading(true);
    setCurrentFile(file.name);
    setProgress(10);

    try {
      const formData = new FormData();
      formData.append('file', file);
      if (knowledgeBaseId) formData.append('knowledgeBaseId', knowledgeBaseId);
      if (organizationId) formData.append('organizationId', organizationId);
      formData.append('isTemporary', 'false');

      const result = await knowledgeBaseService.uploadDocument(formData, (evt) => {
        if (evt.total) {
          const pct = Math.min(85, Math.round((evt.loaded / evt.total) * 75) + 10);
          setProgress(pct);
        }
      });

      setProgress(100);
      toast.success(
        `Indexed "${file.name}" (${result.ingestionSummary?.chunksCreated || 0} chunks).`
      );
      if (onUploaded) onUploaded(result);
    } catch (err) {
      setError(getErrorMessage(err, `Failed to process "${file.name}".`));
    } finally {
      setUploading(false);
      setCurrentFile('');
      setProgress(0);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div>
      <div
        className={`dropzone ${dragover ? 'dragover' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragover(true);
        }}
        onDragLeave={() => setDragover(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragover(false);
          const file = e.dataTransfer.files?.[0];
          validateAndUpload(file);
        }}
        onClick={() => !uploading && inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            if (!uploading) inputRef.current?.click();
          }
        }}
        aria-label="Upload policy document"
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.docx,.txt,.md"
          style={{ display: 'none' }}
          onChange={(e) => validateAndUpload(e.target.files?.[0])}
        />

        {uploading ? (
          <div style={{ maxWidth: 360, margin: '0 auto' }}>
            <Loader2 size={30} className="spin" style={{ color: 'var(--indigo-600)', margin: '0 auto 10px' }} />
            <div className="font-semibold text-sm">Uploading &amp; indexing {currentFile}...</div>
            <p className="text-xs text-muted mt-1">Extracting text, chunking, and generating embeddings</p>
            <div className="progress-track mt-3">
              <div className="progress-fill" style={{ width: `${progress}%` }} />
            </div>
          </div>
        ) : (
          <>
            <div className="icon-tile" style={{ margin: '0 auto 12px', width: 52, height: 52 }}>
              <Upload size={24} />
            </div>
            <div className="font-semibold">Drag &amp; drop a policy document, or click to browse</div>
            <p className="text-xs text-muted mt-1">
              Supports PDF, DOCX, TXT, and MD up to {MAX_MB} MB each. Password-protected or empty PDFs are detected automatically.
            </p>
            <div className="flex items-center justify-center gap-2 mt-3" style={{ justifyContent: 'center' }}>
              <span className="badge badge-neutral">
                <FileText size={11} /> PDF
              </span>
              <span className="badge badge-neutral">DOCX</span>
              <span className="badge badge-neutral">TXT</span>
            </div>
          </>
        )}
      </div>

      {error && (
        <div className="alert alert-error mt-3 text-sm" role="alert">
          <AlertCircle size={17} style={{ flexShrink: 0 }} />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
