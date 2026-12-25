import { Sparkles } from 'lucide-react';

export function Logo({ size = 'md', light = false }) {
  const boxSize = size === 'sm' ? 30 : size === 'lg' ? 42 : 36;
  const iconSize = size === 'sm' ? 16 : size === 'lg' ? 22 : 19;
  const fontSize = size === 'sm' ? '1.05rem' : size === 'lg' ? '1.45rem' : '1.22rem';

  return (
    <span className="flex items-center gap-2" style={{ display: 'inline-flex', userSelect: 'none' }}>
      <span
        style={{
          width: boxSize,
          height: boxSize,
          borderRadius: 10,
          background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#fff',
          boxShadow: '0 6px 16px -4px rgba(79,70,229,0.48)',
          flexShrink: 0,
        }}
      >
        <Sparkles size={iconSize} strokeWidth={2.3} />
      </span>
      <span
        style={{
          fontFamily: 'var(--font-display)',
          fontWeight: 800,
          fontSize,
          letterSpacing: '-0.03em',
          color: light ? '#ffffff' : 'var(--navy-900)',
        }}
      >
        Omni<span style={{ color: light ? '#a5b4fc' : '#4f46e5' }}>AI</span>
      </span>
    </span>
  );
}
