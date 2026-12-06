import { motion } from 'motion/react';

/* Compact overlapping mixed-media PORTFOLIO centerpiece with stepped sticker outline */
export function HeroPortfolioWordmark({ motionEnabled = true }) {
  const springIn = (i) => ({
    initial: motionEnabled ? { opacity: 0, y: -12 } : { opacity: 1, y: 0 },
    animate: { opacity: 1, y: 0 },
    transition: motionEnabled
      ? { type: 'spring', stiffness: 360, damping: 24, delay: i * 0.025 }
      : { duration: 0.01 },
  });

  return (
    <div className="hero-portfolio-art" aria-label="PORTFOLIO">
      <svg
        viewBox="0 0 640 144"
        className="hero-portfolio-svg"
        role="img"
        aria-label="Portfolio artistic centerpiece"
      >
        <defs>
          <filter id="clayDrop" x="-16%" y="-18%" width="136%" height="148%">
            <feDropShadow dx="0" dy="5" stdDeviation="3.5" floodColor="#18181b" floodOpacity="0.28" />
          </filter>
          <linearGradient id="backingBlue" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1e3a8a" />
            <stop offset="55%" stopColor="#2563eb" />
            <stop offset="100%" stopColor="#7c3aed" />
          </linearGradient>
          <linearGradient id="peachClay" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fde68a" />
            <stop offset="100%" stopColor="#fb923c" />
          </linearGradient>
          <linearGradient id="skyClay" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#7dd3fc" />
            <stop offset="100%" stopColor="#2563eb" />
          </linearGradient>
          <linearGradient id="mintClay" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6ee7b7" />
            <stop offset="100%" stopColor="#059669" />
          </linearGradient>
          <linearGradient id="plumClay" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#e9d5ff" />
            <stop offset="100%" stopColor="#7c3aed" />
          </linearGradient>
          <linearGradient id="coralClay" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fda4af" />
            <stop offset="100%" stopColor="#e11d48" />
          </linearGradient>
        </defs>

        {/* Artistic stepped blocky backing contour plate hugging the compact overlapped wordmark */}
        <path
          d="M84,36 h58 v-10 h72 v10 h54 v-12 h86 v12 h48 v-10 h72 v12 h52 v16 h22 v58 h-24 v14 h-72 v-10 h-60 v12 h-92 v-10 h-58 v10 h-82 v-12 h-68 v-20 h-22 v-50 h14 z"
          fill="url(#backingBlue)"
          stroke="#18181b"
          strokeWidth="3.5"
          strokeLinejoin="round"
          filter="url(#clayDrop)"
        />
        {/* Crisp inner white technical pinstripe inside backing plate */}
        <path
          d="M90,42 h54 v-10 h68 v10 h54 v-12 h82 v12 h48 v-10 h68 v12 h52 v14 h18 v48 h-20 v14 h-68 v-10 h-60 v12 h-88 v-10 h-58 v10 h-78 v-12 h-66 v-18 h-18 v-42 h14 z"
          fill="none"
          stroke="rgba(255,255,255,0.45)"
          strokeWidth="1.5"
        />

        {/* P — Sky-blue extruded clay block (overlapping O) */}
        <g transform="translate(122, 74) rotate(-8)">
          <motion.g {...springIn(0)} filter="url(#clayDrop)">
            <path d="M-22,-36 h28 a20,20 0 0 1 0,40 h-11 v28 h-17 z" transform="translate(4,4)" fill="#18181b" />
            <path d="M-22,-36 h28 a20,20 0 0 1 0,40 h-11 v28 h-17 z" fill="url(#skyClay)" stroke="#18181b" strokeWidth="3" strokeLinejoin="round" />
            <circle cx="2" cy="-16" r="7" fill="#ffffff" stroke="#18181b" strokeWidth="2.5" />
          </motion.g>
        </g>

        {/* O — Tangerine solar wheel overlapping P & R */}
        <g transform="translate(174, 78) rotate(8)">
          <motion.g {...springIn(1)} filter="url(#clayDrop)">
            <circle r="31" fill="url(#peachClay)" stroke="#18181b" strokeWidth="3" />
            <circle r="19" fill="none" stroke="#fffbeb" strokeWidth="3.5" strokeDasharray="6 4" />
            <circle r="9" fill="#ea580c" stroke="#18181b" strokeWidth="2.2" />
          </motion.g>
        </g>

        {/* R — Soft blush clay letter with vector transform box overlapping O & T */}
        <g transform="translate(226, 70) rotate(-5)">
          <motion.g {...springIn(2)} filter="url(#clayDrop)">
            <rect x="-28" y="-40" width="56" height="74" fill="none" stroke="#ffffff" strokeWidth="1.8" />
            <rect x="-32" y="-44" width="7" height="7" rx="1.5" fill="#ffffff" stroke="#ec4899" strokeWidth="1.8" />
            <rect x="25" y="-44" width="7" height="7" rx="1.5" fill="#ffffff" stroke="#ec4899" strokeWidth="1.8" />
            <rect x="-32" y="30" width="7" height="7" rx="1.5" fill="#ffffff" stroke="#ec4899" strokeWidth="1.8" />
            <rect x="25" y="30" width="7" height="7" rx="1.5" fill="#ffffff" stroke="#ec4899" strokeWidth="1.8" />
            <path
              d="M-19,-32 h24 a16,16 0 0 1 4,32 l13,26 h-17 l-11,-23 h-1 v23 h-16 z"
              fill="#fbcfe8"
              stroke="#18181b"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <circle cx="1" cy="-15" r="5.5" fill="#be185d" />
            <path d="M-26,33 l7,-15 l10,10 z" fill="#f97316" stroke="#18181b" strokeWidth="1.8" />
          </motion.g>
        </g>

        {/* T — Mint structural T overlapping R & F */}
        <g transform="translate(278, 76) rotate(6)">
          <motion.g {...springIn(3)} filter="url(#clayDrop)">
            <rect x="-27" y="-35" width="54" height="18" rx="7" fill="#18181b" transform="translate(3,4)" />
            <rect x="-9" y="-20" width="18" height="52" rx="7" fill="#18181b" transform="translate(3,4)" />
            <rect x="-27" y="-35" width="54" height="18" rx="7" fill="url(#mintClay)" stroke="#18181b" strokeWidth="3" />
            <rect x="-9" y="-20" width="18" height="52" rx="7" fill="url(#mintClay)" stroke="#18181b" strokeWidth="3" />
          </motion.g>
        </g>

        {/* F — Smiling coral cloud character overlapping T & O */}
        <g transform="translate(328, 72) rotate(-4)">
          <motion.g {...springIn(4)} filter="url(#clayDrop)">
            <path
              d="M-20,-36 h45 a9,9 0 0 1 0,18 h-27 v11 h22 a8,8 0 0 1 0,16 h-22 v22 a9,9 0 0 1 -18,0 z"
              fill="url(#coralClay)"
              stroke="#18181b"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <circle cx="0" cy="-25" r="2.8" fill="#18181b" />
            <circle cx="13" cy="-25" r="2.8" fill="#18181b" />
            <path d="M2,-19 q4,4 8,0" fill="none" stroke="#18181b" strokeWidth="2" strokeLinecap="round" />
          </motion.g>
        </g>

        {/* O — Sunlit yellow glass ring overlapping F & L */}
        <g transform="translate(382, 78) rotate(8)">
          <motion.g {...springIn(5)} filter="url(#clayDrop)">
            <circle r="30" fill="#fde047" stroke="#18181b" strokeWidth="3" />
            <circle r="13" fill="#fffbf5" stroke="#18181b" strokeWidth="2.8" />
            <circle cx="-10" cy="-12" r="4.5" fill="#ffffff" opacity="0.75" />
          </motion.g>
        </g>

        {/* L — Violet halftone geometric L overlapping O & I */}
        <g transform="translate(432, 74) rotate(-6)">
          <motion.g {...springIn(6)} filter="url(#clayDrop)">
            <rect x="-18" y="-36" width="20" height="70" rx="9" fill="url(#plumClay)" stroke="#18181b" strokeWidth="3" />
            <rect x="-18" y="16" width="44" height="20" rx="9" fill="url(#plumClay)" stroke="#18181b" strokeWidth="3" />
            <circle cx="-8" cy="-18" r="3" fill="#fde047" />
            <circle cx="-8" cy="-3" r="3" fill="#fde047" />
            <circle cx="11" cy="26" r="3" fill="#fde047" />
          </motion.g>
        </g>

        {/* I — Sky stem topped with 3D purple star overlapping L & O */}
        <g transform="translate(474, 74) rotate(5)">
          <motion.g {...springIn(7)} filter="url(#clayDrop)">
            <rect x="-9" y="-10" width="18" height="44" rx="9" fill="url(#skyClay)" stroke="#18181b" strokeWidth="3" />
            <path
              d="M0,-40 l5.5,10 l11,2 l-8.5,7.5 l2,11 l-10,-5.5 l-10,5.5 l2,-11 l-8.5,-7.5 l11,-2 z"
              fill="#a855f7"
              stroke="#18181b"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
          </motion.g>
        </g>

        {/* O — Emerald glazed donut finishing tight right edge */}
        <g transform="translate(520, 78) rotate(-7)">
          <motion.g {...springIn(8)} filter="url(#clayDrop)">
            <circle r="29" fill="url(#mintClay)" stroke="#18181b" strokeWidth="3" />
            <circle r="11" fill="#e0f2fe" stroke="#18181b" strokeWidth="2.6" />
          </motion.g>
        </g>
      </svg>
    </div>
  );
}
