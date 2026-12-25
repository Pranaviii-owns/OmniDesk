import { useEffect, useRef, useState } from 'react';
import {
  Send,
  Loader2,
  ExternalLink,
  FileText,
  ThumbsUp,
  ThumbsDown,
  Globe2,
  ShieldCheck,
  AlertTriangle,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '../../config/constants';
import { chatService, feedbackService } from '../../services';
import { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { StatusBadge } from '../common/UIState';

export function ChatWorkspace({
  title,
  subtitle,
  knowledgeBaseId,
  knowledgeBaseStatus,
  organizationId,
  companyName,
  welcomeMessage,
  initialLanguage = 'English',
  suggestedQuestions = [],
  sidebarExtra,
  onLanguageChange,
}) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [language, setLanguage] = useState(initialLanguage);
  const [sending, setSending] = useState(false);
  const [feedbackMap, setFeedbackMap] = useState({});
  const messagesEndRef = useRef(null);
  const toast = useToast();

  useEffect(() => {
    setLanguage(initialLanguage || 'English');
  }, [initialLanguage]);

  // Reset temporary in-memory session context whenever target KB changes
  useEffect(() => {
    setMessages([]);
    setFeedbackMap({});
  }, [knowledgeBaseId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const handleLanguageSelect = (nextLang) => {
    setLanguage(nextLang);
    if (onLanguageChange) onLanguageChange(nextLang);
  };

  const sendMessage = async (rawText) => {
    const queryText = (rawText ?? input).trim();
    if (!queryText || sending || !knowledgeBaseId) return;

    const userMsg = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: queryText,
    };

    const historyForRequest = messages
      .filter((m) => m.role === 'user' || m.role === 'assistant')
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const data = await chatService.query({
        knowledgeBaseId,
        query: queryText,
        language,
        companyName,
        organizationId,
        conversationContext: historyForRequest,
      });

      const aiMsg = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        content: data.answer,
        foundInSources: data.foundInSources,
        confidence: data.confidence,
        sources: data.sources || [],
        warnings: data.warnings || [],
        clarificationNeeded: data.clarificationNeeded,
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      const errMsg = getErrorMessage(err, 'Could not get a response. Please try again.');
      setMessages((prev) => [
        ...prev,
        {
          id: `e_${Date.now()}`,
          role: 'error',
          content: errMsg,
        },
      ]);
      toast.error(errMsg);
    } finally {
      setSending(false);
    }
  };

  const handleFeedback = async (msg, rating) => {
    if (feedbackMap[msg.id]) return;
    try {
      const firstSource = msg.sources?.[0];
      await feedbackService.submit({
        knowledgeBaseId,
        sourceReference: firstSource?.source_url || firstSource?.source_name || '',
        rating,
      });
      setFeedbackMap((prev) => ({ ...prev, [msg.id]: rating }));
      toast.success('Feedback recorded. Thank you!');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not save feedback.'));
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const initials = (title || 'AI')
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="chat-layout">
      {/* Left Sidebar */}
      <aside className="chat-sidebar">
        {sidebarExtra}

        <div className="field">
          <label className="field-label flex items-center gap-1" htmlFor="chat-language">
            <Globe2 size={14} color="var(--indigo-600)" /> Response Language
          </label>
          <select
            id="chat-language"
            className="select"
            value={language}
            onChange={(e) => handleLanguageSelect(e.target.value)}
          >
            {SUPPORTED_LANGUAGES.map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-sm w-full"
          onClick={() => {
            setMessages([]);
            setFeedbackMap({});
          }}
        >
          <RotateCcw size={14} /> Clear Session Chat
        </button>

        <div
          className="text-xs text-muted"
          style={{
            marginTop: 'auto',
            padding: 12,
            borderRadius: 10,
            background: 'var(--white)',
            border: '1px solid var(--border)',
            lineHeight: 1.5,
          }}
        >
          <div className="flex items-center gap-1 font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>
            <ShieldCheck size={13} color="var(--success-700)" /> Session-Only Privacy
          </div>
          Messages are kept temporarily in memory for this session and discarded when you leave.
        </div>
      </aside>

      {/* Main Chat Panel */}
      <section className="chat-main">
        <div className="chat-header">
          <div className="flex items-center gap-3" style={{ minWidth: 0 }}>
            <div className="company-avatar">{initials}</div>
            <div style={{ minWidth: 0 }}>
              <div
                className="font-semibold"
                style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
              >
                {title}
              </div>
              <div className="text-xs text-muted">{subtitle}</div>
            </div>
          </div>
          <StatusBadge status={knowledgeBaseStatus} />
        </div>

        <div className="chat-messages">
          {/* Welcome card */}
          <div
            className="card"
            style={{
              background: 'var(--white)',
              borderColor: 'var(--indigo-100)',
              padding: 20,
              maxWidth: '86%',
            }}
          >
            <div className="flex items-center gap-2 mb-2" style={{ color: 'var(--indigo-600)' }}>
              <Sparkles size={16} />
              <span className="font-semibold text-sm">{title}</span>
            </div>
            <p className="text-sm text-secondary" style={{ lineHeight: 1.6 }}>
              {welcomeMessage ||
                `Ask any question about ${title}'s policies. Answers are grounded strictly in the verified knowledge base and returned in ${language}.`}
            </p>
            {suggestedQuestions.length > 0 && messages.length === 0 && (
              <div className="flex flex-wrap gap-2 mt-4">
                {suggestedQuestions.map((q) => (
                  <button
                    key={q}
                    type="button"
                    className="suggested-chip"
                    onClick={() => sendMessage(q)}
                    disabled={sending || knowledgeBaseStatus !== 'ready'}
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}
          </div>

          {messages.map((msg) => {
            if (msg.role === 'user') {
              return (
                <div key={msg.id} className="chat-bubble chat-bubble-user">
                  {msg.content}
                </div>
              );
            }

            if (msg.role === 'error') {
              return (
                <div
                  key={msg.id}
                  className="alert alert-error"
                  style={{ alignSelf: 'flex-start', maxWidth: '82%' }}
                >
                  <AlertTriangle size={17} style={{ flexShrink: 0 }} />
                  <span>{msg.content}</span>
                </div>
              );
            }

            const chosenRating = feedbackMap[msg.id];
            return (
              <div key={msg.id} className="chat-bubble chat-bubble-ai">
                <div>{msg.content}</div>

                {msg.warnings?.length > 0 && (
                  <div className="text-xs mt-2" style={{ color: 'var(--warning-700)' }}>
                    Note: {msg.warnings.join(' ')}
                  </div>
                )}

                {!msg.foundInSources && (
                  <div className="mt-2">
                    <span className="badge badge-warning">Not found in available sources</span>
                  </div>
                )}

                {msg.sources?.length > 0 && (
                  <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--border)' }}>
                    <div className="text-xs font-semibold text-muted mb-2">
                      Source Citations ({msg.sources.length})
                      {msg.confidence > 0 && ` · Confidence ${Math.round(msg.confidence * 100)}%`}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {msg.sources.map((src, idx) =>
                        src.source_url ? (
                          <a
                            key={`${msg.id}_s_${idx}`}
                            href={src.source_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="citation-chip"
                            title={src.excerpt}
                          >
                            <ExternalLink size={12} />
                            <span>
                              [Source {idx + 1}] {src.source_name}
                            </span>
                          </a>
                        ) : (
                          <span key={`${msg.id}_s_${idx}`} className="citation-chip" title={src.excerpt}>
                            <FileText size={12} />
                            <span>
                              [Source {idx + 1}] {src.source_name}
                              {src.page_number ? ` · p.${src.page_number}` : ''}
                            </span>
                          </span>
                        )
                      )}
                    </div>
                  </div>
                )}

                {/* Helpful / Not Helpful feedback */}
                <div className="flex items-center gap-2 mt-3">
                  <span className="text-xs text-muted">Helpful?</span>
                  <button
                    type="button"
                    className={`btn btn-sm ${chosenRating === 'helpful' ? 'btn-primary' : 'btn-ghost'}`}
                    style={{ padding: '4px 8px' }}
                    onClick={() => handleFeedback(msg, 'helpful')}
                    disabled={Boolean(chosenRating)}
                    aria-label="Mark response helpful"
                  >
                    <ThumbsUp size={13} />
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${chosenRating === 'not_helpful' ? 'btn-danger' : 'btn-ghost'}`}
                    style={{ padding: '4px 8px' }}
                    onClick={() => handleFeedback(msg, 'not_helpful')}
                    disabled={Boolean(chosenRating)}
                    aria-label="Mark response not helpful"
                  >
                    <ThumbsDown size={13} />
                  </button>
                </div>
              </div>
            );
          })}

          {sending && (
            <div className="chat-bubble chat-bubble-ai flex items-center gap-2 text-muted text-sm">
              <Loader2 size={16} className="spin" style={{ color: 'var(--indigo-600)' }} />
              <span>Searching verified sources &amp; composing answer in {language}...</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        <form
          className="chat-composer"
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
        >
          <textarea
            rows={1}
            className="textarea"
            style={{ resize: 'none', maxHeight: 120, minHeight: 44 }}
            placeholder={
              knowledgeBaseStatus === 'ready'
                ? `Ask a question in ${language} (e.g., What is the return policy?)...`
                : 'Knowledge base must finish processing before chatting...'
            }
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={sending || knowledgeBaseStatus !== 'ready'}
          />
          <button
            type="submit"
            className="btn btn-primary"
            style={{ height: 44, padding: '0 18px' }}
            disabled={sending || !input.trim() || knowledgeBaseStatus !== 'ready'}
            aria-label="Send message"
          >
            {sending ? <Loader2 size={17} className="spin" /> : <Send size={17} />}
          </button>
        </form>
      </section>
    </div>
  );
}
