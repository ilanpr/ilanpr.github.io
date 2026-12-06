import { useEffect, useState } from 'react';
import { motion } from 'motion/react';

/* Rich 3D multi-material (glossy resin, paper grain, metallic foil, anisotropic vinyl) interactive wordmark tracking cursor in 3D */
export function HeroPortfolioWordmark({ motionEnabled = true }) {
  const [cursor, setCursor] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (!motionEnabled) return undefined;
    const onMove = (e) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      setCursor({
        x: Math.max(-1, Math.min(1, nx)),
        y: Math.max(-1, Math.min(1, ny)),
      });
    };
    const onLeave = () => setCursor({ x: 0, y: 0 });
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerleave', onLeave, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerleave', onLeave);
    };
  }, [motionEnabled]);

  const springIn = (i) => ({
    initial: motionEnabled ? { opacity: 0, y: -10, scale: 0.96 } : { opacity: 1, y: 0, scale: 1 },
    animate: { opacity: 1, y: 0, scale: 1 },
    transition: motionEnabled
      ? { type: 'spring', stiffness: 320, damping: 24, delay: i * 0.018 }
      : { duration: 0.01 },
  });

  // Dynamic specular highlight center driven smoothly by pointer position
  const specFx = `${(0.35 + cursor.x * 0.28) * 100}%`;
  const specFy = `${(0.28 + cursor.y * 0.24) * 100}%`;
  const foilX1 = `${(0.15 + cursor.x * 0.25) * 100}%`;
  const foilX2 = `${(0.85 + cursor.x * 0.2) * 100}%`;
  const vinylAngle = cursor.x * 28;

  const letters = [
    { ch: 'P', x: 132, y: 92, rot: -5, size: 78 },
    { ch: 'R', x: 222, y: 88, rot: -3, size: 76 },
    { ch: 'T', x: 264, y: 87, rot: 4, size: 78 },
    { ch: 'F', x: 306, y: 89, rot: -4, size: 78 },
    { ch: 'L', x: 394, y: 88, rot: -3, size: 76 },
    { ch: 'i', x: 426, y: 90, rot: 3, size: 74 },
  ];

  const pixelContourPath =
    'M162,48 h50 v-12 h58 v12 h56 v-14 h70 v14 h42 v14 h20 v52 h-22 v12 h-52 v-8 h-54 v10 h-70 v-10 h-56 v8 h-48 v-16 h-12 v-44 h18 z';

  return (
    <div className="hero-portfolio-art" aria-label="PORTFOLIO">
      <motion.div
        className="hero-portfolio-tilt"
        style={{ transformPerspective: 920, transformStyle: 'preserve-3d' }}
        animate={
          motionEnabled
            ? {
                rotateX: cursor.y * -9.5,
                rotateY: cursor.x * 12,
                x: cursor.x * 10,
                y: cursor.y * 7,
              }
            : undefined
        }
        transition={{ type: 'spring', stiffness: 180, damping: 22, mass: 0.55 }}
      >
      <svg
        viewBox="42 -8 516 170"
        className="hero-portfolio-svg"
        role="img"
        aria-label="Portfolio interactive 3D wordmark"
      >
        <defs>
          <filter id="stickerShadow" x="-14%" y="-18%" width="128%" height="148%">
            <feDropShadow
              dx={cursor.x * -4}
              dy={6 + cursor.y * -2}
              stdDeviation="4.5"
              floodColor="#0f172a"
              floodOpacity="0.28"
            />
          </filter>
          {/* Matte tactile grain paper texture filter */}
          <filter id="paperGrain" x="0%" y="0%" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="2" result="noise" />
            <feColorMatrix type="saturate" values="0" in="noise" result="gray" />
            <feComponentTransfer in="gray" result="soft">
              <feFuncA type="linear" slope="0.09" />
            </feComponentTransfer>
            <feBlend in="SourceGraphic" in2="soft" mode="multiply" />
          </filter>
          <pattern id="blueGrid" width="8" height="8" patternUnits="userSpaceOnUse">
            <path d="M 8 0 L 0 0 0 8" fill="none" stroke="rgba(29,78,216,0.2)" strokeWidth="0.9" />
          </pattern>
          <pattern id="blueprintGrid" width="10" height="10" patternUnits="userSpaceOnUse">
            <path d="M 10 0 L 0 0 0 10" fill="none" stroke="rgba(255,255,255,0.24)" strokeWidth="0.9" />
          </pattern>
          <pattern id="halftoneDots" width="7" height="7" patternUnits="userSpaceOnUse">
            <circle cx="3.5" cy="3.5" r="1.4" fill="rgba(255,255,255,0.38)" />
          </pattern>

          {/* 3D Shader Gradients reacting live to pointer highlight */}
          <radialGradient id="resinBlue" cx="50%" cy="50%" r="72%" fx={specFx} fy={specFy}>
            <stop offset="0%" stopColor="#93c5fd" />
            <stop offset="32%" stopColor="#2563eb" />
            <stop offset="100%" stopColor="#1e3a8a" />
          </radialGradient>
          <radialGradient id="resinCharcoal" cx="50%" cy="50%" r="75%" fx={specFx} fy={specFy}>
            <stop offset="0%" stopColor="#64748b" />
            <stop offset="35%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#090d16" />
          </radialGradient>
          <radialGradient id="resinMint" cx="50%" cy="50%" r="72%" fx={specFx} fy={specFy}>
            <stop offset="0%" stopColor="#5eead4" />
            <stop offset="38%" stopColor="#0f766e" />
            <stop offset="100%" stopColor="#042f2e" />
          </radialGradient>
          <radialGradient id="resinCrimson" cx="50%" cy="50%" r="72%" fx={specFx} fy={specFy}>
            <stop offset="0%" stopColor="#fda4af" />
            <stop offset="34%" stopColor="#e11d48" />
            <stop offset="100%" stopColor="#881337" />
          </radialGradient>
          <radialGradient id="resinIndigo" cx="50%" cy="50%" r="72%" fx={specFx} fy={specFy}>
            <stop offset="0%" stopColor="#a5b4fc" />
            <stop offset="35%" stopColor="#4338ca" />
            <stop offset="100%" stopColor="#1e1b4b" />
          </radialGradient>
          <radialGradient id="resinOrange" cx="50%" cy="50%" r="72%" fx={specFx} fy={specFy}>
            <stop offset="0%" stopColor="#fed7aa" />
            <stop offset="40%" stopColor="#fb923c" />
            <stop offset="100%" stopColor="#c2410c" />
          </radialGradient>
          <linearGradient id="brushedGoldFoil" x1={foilX1} y1="0%" x2={foilX2} y2="100%">
            <stop offset="0%" stopColor="#ca8a04" />
            <stop offset="42%" stopColor="#fef08a" />
            <stop offset="56%" stopColor="#facc15" />
            <stop offset="100%" stopColor="#b45309" />
          </linearGradient>
          <linearGradient id="pixelBackingGrad" x1={foilX1} y1="0%" x2={foilX2} y2="100%">
            <stop offset="0%" stopColor="#1e40af" />
            <stop offset="52%" stopColor="#2563eb" />
            <stop offset="100%" stopColor="#6d28d9" />
          </linearGradient>
          <linearGradient
            id="vinylGlare"
            gradientUnits="userSpaceOnUse"
            x1={70 + cursor.x * 165}
            y1="-10"
            x2={255 + cursor.x * 165}
            y2="165"
          >
            <stop offset="0%" stopColor="rgba(255,255,255,0)" />
            <stop offset="34%" stopColor="rgba(255,255,255,0)" />
            <stop offset="46%" stopColor="rgba(255,255,255,0.52)" />
            <stop offset="52%" stopColor="rgba(224,242,254,0.42)" />
            <stop offset="58%" stopColor="rgba(245,208,254,0.24)" />
            <stop offset="70%" stopColor="rgba(255,255,255,0)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0)" />
          </linearGradient>
          <mask id="stickerGlossMask">
            <path d={pixelContourPath} fill="#ffffff" stroke="#ffffff" strokeWidth="14" strokeLinejoin="miter" />
            <rect x="90" y="26" width="126" height="84" rx="6" transform="rotate(-8 153 68)" fill="#ffffff" stroke="#ffffff" strokeWidth="12" />
            <rect x="284" y="16" width="116" height="72" rx="6" transform="rotate(6 342 52)" fill="#ffffff" stroke="#ffffff" strokeWidth="12" />
            <rect x="396" y="18" width="86" height="38" rx="5" transform="rotate(9 439 37)" fill="#ffffff" stroke="#ffffff" strokeWidth="10" />
            <path d="M96,80 L74,64 L100,60 L90,34 L116,48 L132,26 L140,54 L168,48 L148,72 L164,94 L136,90 L124,116 L112,92 L84,100 Z" fill="#ffffff" stroke="#ffffff" strokeWidth="13" />
            <circle cx="178" cy="88" r="34" fill="#ffffff" />
            <circle cx="350" cy="89" r="33" fill="#ffffff" />
            <circle cx="468" cy="86" r="36" fill="#ffffff" />
            <circle cx="402" cy="116" r="18" fill="#ffffff" />
            {letters.map((l) => (
              <text
                key={`mask-${l.ch}`}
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
                strokeWidth="14"
                strokeLinejoin="round"
              >
                {l.ch}
              </text>
            ))}
          </mask>
          <radialGradient id="vinylSheen" cx="50%" cy="50%" r="70%" fx={specFx} fy={specFy}>
            <stop offset="0%" stopColor="#52525b" />
            <stop offset="45%" stopColor="#18181b" />
            <stop offset="100%" stopColor="#09090b" />
          </radialGradient>
        </defs>

        <g filter="url(#stickerShadow)">
          {/* Real-life thick die-cut vinyl cardstock lip behind white sticker silhouette */}
          <g transform="translate(1.5, 3.2)" opacity="0.55" aria-hidden="true">
            <path d={pixelContourPath} fill="#94a3b8" stroke="#94a3b8" strokeWidth="16" strokeLinejoin="miter" />
            <rect x="90" y="26" width="126" height="84" rx="6" transform="rotate(-8 153 68)" fill="#94a3b8" stroke="#94a3b8" strokeWidth="14" />
            <rect x="284" y="16" width="116" height="72" rx="6" transform="rotate(6 342 52)" fill="#94a3b8" stroke="#94a3b8" strokeWidth="14" />
            <rect x="396" y="18" width="86" height="38" rx="5" transform="rotate(9 439 37)" fill="#94a3b8" stroke="#94a3b8" strokeWidth="12" />
            <path d="M96,80 L74,64 L100,60 L90,34 L116,48 L132,26 L140,54 L168,48 L148,72 L164,94 L136,90 L124,116 L112,92 L84,100 Z" fill="#94a3b8" stroke="#94a3b8" strokeWidth="15" />
            <circle cx="178" cy="88" r="36" fill="#94a3b8" />
            <circle cx="350" cy="89" r="35" fill="#94a3b8" />
            <circle cx="468" cy="86" r="38" fill="#94a3b8" />
            <circle cx="402" cy="116" r="19" fill="#94a3b8" />
            {letters.map((l) => (
              <text
                key={`lip-${l.ch}`}
                x={l.x}
                y={l.y}
                transform={`rotate(${l.rot} ${l.x} ${l.y})`}
                fontFamily="'Plus Jakarta Sans', 'Space Grotesk', sans-serif"
                fontWeight="900"
                fontSize={l.size}
                textAnchor="middle"
                dominantBaseline="central"
                fill="#94a3b8"
                stroke="#94a3b8"
                strokeWidth="16"
                strokeLinejoin="round"
              >
                {l.ch}
              </text>
            ))}
          </g>

          {/* LAYER 1: Unified White Die-Cut Vinyl Sticker Halo */}
          <g aria-hidden="true">
            <path d={pixelContourPath} fill="#ffffff" stroke="#ffffff" strokeWidth="16" strokeLinejoin="miter" />
            <rect
              x="90"
              y="26"
              width="126"
              height="84"
              rx="6"
              transform="rotate(-8 153 68)"
              fill="#ffffff"
              stroke="#ffffff"
              strokeWidth="14"
              strokeLinejoin="round"
            />
            <rect
              x="284"
              y="16"
              width="116"
              height="72"
              rx="6"
              transform="rotate(6 342 52)"
              fill="#ffffff"
              stroke="#ffffff"
              strokeWidth="14"
              strokeLinejoin="round"
            />
            <rect
              x="396"
              y="18"
              width="86"
              height="38"
              rx="5"
              transform="rotate(9 439 37)"
              fill="#ffffff"
              stroke="#ffffff"
              strokeWidth="12"
              strokeLinejoin="round"
            />
            <path
              d="M96,80 L74,64 L100,60 L90,34 L116,48 L132,26 L140,54 L168,48 L148,72 L164,94 L136,90 L124,116 L112,92 L84,100 Z"
              fill="#ffffff"
              stroke="#ffffff"
              strokeWidth="15"
              strokeLinejoin="round"
            />
            <circle cx="178" cy="88" r="36" fill="#ffffff" />
            <circle cx="350" cy="89" r="35" fill="#ffffff" />
            <circle cx="468" cy="86" r="38" fill="#ffffff" />
            <circle cx="402" cy="116" r="19" fill="#ffffff" />
            <path
              d="M335,62 l5,-11 l7,6 l6,-9 l6,9 l7,-6 l4,11 z"
              fill="#ffffff"
              stroke="#ffffff"
              strokeWidth="12"
              strokeLinejoin="round"
            />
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

          {/* LAYER 2: Textured Matte Kraft & Grid Notebook Backing + Pixel Blueprint Plate */}
          <motion.g {...springIn(0)} filter="url(#paperGrain)">
            <g transform="rotate(-8 153 68)">
              <path
                d="M90,30 h120 a6,6 0 0 1 6,6 v64 l-10,6 l-12,-6 l-14,6 l-12,-6 l-14,6 l-14,-6 l-14,6 l-14,-6 l-12,6 l-8,-6 z"
                fill="#fffcf4"
                stroke="#18181b"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              <rect x="93" y="32" width="120" height="68" fill="url(#blueGrid)" />
              {[106, 126, 146, 166, 186].map((hx) => (
                <circle key={hx} cx={hx} cy="39" r="2.6" fill="#e2e8f0" stroke="#18181b" strokeWidth="1.4" />
              ))}
              <rect x="136" y="19" width="24" height="14" rx="2.5" fill="#ec4899" stroke="#18181b" strokeWidth="2.2" />
              <path d="M143,19 l4,-8 h2 l4,8" fill="none" stroke="#18181b" strokeWidth="2" strokeLinecap="round" />
            </g>
          </motion.g>

          <motion.g {...springIn(1)}>
            <rect
              x="76"
              y="88"
              width="34"
              height="11"
              rx="1.5"
              transform="rotate(-24 93 93)"
              fill="rgba(253, 224, 71, 0.8)"
              stroke="#18181b"
              strokeWidth="1.5"
            />
          </motion.g>

          <motion.g {...springIn(1)}>
            <path d={pixelContourPath} fill="url(#pixelBackingGrad)" stroke="#18181b" strokeWidth="2.8" />
            <path d={pixelContourPath} fill="url(#blueprintGrid)" />
            <path
              d="M168,53 h46 v-11 h54 v11 h56 v-12 h64 v12 h42 v13 h18 v44 h-20 v12 h-50 v-8 h-52 v10 h-68 v-10 h-54 v8 h-46 v-15 h-10 v-38 h20 z"
              fill="none"
              stroke="rgba(255,255,255,0.58)"
              strokeWidth="1.4"
            />
            <rect x="157" y="44" width="6" height="6" fill="#fde047" stroke="#18181b" strokeWidth="1.4" />
            <rect x="440" y="56" width="6" height="6" fill="#6ee7b7" stroke="#18181b" strokeWidth="1.4" />
          </motion.g>

          <motion.g {...springIn(2)}>
            <g transform="rotate(9 439 37)">
              <rect x="396" y="18" width="86" height="36" rx="5" fill="#fffdf7" stroke="#18181b" strokeWidth="2.2" />
              {['#f97316', '#facc15', '#34d399', '#38bdf8', '#a855f7'].map((c, idx) => (
                <rect
                  key={c}
                  x={403 + idx * 14.5}
                  y="24"
                  width="12"
                  height="22"
                  rx="2.5"
                  fill={c}
                  stroke="#18181b"
                  strokeWidth="1.4"
                />
              ))}
              <rect
                x="442"
                y="11"
                width="26"
                height="9"
                rx="1.5"
                transform="rotate(-12 455 15)"
                fill="rgba(196, 181, 253, 0.85)"
                stroke="#18181b"
                strokeWidth="1.4"
              />
            </g>
          </motion.g>

          <motion.g {...springIn(2)} filter="url(#paperGrain)">
            <g transform="rotate(6 342 52)">
              <rect x="284" y="16" width="116" height="72" rx="5" fill="#fffcf4" stroke="#18181b" strokeWidth="2.4" />
              <rect x="284" y="16" width="116" height="72" rx="5" fill="url(#blueGrid)" />
              <rect x="328" y="10" width="28" height="10" rx="2" fill="url(#brushedGoldFoil)" stroke="#18181b" strokeWidth="2" />
              <text
                x="296"
                y="34"
                fontFamily="'Caveat', cursive"
                fontSize="16"
                fontWeight="700"
                fill="#1d4ed8"
              >
                Visual / Eng
              </text>
              <line x1="297" y1="39" x2="368" y2="39" stroke="#93c5fd" strokeWidth="1.5" />
            </g>
          </motion.g>

          {/* Textured Coral Sunburst */}
          <motion.path
            {...springIn(1)}
            d="M96,80 L74,64 L100,60 L90,34 L116,48 L132,26 L140,54 L168,48 L148,72 L164,94 L136,90 L124,116 L112,92 L84,100 Z"
            fill="url(#resinOrange)"
            stroke="#18181b"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />

          {/* LAYER 3: 3D Extruded Glossy Resin & Metallic Foil Typography */}
          {/* P */}
          <motion.g {...springIn(2)}>
            <g transform={`translate(${cursor.x * 2} ${cursor.y * 1.5}) rotate(-5 132 92)`}>
              <text
                x="134.5"
                y="95.5"
                fontFamily="'Plus Jakarta Sans', sans-serif"
                fontWeight="900"
                fontSize="78"
                textAnchor="middle"
                dominantBaseline="central"
                fill="#0f172a"
              >
                P
              </text>
              <text
                x="132"
                y="92"
                fontFamily="'Plus Jakarta Sans', sans-serif"
                fontWeight="900"
                fontSize="78"
                textAnchor="middle"
                dominantBaseline="central"
                fill="url(#resinBlue)"
                stroke="#18181b"
                strokeWidth="6"
                paintOrder="stroke fill"
                strokeLinejoin="round"
              >
                P
              </text>
              <text
                x="132"
                y="92"
                fontFamily="'Plus Jakarta Sans', sans-serif"
                fontWeight="900"
                fontSize="78"
                textAnchor="middle"
                dominantBaseline="central"
                fill="url(#halftoneDots)"
              >
                P
              </text>
              <circle cx="136" cy="77" r="6" fill="url(#brushedGoldFoil)" stroke="#18181b" strokeWidth="2" />
            </g>
          </motion.g>

          {/* O (1st) — 3D Glossy Amber Wheel */}
          <motion.g {...springIn(3)}>
            <g transform={`translate(${178 + cursor.x * 2.5} ${88 + cursor.y * 1.8})`}>
              <circle cx="2" cy="4" r="28" fill="#0f172a" />
              <circle r="28" fill="url(#resinOrange)" stroke="#18181b" strokeWidth="3" />
              <circle r="27" fill="url(#halftoneDots)" />
              <circle r="18" fill="none" stroke="#fff7ed" strokeWidth="2.5" strokeDasharray="5 4" />
              <circle r="9" fill="#fffbf5" stroke="#18181b" strokeWidth="2.6" />
              <ellipse cx="-10" cy="-16" rx="9" ry="4" transform="rotate(-24 -10 -16)" fill="rgba(255,255,255,0.45)" />
            </g>
          </motion.g>

          {/* R — Extruded Slate Resin + Bounding Box */}
          <motion.g {...springIn(4)}>
            <g transform={`translate(${cursor.x * 2} ${cursor.y * 1.5}) rotate(-3 222 88)`}>
              <text
                x="224.5"
                y="91.5"
                fontFamily="'Plus Jakarta Sans', sans-serif"
                fontWeight="900"
                fontSize="76"
                textAnchor="middle"
                dominantBaseline="central"
                fill="#090d16"
              >
                R
              </text>
              <text
                x="222"
                y="88"
                fontFamily="'Plus Jakarta Sans', sans-serif"
                fontWeight="900"
                fontSize="76"
                textAnchor="middle"
                dominantBaseline="central"
                fill="url(#resinCharcoal)"
                stroke="#18181b"
                strokeWidth="5.5"
                paintOrder="stroke fill"
                strokeLinejoin="round"
              >
                R
              </text>
              <rect
                x="197"
                y="54"
                width="50"
                height="66"
                fill="none"
                stroke="#ffffff"
                strokeWidth="1.8"
                strokeDasharray="4 3"
              />
              {[
                [194, 51],
                [244, 51],
                [194, 117],
                [244, 117],
              ].map(([hx, hy], idx) => (
                <rect key={idx} x={hx} y={hy} width="6" height="6" fill="#ffffff" stroke="#ec4899" strokeWidth="1.8" />
              ))}
              <path
                d="M236,104 l16,8 l-7,2 l-2,7 z"
                fill="url(#brushedGoldFoil)"
                stroke="#18181b"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </g>
          </motion.g>

          {/* T — Glossy Mint Block */}
          <motion.g {...springIn(5)}>
            <g transform={`translate(${cursor.x * 1.5} ${cursor.y * 1.5}) rotate(4 264 87)`}>
              <text
                x="266.5"
                y="90.5"
                fontFamily="'Plus Jakarta Sans', sans-serif"
                fontWeight="900"
                fontSize="78"
                textAnchor="middle"
                dominantBaseline="central"
                fill="#042f2e"
              >
                T
              </text>
              <text
                x="264"
                y="87"
                fontFamily="'Plus Jakarta Sans', sans-serif"
                fontWeight="900"
                fontSize="78"
                textAnchor="middle"
                dominantBaseline="central"
                fill="url(#resinMint)"
                stroke="#18181b"
                strokeWidth="6"
                paintOrder="stroke fill"
                strokeLinejoin="round"
              >
                T
              </text>
            </g>
            <path
              d="M245,42 q8,-10 18,-2 q-4,7 -10,4 q8,-2 16,6"
              fill="none"
              stroke="#ec4899"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </motion.g>

          {/* F — Glossy Crimson Resin */}
          <motion.g {...springIn(6)}>
            <g transform={`translate(${cursor.x * 2} ${cursor.y * 1.5}) rotate(-4 306 89)`}>
              <text
                x="308.5"
                y="92.5"
                fontFamily="'Plus Jakarta Sans', sans-serif"
                fontWeight="900"
                fontSize="78"
                textAnchor="middle"
                dominantBaseline="central"
                fill="#4c0519"
              >
                F
              </text>
              <text
                x="306"
                y="89"
                fontFamily="'Plus Jakarta Sans', sans-serif"
                fontWeight="900"
                fontSize="78"
                textAnchor="middle"
                dominantBaseline="central"
                fill="url(#resinCrimson)"
                stroke="#18181b"
                strokeWidth="6"
                paintOrder="stroke fill"
                strokeLinejoin="round"
              >
                F
              </text>
            </g>
          </motion.g>

          {/* O (2nd) — Metallic Gold Foil Ring & Crown */}
          <motion.g {...springIn(7)}>
            <g transform={`translate(${350 + cursor.x * 2.5} ${89 + cursor.y * 1.8})`}>
              <circle cx="2" cy="4" r="27" fill="#451a03" />
              <circle r="27" fill="url(#brushedGoldFoil)" stroke="#18181b" strokeWidth="3" />
              <circle r="13.5" fill="#fffdf8" stroke="#18181b" strokeWidth="2.6" />
              <circle cx="-4" cy="-2" r="1.7" fill="#18181b" />
              <circle cx="4" cy="-2" r="1.7" fill="#18181b" />
              <path d="M-5.5,2.5 q5.5,5.5 11,0" fill="none" stroke="#18181b" strokeWidth="2" strokeLinecap="round" />
            </g>
            <path
              d="M335,63 l5,-11 l7,6 l6,-9 l6,9 l7,-6 l4,11 z"
              transform={`translate(${cursor.x * 3} ${cursor.y * 2})`}
              fill="url(#brushedGoldFoil)"
              stroke="#18181b"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
          </motion.g>

          {/* L */}
          <motion.g {...springIn(8)}>
            <g transform={`translate(${cursor.x * 2} ${cursor.y * 1.5}) rotate(-3 394 88)`}>
              <text
                x="396.5"
                y="91.5"
                fontFamily="'Plus Jakarta Sans', sans-serif"
                fontWeight="900"
                fontSize="76"
                textAnchor="middle"
                dominantBaseline="central"
                fill="#1e1b4b"
              >
                L
              </text>
              <text
                x="394"
                y="88"
                fontFamily="'Plus Jakarta Sans', sans-serif"
                fontWeight="900"
                fontSize="76"
                textAnchor="middle"
                dominantBaseline="central"
                fill="url(#resinIndigo)"
                stroke="#18181b"
                strokeWidth="6"
                paintOrder="stroke fill"
                strokeLinejoin="round"
              >
                L
              </text>
              <text
                x="394"
                y="88"
                fontFamily="'Plus Jakarta Sans', sans-serif"
                fontWeight="900"
                fontSize="76"
                textAnchor="middle"
                dominantBaseline="central"
                fill="url(#halftoneDots)"
              >
                L
              </text>
            </g>
            <g transform={`translate(${402 + cursor.x * 3.2} ${116 + cursor.y * 2.2}) rotate(12)`}>
              {[0, 72, 144, 216, 288].map((deg) => (
                <ellipse
                  key={deg}
                  cx="0"
                  cy="-7.5"
                  rx="4.6"
                  ry="6.8"
                  transform={`rotate(${deg})`}
                  fill="url(#resinCrimson)"
                  stroke="#18181b"
                  strokeWidth="1.9"
                />
              ))}
              <circle r="4.2" fill="url(#brushedGoldFoil)" stroke="#18181b" strokeWidth="1.9" />
            </g>
          </motion.g>

          {/* i */}
          <motion.g {...springIn(9)}>
            <g transform={`translate(${426 + cursor.x * 2.2} ${90 + cursor.y * 1.6}) rotate(3)`}>
              <rect x="-6.5" y="-9" width="17" height="40" rx="8.5" fill="#0f172a" />
              <rect x="-8.5" y="-12" width="17" height="40" rx="8.5" fill="url(#resinBlue)" stroke="#18181b" strokeWidth="3" />
              <path
                d="M0,-42 Q2,-28 15,-27 Q2,-26 0,-12 Q-2,-26 -15,-27 Q-2,-28 0,-42 Z"
                fill="url(#resinIndigo)"
                stroke="#18181b"
                strokeWidth="2.6"
                strokeLinejoin="round"
              />
              <rect x="11" y="-12" width="5.5" height="5.5" fill="#34d399" stroke="#18181b" strokeWidth="1.5" />
            </g>
          </motion.g>

          {/* O (Final) — Dynamic Anisotropic Reflection Vinyl Record */}
          <motion.g {...springIn(10)}>
            <g transform={`translate(${468 + cursor.x * 2.8} ${86 + cursor.y * 1.8}) rotate(${-8 + vinylAngle})`}>
              <circle cx="2" cy="4" r="30" fill="#09090b" />
              <circle r="30" fill="url(#vinylSheen)" stroke="#18181b" strokeWidth="3" />
              <circle r="23" fill="none" stroke="rgba(255,255,255,0.24)" strokeWidth="1" />
              <circle r="17" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
              <path d="M-24,-10 A26,26 0 0 1 12,-23 L6,-12 A13,13 0 0 0 -12,-5 Z" fill="rgba(255,255,255,0.18)" />
              <circle r="11" fill="url(#brushedGoldFoil)" stroke="#18181b" strokeWidth="2.4" />
              <circle r="3.4" fill="#18181b" />
              <path d="M-8,-14 Q4,-23 17,-10" fill="none" stroke="#fef08a" strokeWidth="2.5" strokeLinecap="round" />
            </g>
          </motion.g>

          {/* LAYER 4: Unified Unbroken Glossy Vinyl Laminate Reflection Masked Strictly to Sticker Contour */}
          <g pointerEvents="none" mask="url(#stickerGlossMask)" style={{ mixBlendMode: 'screen' }}>
            <rect x="40" y="-12" width="520" height="178" fill="url(#vinylGlare)" />
          </g>
        </g>
      </svg>
      </motion.div>
    </div>
  );
}
