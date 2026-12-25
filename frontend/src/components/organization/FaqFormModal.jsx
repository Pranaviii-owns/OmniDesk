import { useState } from 'react';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import { Modal } from '../common/Modal';
import { knowledgeBaseService } from '../../services';
import { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';

export function FaqFormModal({ open, onClose, knowledgeBaseId, onAdded }) {
  const [sourceName, setSourceName] = useState('Organization FAQ');
  const [items, setItems] = useState([{ question: '', answer: '', category: 'General' }]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const toast = useToast();

  const updateItem = (idx, field, value) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, [field]: value } : it)));
  };

  const addRow = () => {
    setItems((prev) => [...prev, { question: '', answer: '', category: 'General' }]);
  };

  const removeRow = (idx) => {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const validItems = items
      .map((i) => ({
        question: i.question.trim(),
        answer: i.answer.trim(),
        category: i.category.trim() || 'General',
      }))
      .filter((i) => i.question.length >= 2 && i.answer.length >= 2);

    if (validItems.length === 0) {
      setError('Please enter at least one complete FAQ question and answer.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await knowledgeBaseService.ingestFaq(knowledgeBaseId, {
        sourceName: sourceName.trim() || 'Organization FAQ',
        faqs: validItems,
      });
      toast.success(`Added and indexed ${validItems.length} FAQ item(s).`);
      setItems([{ question: '', answer: '', category: 'General' }]);
      onClose();
      if (onAdded) onAdded(result);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not index FAQ entries.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={submitting ? undefined : onClose}
      title="Add Manual FAQ Entries"
      subtitle="FAQs are embedded into your organization's isolated vector database."
      maxWidth={680}
      footer={
        <>
          <button type="button" className="btn btn-secondary" disabled={submitting} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="faq-form" className="btn btn-primary" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 size={15} className="spin" /> Indexing FAQs...
              </>
            ) : (
              'Save & Index FAQs'
            )}
          </button>
        </>
      }
    >
      {error && (
        <div className="alert alert-error mb-4" role="alert">
          {error}
        </div>
      )}

      <form id="faq-form" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="field">
          <label className="field-label" htmlFor="faq-source-name">
            FAQ Group Name
          </label>
          <input
            id="faq-source-name"
            type="text"
            className="input"
            value={sourceName}
            onChange={(e) => setSourceName(e.target.value)}
            placeholder="e.g., Billing & Refunds FAQ"
            required
          />
        </div>

        {items.map((item, idx) => (
          <div
            key={idx}
            style={{
              padding: 16,
              borderRadius: 12,
              background: 'var(--bg-page)',
              border: '1px solid var(--border)',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-muted">FAQ Entry #{idx + 1}</span>
              {items.length > 1 && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ color: 'var(--danger-600)', padding: '4px 8px' }}
                  onClick={() => removeRow(idx)}
                >
                  <Trash2 size={13} /> Remove
                </button>
              )}
            </div>
            <div className="field">
              <label className="field-label">Category</label>
              <input
                type="text"
                className="input"
                value={item.category}
                onChange={(e) => updateItem(idx, 'category', e.target.value)}
                placeholder="Returns / Billing / Shipping / General"
              />
            </div>
            <div className="field">
              <label className="field-label">Question *</label>
              <input
                type="text"
                className="input"
                value={item.question}
                onChange={(e) => updateItem(idx, 'question', e.target.value)}
                placeholder="e.g., How long does a refund take?"
                required
              />
            </div>
            <div className="field">
              <label className="field-label">Answer *</label>
              <textarea
                rows={3}
                className="textarea"
                value={item.answer}
                onChange={(e) => updateItem(idx, 'answer', e.target.value)}
                placeholder="Write the exact official policy answer..."
                required
              />
            </div>
          </div>
        ))}

        <button type="button" className="btn btn-secondary btn-sm" onClick={addRow} style={{ alignSelf: 'flex-start' }}>
          <Plus size={14} /> Add Another FAQ
        </button>
      </form>
    </Modal>
  );
}
