import { motion } from 'motion/react';

/* Centered, compact, outlined mixed-media die-cut PORTFOLIO centerpiece */
export function HeroPortfolioWordmark({ motionEnabled = true }) {
  const springIn = (i) => ({
    initial: motionEnabled ? { opacity: 0, y: -10, scale: 0.96 } : { opacity: 1, y: 0, scale: 1 },
    animate: { opacity: 1, y: 0, scale: 1 },
    transition: motionEnabled
      ? { type: 'spring', stiffness: 320, damping: 24, delay: i * 0.025 }
      : { duration: 0.01 },
  });

  // Compact overlapping typographic positions centered cleanly on x = 300
  const letters = [
    { ch: 'P', x: 132, y: 88, rot: -5, fill: '#1d4ed8', size: 78 },
    { ch: 'R', x: 222, y: 84, rot: -3, fill: '#1e293b', size: 76 },
    { ch: 'T', x: 264, y: 83, rot: 4, fill: '#0f766e', size: 78 },
    { ch: 'F', x: 306, y: 85, rot: -4, fill: '#e11d48', size: 78 },
    { ch: 'L', x: 394, y: 84, rot: -3, fill: '#4338ca', size: 76 },
    { ch: 'i', x: 426, y: 86, rot: 3, fill: '#1d4ed8', size: 74 },
  ];

  return (
    <div className="hero-portfolio-art" aria-label="PORTFOLIO">
      <svg
        viewBox="64 10 472 136"
        className="hero-portfolio-svg"
        role="img"
        aria-label="Portfolio artistic wordmark"
      >
        <defs>
          <filter id="stickerShadow" x="-14%" y="-18%" width="128%" height="148%">
            <feDropShadow dx="0" dy="6" stdDeviation="4.5" floodColor="#0f172a" floodOpacity="0.26" />
          </filter>
          <pattern id="gridNote" width="8" height="8" patternUnits="userSpaceOnUse">
            <path d="M 8 0 L 0 0 0 8" fill="none" stroke="rgba(29,78,216,0.16)" strokeWidth="0.8" />
          </pattern>
          <radialGradient id="vinylSheen" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#3f3f46" />
            <stop offset="48%" stopColor="#18181b" />
            <stop offset="100%" stopColor="#09090b" />
          </radialGradient>
        </defs>

        {/* Centered white die-cut vinyl sticker halo hugging compact overlapped artwork */}
        <g filter="url(#stickerShadow)">
          {/* Layer 1: Outer white die-cut vinyl silhouette */}
          <g aria-hidden="true">
            <path
              d="M96,76 L76,60 L102,56 L92,32 L118,46 L134,24 L142,50 L168,44 L150,68 L166,90 L138,86 L126,112 L114,88 L86,96 Z"
              fill="#ffffff"
              stroke="#ffffff"
              strokeWidth="15"
              strokeLinejoin="round"
            />
            <rect
              x="284"
              y="22"
              width="102"
              height="66"
              rx="6"
              transform="rotate(-7 335 55)"
              fill="#ffffff"
              stroke="#ffffff"
              strokeWidth="14"
              strokeLinejoin="round"
            />
            <circle cx="178" cy="84" r="36" fill="#ffffff" />
            <circle cx="350" cy="85" r="35" fill="#ffffff" />
            <circle cx="468" cy="82" r="38" fill="#ffffff" />
            {letters.map((l) => (
              <text
                key={`bg-${l.ch}`}
                x={l.x}
                y={l.y}
                transform={`rotate(${l.rot} ${l.x} ${l.y})`}
                fontFamily="'Plus Jakarta Sans', 'Space Grotesk', sans-serif"
                fontWeight="900"
                fontSize={l.size}
                textAnchor="middle"
                dominantBaseline="central"
                fill="#ffffff"
                stroke="#ffffff"
                strokeWidth="16"
                strokeLinejoin="round"
              >
                {l.ch}
              </text>
            ))}
          </g>

          {/* Layer 2: Paper burst + tucked graph memo note */}
          <motion.path
            {...springIn(0)}
            d="M96,76 L76,60 L102,56 L92,32 L118,46 L134,24 L142,50 L168,44 L150,68 L166,90 L138,86 L126,112 L114,88 L86,96 Z"
            fill="#f97316"
            stroke="#18181b"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />

          <motion.g {...springIn(2)}>
            <g transform="rotate(-7 335 55)">
              <rect x="284" y="22" width="102" height="66" rx="5" fill="#fffdf7" stroke="#18181b" strokeWidth="2.4" />
              <rect x="284" y="22" width="102" height="66" rx="5" fill="url(#gridNote)" />
              <rect x="320" y="16" width="28" height="10" rx="2" fill="#facc15" stroke="#18181b" strokeWidth="2" />
              <text
                x="298"
                y="40"
                fontFamily="'JetBrains Mono', monospace"
                fontSize="8.5"
                fontWeight="700"
                fill="#1d4ed8"
              >
                VISUAL / ENG
              </text>
            </g>
          </motion.g>

          {/* Layer 3: Compact Outlined Mixed-Media Letters */}
          <motion.text
            {...springIn(1)}
            x={132}
            y={88}
            transform="rotate(-5 132 88)"
            fontFamily="'Plus Jakarta Sans', sans-serif"
            fontWeight="900"
            fontSize="78"
            textAnchor="middle"
            dominantBaseline="central"
            fill="#1d4ed8"
            stroke="#18181b"
            strokeWidth="6"
            paintOrder="stroke fill"
            strokeLinejoin="round"
          >
            P
          </motion.text>

          {/* O (First) — Outlined Tangerine Wheel */}
          <motion.g {...springIn(2)}>
            <g transform="translate(178 84)">
              <circle r="28" fill="#fb923c" stroke="#18181b" strokeWidth="3" />
              <circle r="18" fill="none" stroke="#fff7ed" strokeWidth="2.5" strokeDasharray="5 4" />
              <circle r="9" fill="#fffbf5" stroke="#18181b" strokeWidth="2.6" />
            </g>
          </motion.g>

          <motion.text
            {...springIn(3)}
            x={222}
            y={84}
            transform="rotate(-3 222 84)"
            fontFamily="'Plus Jakarta Sans', sans-serif"
            fontWeight="900"
            fontSize="76"
            textAnchor="middle"
            dominantBaseline="central"
            fill="#1e293b"
            stroke="#18181b"
            strokeWidth="5"
            paintOrder="stroke fill"
            strokeLinejoin="round"
          >
            R
          </motion.text>

          <motion.text
            {...springIn(4)}
            x={264}
            y={83}
            transform="rotate(4 264 83)"
            fontFamily="'Plus Jakarta Sans', sans-serif"
            fontWeight="900"
            fontSize="78"
            textAnchor="middle"
            dominantBaseline="central"
            fill="#0f766e"
            stroke="#18181b"
            strokeWidth="6"
            paintOrder="stroke fill"
            strokeLinejoin="round"
          >
            T
          </motion.text>

          <motion.text
            {...springIn(5)}
            x={306}
            y={85}
            transform="rotate(-4 306 85)"
            fontFamily="'Plus Jakarta Sans', sans-serif"
            fontWeight="900"
            fontSize="78"
            textAnchor="middle"
            dominantBaseline="central"
            fill="#e11d48"
            stroke="#18181b"
            strokeWidth="6"
            paintOrder="stroke fill"
            strokeLinejoin="round"
          >
            F
          </motion.text>

          {/* O (Second) — Outlined Gold Ring */}
          <motion.g {...springIn(6)}>
            <g transform="translate(350 85)">
              <circle r="27" fill="#facc15" stroke="#18181b" strokeWidth="3" />
              <circle r="11" fill="#fffdf8" stroke="#18181b" strokeWidth="2.8" />
            </g>
          </motion.g>

          <motion.text
            {...springIn(7)}
            x={394}
            y={84}
            transform="rotate(-3 394 84)"
            fontFamily="'Plus Jakarta Sans', sans-serif"
            fontWeight="900"
            fontSize="76"
            textAnchor="middle"
            dominantBaseline="central"
            fill="#4338ca"
            stroke="#18181b"
            strokeWidth="6"
            paintOrder="stroke fill"
            strokeLinejoin="round"
          >
            L
          </motion.text>

          {/* i with outlined sky stem & 4-point editorial gleam */}
          <motion.g {...springIn(8)}>
            <g transform="translate(426 86) rotate(3)">
              <rect x="-8.5" y="-12" width="17" height="40" rx="8.5" fill="#1d4ed8" stroke="#18181b" strokeWidth="3" />
              <path
                d="M0,-42 Q2,-28 15,-27 Q2,-26 0,-12 Q-2,-26 -15,-27 Q-2,-28 0,-42 Z"
                fill="#7c3aed"
                stroke="#18181b"
                strokeWidth="2.6"
                strokeLinejoin="round"
              />
            </g>
          </motion.g>

          {/* O (Final) — Outlined Vinyl Record */}
          <motion.g {...springIn(9)}>
            <g transform="translate(468 82) rotate(-8)">
              <circle r="30" fill="url(#vinylSheen)" stroke="#18181b" strokeWidth="3" />
              <circle r="23" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
              <circle r="17" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
              <circle r="11" fill="#fef3c7" stroke="#18181b" strokeWidth="2.4" />
              <circle r="3.4" fill="#18181b" />
              <path d="M-8,-14 Q4,-23 17,-10" fill="none" stroke="#facc15" strokeWidth="2.5" strokeLinecap="round" />
            </g>
          </motion.g>
        </g>
      </svg>
    </div>
  );
}
