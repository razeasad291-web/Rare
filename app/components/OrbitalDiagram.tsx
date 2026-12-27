'use client';

interface OrbitalDiagramProps {
  tone?: 'dark-ink' | 'light-ink';
  className?: string;
  style?: React.CSSProperties;
}

export default function OrbitalDiagram({ tone = 'dark-ink', className, style }: OrbitalDiagramProps) {
  const stroke = tone === 'dark-ink' ? '#0a0a0a' : '#f5f5f2';
  const soft = tone === 'dark-ink' ? 'rgba(10,10,10,0.16)' : 'rgba(245,245,242,0.18)';
  const faint = tone === 'dark-ink' ? 'rgba(10,10,10,0.08)' : 'rgba(245,245,242,0.09)';
  const accent = '#f39db7';

  const ticks = Array.from({ length: 72 }, (_, i) => {
    const angle = (i * Math.PI * 2) / 72;
    const major = i % 6 === 0;
    const r1 = major ? 286 : 292;
    const r2 = 300;
    return {
      x1: 360 + Math.cos(angle) * r1,
      y1: 360 + Math.sin(angle) * r1,
      x2: 360 + Math.cos(angle) * r2,
      y2: 360 + Math.sin(angle) * r2,
      major,
    };
  });

  return (
    <svg
      viewBox="0 0 720 720"
      fill="none"
      className={className}
      aria-hidden="true"
      style={{
        width: '100%',
        height: '100%',
        overflow: 'visible',
        pointerEvents: 'none',
        ...style,
      }}
    >
      {/* Outer degree compass ring */}
      <g className="rb-orbit-outer" style={{ transformOrigin: '360px 360px' }}>
        <circle cx="360" cy="360" r="300" stroke={soft} strokeWidth="1" />
        <circle cx="360" cy="360" r="244" stroke={faint} strokeWidth="1" strokeDasharray="3 7" />
        {ticks.map((t, i) => (
          <line
            key={i}
            x1={t.x1}
            y1={t.y1}
            x2={t.x2}
            y2={t.y2}
            stroke={t.major ? stroke : soft}
            strokeWidth={t.major ? 1.2 : 0.75}
            opacity={t.major ? 0.55 : 0.45}
          />
        ))}
        <circle cx="660" cy="360" r="4.5" fill={stroke} />
        <circle cx="60" cy="360" r="3.5" fill={accent} />
      </g>

      {/* Tilted elliptical orbital track A */}
      <g className="rb-orbit-mid" style={{ transformOrigin: '360px 360px' }}>
        <ellipse
          cx="360"
          cy="360"
          rx="278"
          ry="108"
          stroke={stroke}
          strokeOpacity="0.48"
          strokeWidth="1"
          transform="rotate(-24 360 360)"
        />
        <circle cx="605" cy="249" r="6" fill={stroke} />
        <circle cx="115" cy="471" r="11" stroke={stroke} strokeWidth="1" fill={tone === 'dark-ink' ? '#f8f8f6' : '#080808'} />
        <circle cx="115" cy="471" r="3" fill={stroke} />
      </g>

      {/* Counter-tilted elliptical orbital track B */}
      <g className="rb-orbit-inner" style={{ transformOrigin: '360px 360px' }}>
        <ellipse
          cx="360"
          cy="360"
          rx="224"
          ry="74"
          stroke={soft}
          strokeWidth="1"
          transform="rotate(38 360 360)"
        />
        <circle cx="534" cy="496" r="5" fill={accent} />
        <circle cx="186" cy="224" r="3.5" fill={stroke} />
      </g>

      {/* Meridian crosshairs */}
      <line x1="20" y1="360" x2="700" y2="360" stroke={faint} strokeWidth="1" />
      <line x1="360" y1="20" x2="360" y2="700" stroke={faint} strokeWidth="1" />

      {/* Inner focal ring & core */}
      <circle cx="360" cy="360" r="128" stroke={stroke} strokeOpacity="0.32" strokeWidth="1" />
      <circle cx="360" cy="360" r="56" stroke={stroke} strokeOpacity="0.55" strokeWidth="1" />
      <circle cx="360" cy="360" r="5" fill={stroke} />

      {/* Precision cardinal labels */}
      <text x="368" y="48" fill={stroke} opacity="0.45" fontFamily="DM Mono, monospace" fontSize="10" letterSpacing="0.08em">
        00°
      </text>
      <text x="676" y="354" fill={stroke} opacity="0.45" fontFamily="DM Mono, monospace" fontSize="10" letterSpacing="0.08em">
        90°
      </text>
      <text x="368" y="688" fill={stroke} opacity="0.45" fontFamily="DM Mono, monospace" fontSize="10" letterSpacing="0.08em">
        180°
      </text>
      <text x="20" y="354" fill={stroke} opacity="0.45" fontFamily="DM Mono, monospace" fontSize="10" letterSpacing="0.08em">
        270°
      </text>
    </svg>
  );
}
