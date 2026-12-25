import { Link } from 'react-router-dom';
import { Logo } from '../common/Logo';

export function Footer() {
  return (
    <footer
      style={{
        background: 'var(--navy-950)',
        color: '#94a3b8',
        borderTop: '1px solid rgba(255,255,255,0.08)',
        padding: '48px 0 32px',
      }}
    >
      <div className="container">
        <div
          className="flex flex-wrap justify-between gap-6"
          style={{ paddingBottom: 32, borderBottom: '1px solid rgba(255,255,255,0.08)' }}
        >
          <div style={{ maxWidth: 340 }}>
            <Logo light size="md" />
            <p className="text-sm" style={{ marginTop: 12, lineHeight: 1.65 }}>
              Multilingual RAG-powered customer support built for transparent citations, strict tenant
              isolation, and zero hallucinations.
            </p>
          </div>
          <div className="flex flex-wrap gap-6" style={{ alignItems: 'center' }}>
            <Link to="/about" className="text-sm" style={{ color: '#cbd5e1' }}>
              About
            </Link>
            <Link to="/contact" className="text-sm" style={{ color: '#cbd5e1' }}>
              Contact
            </Link>
            <Link to="/privacy" className="text-sm" style={{ color: '#cbd5e1' }}>
              Privacy Policy
            </Link>
            <Link to="/terms" className="text-sm" style={{ color: '#cbd5e1' }}>
              Terms
            </Link>
          </div>
        </div>
        <div
          className="flex flex-wrap justify-between gap-3 text-xs"
          style={{ paddingTop: 20, color: '#64748b' }}
        >
          <span>© {new Date().getFullYear()} OmniAI. All rights reserved.</span>
          <span>Powered by Google Gemini, LangChain &amp; Persistent Vector Search.</span>
        </div>
      </div>
    </footer>
  );
}
