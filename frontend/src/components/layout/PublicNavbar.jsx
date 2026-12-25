import { Link } from 'react-router-dom';
import { Logo } from '../common/Logo';

export function PublicNavbar() {
  return (
    <header className="public-nav">
      <div className="container public-nav-inner">
        <Link to="/" aria-label="OmniAI home">
          <Logo light size="md" />
        </Link>

        <nav className="flex items-center gap-6" aria-label="Landing navigation" style={{ color: '#cbd5e1' }}>
          <a href="/#features" className="text-sm font-medium hide-sm" style={{ transition: 'color 0.15s' }}>
            Features
          </a>
          <a href="/#modes" className="text-sm font-medium hide-sm">
            Solutions
          </a>
          <a href="/#multilingual" className="text-sm font-medium hide-sm">
            Multilingual
          </a>
          <a href="/#rag-accuracy" className="text-sm font-medium hide-sm">
            RAG Accuracy
          </a>
        </nav>

        <div className="flex items-center gap-3">
          <Link to="/login" className="btn btn-outline-light btn-sm">
            Login
          </Link>
          <Link to="/register" className="btn btn-primary btn-sm">
            Get Started
          </Link>
        </div>
      </div>
      <style>{`
        @media (max-width: 760px) {
          .hide-sm { display: none; }
        }
      `}</style>
    </header>
  );
}
