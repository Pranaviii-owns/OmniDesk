import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { PublicNavbar } from '../components/layout/PublicNavbar';
import { Footer } from '../components/landing/Footer';

const CONTENT = {
  about: {
    badge: 'About OmniAI',
    title: 'Built for trustworthy, multilingual customer support.',
    sections: [
      {
        heading: 'Our Mission',
        body: 'OmniAI connects individuals and organizations to accurate, source-grounded answers across languages. Using Retrieval-Augmented Generation (RAG), LangChain, persistent vector search, and Google Gemini, every response cites its source document or public URL.',
      },
      {
        heading: 'Architecture Principles',
        body: 'Strict user and organization isolation, SSRF-protected web ingestion that respects robots.txt, privacy-first session handling without persistent chat logs by default, and transparent fallback messaging when information is not present in verified sources.',
      },
    ],
  },
  contact: {
    badge: 'Contact',
    title: 'Get in touch with the OmniAI team.',
    sections: [
      {
        heading: 'Support & Inquiries',
        body: 'For platform feedback, security disclosures, or deployment inquiries, please configure your organization contact address in your deployment environment or reach out via your OmniAI administrator.',
      },
      {
        heading: 'Responsible Disclosure',
        body: 'If you discover a security vulnerability involving URL ingestion, authentication, or knowledge-base isolation, please report it immediately to your platform operator before public disclosure.',
      },
    ],
  },
  privacy: {
    badge: 'Privacy Policy',
    title: 'Your data stays isolated and under your control.',
    sections: [
      {
        heading: 'No Conversation History by Default',
        body: 'OmniAI does not persist your chat prompts, conversation transcripts, or generated answers in MongoDB by default. Temporary conversational context lives in browser session memory and is discarded when you close or switch chats.',
      },
      {
        heading: 'Authentication & Credentials',
        body: 'User authentication is handled exclusively by Firebase Authentication. OmniAI never stores plaintext passwords in MongoDB.',
      },
      {
        heading: 'Consent-Based Persistence & Deletion',
        body: 'Custom websites and organization knowledge bases are only persisted when you explicitly choose to save them. Deleting a saved website, organization, or your account removes the associated MongoDB records, uploaded files, and vector embeddings.',
      },
    ],
  },
  terms: {
    badge: 'Terms of Service',
    title: 'Clear, responsible use of OmniAI.',
    sections: [
      {
        heading: 'Authorized Content Ingestion',
        body: 'You may only ingest publicly accessible websites where automated access is permitted and documents that you are authorized to process. OmniAI enforces robots.txt checks, crawl limits, and SSRF protections to protect third-party services.',
      },
      {
        heading: 'Accuracy & Verification',
        body: 'While OmniAI strictly grounds answers in retrieved sources and displays citations, users should verify legally binding policy details directly on the official company website or with the organization.',
      },
    ],
  },
};

export default function InfoPage({ type = 'about' }) {
  const data = CONTENT[type] || CONTENT.about;
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-page)' }}>
      <PublicNavbar />
      <main style={{ flex: 1, padding: '64px 0' }}>
        <div className="container" style={{ maxWidth: 780 }}>
          <Link to="/" className="btn btn-ghost btn-sm mb-4">
            <ArrowLeft size={15} /> Back to Home
          </Link>
          <div className="card" style={{ padding: 40 }}>
            <span className="badge badge-indigo">{data.badge}</span>
            <h1 style={{ fontSize: '2rem', marginTop: 14, marginBottom: 24 }}>{data.title}</h1>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
              {data.sections.map((sec) => (
                <section key={sec.heading}>
                  <h2 style={{ fontSize: '1.15rem', marginBottom: 8, color: 'var(--navy-900)' }}>
                    {sec.heading}
                  </h2>
                  <p className="text-secondary" style={{ lineHeight: 1.7 }}>
                    {sec.body}
                  </p>
                </section>
              ))}
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
