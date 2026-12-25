import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Compass,
  FileSearch,
  Globe2,
  Languages,
  Lock,
  ShieldCheck,
  Sparkles,
  Upload,
  CheckCircle2,
} from 'lucide-react';
import { PublicNavbar } from '../components/layout/PublicNavbar';
import { HeroChatVisual } from '../components/landing/HeroChatVisual';
import { Footer } from '../components/landing/Footer';

const FEATURES = [
  {
    icon: FileSearch,
    title: 'Grounded RAG Answers',
    description:
      'Every response is generated strictly from retrieved policy chunks using LangChain, persistent vector search, and Google Gemini.',
  },
  {
    icon: Languages,
    title: 'True Multilingual Support',
    description:
      'Ask questions in English, Hindi, Telugu, Tamil, Spanish, French, German, Arabic, Japanese, and more with localized grounded replies.',
  },
  {
    icon: ShieldCheck,
    title: 'Source Citations Included',
    description:
      'Verify every policy claim with clickable source URLs, document titles, page numbers, and relevance confidence indicators.',
  },
  {
    icon: Lock,
    title: 'Privacy by Design',
    description:
      'Strict user and organization isolation with Firebase Authentication. Conversations stay in session memory and are never saved by default.',
  },
  {
    icon: Upload,
    title: 'Flexible Knowledge Ingestion',
    description:
      'Ingest public policy URLs with SSRF & robots.txt protection, upload PDF/DOCX/TXT documents, or enter structured FAQ pairs.',
  },
  {
    icon: Sparkles,
    title: 'Consent-Based Persistence',
    description:
      'Choose whether to save custom websites or organization knowledge bases for future logins — or use them temporarily with auto-cleanup.',
  },
];

export default function LandingPage() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-page)' }}>
      <PublicNavbar />

      {/* Hero Section */}
      <section className="hero-section">
        <div className="container hero-grid">
          <div className="animate-fade-up">
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '6px 14px',
                borderRadius: 999,
                fontSize: '0.8rem',
                fontWeight: 600,
                color: '#c7d2fe',
                background: 'rgba(79,70,229,0.22)',
                border: '1px solid rgba(165,180,252,0.28)',
                marginBottom: 22,
              }}
            >
              <Sparkles size={14} /> Multilingual RAG Customer Support Platform
            </span>

            <h1 className="hero-title">
              Intelligent Support.{' '}
              <span className="hero-accent">Every Language. Every Organization.</span>
            </h1>

            <p
              style={{
                marginTop: 22,
                fontSize: '1.08rem',
                color: '#cbd5e1',
                maxWidth: 540,
                lineHeight: 1.7,
              }}
            >
              OmniAI delivers grounded, citation-backed customer support answers for individuals
              exploring company policies and organizations building AI support agents from their
              own URLs, PDFs, and FAQs.
            </p>

            <div className="flex flex-wrap gap-3" style={{ marginTop: 34 }}>
              <Link to="/register" className="btn btn-primary btn-lg">
                Get Started <ArrowRight size={18} />
              </Link>
              <Link to="/login" className="btn btn-outline-light btn-lg">
                Login
              </Link>
            </div>

            <div
              className="flex flex-wrap gap-6 text-sm"
              style={{ marginTop: 32, color: '#94a3b8' }}
            >
              <span className="flex items-center gap-2">
                <CheckCircle2 size={16} color="#818cf8" /> Zero fabricated policies
              </span>
              <span className="flex items-center gap-2">
                <CheckCircle2 size={16} color="#818cf8" /> Strict tenant isolation
              </span>
              <span className="flex items-center gap-2">
                <CheckCircle2 size={16} color="#818cf8" /> 15+ languages
              </span>
            </div>
          </div>

          <div className="animate-fade-up" style={{ animationDelay: '0.12s' }}>
            <HeroChatVisual />
          </div>
        </div>
      </section>

      {/* Feature Cards */}
      <section id="features" style={{ padding: '86px 0' }}>
        <div className="container">
          <div style={{ textAlign: 'center', maxWidth: 640, margin: '0 auto 52px' }}>
            <span className="badge badge-indigo">Platform Capabilities</span>
            <h2 style={{ fontSize: 'clamp(1.7rem, 3vw, 2.3rem)', marginTop: 14, color: 'var(--navy-900)' }}>
              Built for accuracy, privacy, and global reach
            </h2>
            <p className="text-secondary" style={{ marginTop: 12, fontSize: '1.02rem' }}>
              Every layer of OmniAI—from safe URL ingestion and vector retrieval to prompt-injection
              defense—is engineered for trustworthy customer support.
            </p>
          </div>

          <div className="grid-3">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div key={feat.title} className="card card-interactive">
                  <div className="icon-tile" style={{ marginBottom: 16 }}>
                    <Icon size={22} />
                  </div>
                  <h3 style={{ fontSize: '1.08rem', fontWeight: 700, marginBottom: 8 }}>
                    {feat.title}
                  </h3>
                  <p className="text-sm text-secondary" style={{ lineHeight: 1.65 }}>
                    {feat.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Personal vs Organization Modes */}
      <section
        id="modes"
        style={{
          padding: '86px 0',
          background: 'var(--white)',
          borderTop: '1px solid var(--border)',
          borderBottom: '1px solid var(--border)',
        }}
      >
        <div className="container">
          <div style={{ textAlign: 'center', maxWidth: 620, margin: '0 auto 48px' }}>
            <span className="badge badge-violet">Two Purpose-Built Modes</span>
            <h2 style={{ fontSize: 'clamp(1.7rem, 3vw, 2.3rem)', marginTop: 14, color: 'var(--navy-900)' }}>
              One platform for everyday customers and modern teams
            </h2>
          </div>

          <div className="grid-2">
            <div
              className="card"
              style={{
                padding: 34,
                borderColor: 'var(--indigo-100)',
                background: 'linear-gradient(180deg, #f8faff 0%, #ffffff 100%)',
              }}
            >
              <div className="icon-tile" style={{ width: 52, height: 52, marginBottom: 20 }}>
                <Compass size={26} />
              </div>
              <span className="badge badge-indigo">Personal Customer Support</span>
              <h3 style={{ fontSize: '1.45rem', marginTop: 12, marginBottom: 10 }}>
                Understand company policies in seconds
              </h3>
              <p className="text-secondary" style={{ marginBottom: 20, lineHeight: 1.65 }}>
                Explore predefined companies across E-commerce, Banking, Education, Travel, and more.
                Add custom publicly accessible websites, ingest official policy pages, and optionally
                save them to your personal catalogue.
              </p>
              <ul
                style={{
                  listStyle: 'none',
                  padding: 0,
                  margin: '0 0 24px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                {[
                  'Curated sector catalogue powered by the backend database',
                  'Custom URL ingestion with automatic Save or Use Only for Now',
                  'Instant multilingual Q&A on returns, refunds, and warranties',
                  'Zero persistent conversation history by default',
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2 text-sm text-secondary">
                    <CheckCircle2 size={16} color="#4f46e5" style={{ flexShrink: 0 }} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <Link to="/register" className="btn btn-primary">
                Explore Companies <ArrowRight size={16} />
              </Link>
            </div>

            <div
              className="card card-navy"
              style={{
                padding: 34,
                background: 'linear-gradient(160deg, var(--navy-900) 0%, #172042 100%)',
              }}
            >
              <div
                className="icon-tile"
                style={{
                  width: 52,
                  height: 52,
                  marginBottom: 20,
                  background: 'rgba(124,58,237,0.24)',
                  color: '#c4b5fd',
                }}
              >
                <Building2 size={26} />
              </div>
              <span
                className="badge"
                style={{
                  background: 'rgba(124,58,237,0.22)',
                  color: '#ddd6fe',
                  borderColor: 'rgba(196,181,253,0.3)',
                }}
              >
                Organization Customer Support
              </span>
              <h3 style={{ fontSize: '1.45rem', marginTop: 12, marginBottom: 10, color: '#fff' }}>
                Build your organization’s AI support agent
              </h3>
              <p style={{ marginBottom: 20, lineHeight: 1.65, color: '#cbd5e1' }}>
                Create an isolated organization workspace powered by your public website URLs,
                uploaded PDF/DOCX/TXT documents, and manual FAQs. Configure tone, language, and
                fallback rules, then test grounding directly.
              </p>
              <ul
                style={{
                  listStyle: 'none',
                  padding: 0,
                  margin: '0 0 24px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                {[
                  'Dedicated organization workspace & isolated vector collection',
                  'Multi-source ingestion: URLs, PDF/DOCX/TXT uploads & FAQs',
                  'Customizable agent name, welcome message, tone & fallback',
                  'Interactive “Test Your AI Agent” console with citations',
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2 text-sm" style={{ color: '#cbd5e1' }}>
                    <CheckCircle2 size={16} color="#a78bfa" style={{ flexShrink: 0 }} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <Link to="/register" className="btn btn-outline-light">
                Create Organization Agent <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Multilingual Section */}
      <section id="multilingual" style={{ padding: '86px 0' }}>
        <div className="container grid-2" style={{ alignItems: 'center', gap: 48 }}>
          <div>
            <span className="badge badge-indigo">Multilingual Intelligence</span>
            <h2 style={{ fontSize: 'clamp(1.65rem, 2.8vw, 2.2rem)', marginTop: 14, color: 'var(--navy-900)' }}>
              Break language barriers without losing policy precision
            </h2>
            <p className="text-secondary" style={{ marginTop: 14, lineHeight: 1.7 }}>
              Even when your source PDF or website is written in English, OmniAI understands
              questions asked in another language and responds naturally in the user’s selected
              language while preserving exact policy terms, figures, and source citations.
            </p>
            <div className="flex flex-wrap gap-2 mt-6">
              {[
                'English',
                'हिन्दी (Hindi)',
                'తెలుగు (Telugu)',
                'தமிழ் (Tamil)',
                'Español',
                'Français',
                'Deutsch',
                'العربية',
                '日本語',
                'Português',
              ].map((lang) => (
                <span key={lang} className="badge badge-neutral" style={{ padding: '6px 12px' }}>
                  <Globe2 size={12} /> {lang}
                </span>
              ))}
            </div>
          </div>

          <div className="card" style={{ padding: 28 }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: 16 }}>
              How OmniAI handles cross-language RAG
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {[
                ['1', 'Query Understanding', 'Interprets customer intent regardless of query language.'],
                ['2', 'Semantic Retrieval', 'Matches vector embeddings across your verified knowledge base.'],
                ['3', 'Grounded Synthesis', 'Gemini answers strictly from retrieved passages in your target language.'],
                ['4', 'Citation Verification', 'Attaches original source URLs, document titles, and page numbers.'],
              ].map(([num, title, desc]) => (
                <div key={num} className="flex gap-3" style={{ alignItems: 'flex-start' }}>
                  <span
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 8,
                      background: 'var(--indigo-50)',
                      color: 'var(--indigo-600)',
                      fontWeight: 700,
                      fontSize: '0.82rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {num}
                  </span>
                  <div>
                    <div className="font-semibold text-sm">{title}</div>
                    <div className="text-xs text-muted" style={{ marginTop: 2 }}>
                      {desc}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* RAG Accuracy Section */}
      <section
        id="rag-accuracy"
        style={{
          padding: '84px 0',
          background: 'var(--gradient-soft)',
          borderTop: '1px solid var(--border)',
        }}
      >
        <div className="container">
          <div style={{ textAlign: 'center', maxWidth: 660, margin: '0 auto 44px' }}>
            <span className="badge badge-success">RAG-Powered Accuracy</span>
            <h2 style={{ fontSize: 'clamp(1.65rem, 2.8vw, 2.2rem)', marginTop: 14, color: 'var(--navy-900)' }}>
              When a policy isn’t in the source, OmniAI says so.
            </h2>
            <p className="text-secondary" style={{ marginTop: 12 }}>
              Configurable chunking, relevance thresholds, hybrid reranking, duplicate detection,
              and prompt-injection sandboxing keep every answer defensible.
            </p>
          </div>
          <div className="grid-4">
            {[
              ['Relevance Threshold', 'Filters out low-confidence chunks before generation.'],
              ['Metadata Isolation', 'Strict owner & organization filters on every vector query.'],
              ['SSRF & Robots Guard', 'Blocks private IPs, redirects, and disallowed crawling.'],
              ['Injection Defense', 'Retrieved text is isolated as untrusted reference data.'],
            ].map(([title, desc]) => (
              <div key={title} className="card" style={{ padding: 22 }}>
                <div className="font-semibold" style={{ marginBottom: 6, color: 'var(--navy-900)' }}>
                  {title}
                </div>
                <p className="text-sm text-secondary">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section style={{ padding: '72px 0', background: 'var(--white)', borderTop: '1px solid var(--border)' }}>
        <div
          className="container"
          style={{
            background: 'var(--gradient-hero)',
            borderRadius: 24,
            padding: '52px 32px',
            textAlign: 'center',
            color: '#fff',
          }}
        >
          <h2 style={{ fontSize: 'clamp(1.7rem, 3vw, 2.4rem)', fontWeight: 800 }}>
            Ready to experience grounded multilingual support?
          </h2>
          <p style={{ color: '#cbd5e1', maxWidth: 520, margin: '14px auto 28px' }}>
            Create your free OmniAI account to explore company policies or launch your own
            organization AI support workspace.
          </p>
          <div className="flex flex-wrap gap-3" style={{ justifyContent: 'center' }}>
            <Link to="/register" className="btn btn-primary btn-lg">
              Get Started <ArrowRight size={18} />
            </Link>
            <Link to="/login" className="btn btn-outline-light btn-lg">
              Login
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
