import { Globe2, ShieldCheck, FileText, Sparkles } from 'lucide-react';

export function HeroChatVisual() {
  return (
    <div
      style={{
        position: 'relative',
        animation: 'floatSlow 7s ease-in-out infinite',
      }}
      aria-label="Illustration of a multilingual RAG customer support conversation"
    >
      {/* Subtle glow */}
      <div
        style={{
          position: 'absolute',
          inset: '-16px',
          background:
            'radial-gradient(circle at 50% 45%, rgba(99,102,241,0.32), rgba(124,58,237,0.12) 50%, transparent 72%)',
          filter: 'blur(26px)',
          pointerEvents: 'none',
        }}
      />

      <div
        style={{
          position: 'relative',
          background: 'rgba(17, 28, 51, 0.88)',
          border: '1px solid rgba(165, 180, 252, 0.22)',
          borderRadius: 22,
          padding: 22,
          backdropFilter: 'blur(16px)',
          boxShadow: '0 28px 60px -15px rgba(0,0,0,0.55)',
        }}
      >
        {/* Window bar */}
        <div
          className="flex items-center justify-between"
          style={{ paddingBottom: 14, borderBottom: '1px solid rgba(255,255,255,0.08)' }}
        >
          <div className="flex items-center gap-2">
            <span
              style={{
                width: 30,
                height: 30,
                borderRadius: 8,
                background: 'var(--gradient-brand)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Sparkles size={15} color="#fff" />
            </span>
            <div>
              <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#fff' }}>
                Verified Policy Assistant
              </div>
              <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
                RAG Grounded · Session Only
              </div>
            </div>
          </div>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '4px 10px',
              borderRadius: 999,
              fontSize: '0.72rem',
              fontWeight: 600,
              color: '#c4b5fd',
              background: 'rgba(124, 58, 237, 0.22)',
              border: '1px solid rgba(196, 181, 253, 0.28)',
            }}
          >
            <Globe2 size={12} /> EN · HI · ES · FR
          </span>
        </div>

        {/* Simulated illustration conversation */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, paddingTop: 18 }}>
          <div
            style={{
              alignSelf: 'flex-end',
              background: 'linear-gradient(135deg, #4f46e5, #7c3aed)',
              color: '#fff',
              padding: '10px 14px',
              borderRadius: '14px 14px 4px 14px',
              fontSize: '0.84rem',
              maxWidth: '84%',
              boxShadow: '0 8px 20px -6px rgba(79,70,229,0.5)',
            }}
          >
            What is the return window and how do refunds work?
          </div>

          <div
            style={{
              alignSelf: 'flex-start',
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.1)',
              color: '#e2e8f0',
              padding: '13px 15px',
              borderRadius: '14px 14px 14px 4px',
              fontSize: '0.83rem',
              lineHeight: 1.55,
              maxWidth: '94%',
            }}
          >
            Based strictly on the indexed policy document, eligible items can be returned within the
            stated return window in original condition. Refunds are initiated to the original payment
            method after quality verification <strong style={{ color: '#a5b4fc' }}>[Source 1]</strong>.
            <div className="flex flex-wrap gap-2" style={{ marginTop: 10 }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  fontSize: '0.72rem',
                  color: '#a5b4fc',
                  background: 'rgba(79,70,229,0.2)',
                  border: '1px solid rgba(129,140,248,0.32)',
                  padding: '3px 8px',
                  borderRadius: 6,
                }}
              >
                <FileText size={11} /> Return Policy PDF · p.2
              </span>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  fontSize: '0.72rem',
                  color: '#6ee7b7',
                  background: 'rgba(16,185,129,0.15)',
                  border: '1px solid rgba(110,231,183,0.25)',
                  padding: '3px 8px',
                  borderRadius: 6,
                }}
              >
                <ShieldCheck size={11} /> Grounded Answer
              </span>
            </div>
          </div>

          <div
            style={{
              alignSelf: 'flex-end',
              background: 'rgba(99,102,241,0.25)',
              border: '1px solid rgba(165,180,252,0.25)',
              color: '#e0e7ff',
              padding: '9px 13px',
              borderRadius: '14px 14px 4px 14px',
              fontSize: '0.82rem',
            }}
          >
            इसे हिंदी में संक्षेप में बताएं
          </div>

          <div
            style={{
              alignSelf: 'flex-start',
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.09)',
              color: '#cbd5e1',
              padding: '10px 14px',
              borderRadius: '14px 14px 14px 4px',
              fontSize: '0.82rem',
              maxWidth: '90%',
            }}
          >
            सत्यापित नीति के अनुसार, पात्र वस्तुओं को मूल स्थिति में निर्धारित अवधि के भीतर लौटाया जा सकता है और जांच के बाद राशि वापस कर दी जाती है।{' '}
            <span style={{ color: '#a5b4fc', fontWeight: 600 }}>[Source 1]</span>
          </div>
        </div>
      </div>
    </div>
  );
}
