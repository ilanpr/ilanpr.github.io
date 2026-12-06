import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  ChevronDownIcon,
  PlayIcon,
} from '@heroicons/react/24/outline';
import { PROJECTS } from '../data/portfolioData.js';
import { LiquidButton, RollingCounter } from './MotionPrimitives.jsx';

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function mixHexColor(aHex, bHex, t) {
  const a = hexToRgb(aHex);
  const b = hexToRgb(bHex);
  const r = Math.round(a[0] + (b[0] - a[0]) * t);
  const g = Math.round(a[1] + (b[1] - a[1]) * t);
  const bl = Math.round(a[2] + (b[2] - a[2]) * t);
  return `rgb(${r}, ${g}, ${bl})`;
}

// Solid-color 3D page bands (smoothly emerging tilted 3D page runway over solid backgrounds)
function buildSolidPageBands(driveItems = []) {
  const budapest = driveItems.find((d) => d.name?.toLowerCase().includes('budapest') || d.category === 'Budapest');
  const hima = driveItems.find((d) => d.category === 'HIMATEKKOM');
  const impact = driveItems.find((d) => d.category === 'Impact');

  return [
    {
      id: 'page-aerosense',
      zPos: 0.12,
      bg: '#fff7ed',
      ink: '#18181b',
      accent: '#ea580c',
      tag: 'Engineering',
      title: PROJECTS.engineering[0].title,
      blurb: 'Air quality sensor dashboard with live metrics and helper assistant.',
      tags: ['JavaScript', 'AIoT', 'Dashboard'],
      image: '/assets/laptop-explainer-poster.webp',
      repoUrl: PROJECTS.engineering[0].repoUrl,
    },
    {
      id: 'page-anakonda',
      zPos: 0.27,
      bg: '#ea580c',
      ink: '#fffbf5',
      accent: '#fde047',
      tag: 'Visual Design',
      title: PROJECTS.design[0].title,
      blurb: 'Editorial sports recap layouts for HIMATEKKOM ITS.',
      tags: ['Figma', 'Art Direction'],
      image: PROJECTS.design[0].thumb || PROJECTS.design[0].src,
      mediaItem: PROJECTS.design[0],
    },
    {
      id: 'page-budapest',
      zPos: 0.42,
      bg: '#2563eb',
      ink: '#ffffff',
      accent: '#fde68a',
      tag: 'Drive Series',
      title: 'Budapest Posters',
      blurb: 'Expressive type and color poster series synced from Drive.',
      tags: ['Typography', 'Poster'],
      image: budapest?.src || PROJECTS.design[1].thumb,
      mediaItem: budapest || PROJECTS.design[1],
    },
    {
      id: 'page-spots',
      zPos: 0.57,
      bg: '#10b981',
      ink: '#091812',
      accent: '#ffffff',
      tag: 'Mobile App',
      title: PROJECTS.engineering[1].title,
      blurb: 'Cross-platform Flutter location client backed by Supabase.',
      tags: ['Flutter', 'Dart', 'Supabase'],
      image: hima?.src || PROJECTS.design[2].thumb,
      repoUrl: PROJECTS.engineering[1].repoUrl,
    },
    {
      id: 'page-vision',
      zPos: 0.72,
      bg: '#fde047',
      ink: '#18181b',
      accent: '#dc2626',
      tag: 'Vision & C++',
      title: 'Car Detection & Physics',
      blurb: 'Real-time frame detection and rigid body C++ simulation.',
      tags: ['Python', 'C++', 'OpenCV'],
      image: impact?.src || PROJECTS.design[3].poster,
      repoUrl: PROJECTS.engineering[2].repoUrl,
    },
    {
      id: 'page-motion',
      zPos: 0.87,
      bg: '#18181b',
      ink: '#fafaf9',
      accent: '#fb923c',
      tag: 'Motion Reel',
      title: PROJECTS.design[4].title,
      blurb: 'Rhythmic audio interface animation study.',
      tags: ['UI Motion', 'After Effects'],
      image: PROJECTS.design[4].poster,
      mediaItem: PROJECTS.design[4],
      isVideo: true,
    },
  ];
}

export function FlythroughStage({
  active,
  flythroughProgressRef,
  driveItems = [],
  motionEnabled = true,
  onOpenMedia,
  onStepStation,
  onJumpArchive,
}) {
  const stageRef = useRef(null);
  const perspRef = useRef(null);
  const panelElsRef = useRef([]);
  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const pointerSmoothRef = useRef({ x: 0, y: 0 });
  const [nearestIdx, setNearestIdx] = useState(0);
  const nearestRef = useRef(0);

  const bands = useMemo(() => buildSolidPageBands(driveItems), [driveItems]);

  useEffect(() => {
    if (!active) return undefined;

    const onPointerMove = (e) => {
      if (!motionEnabled) return;
      const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      pointerTargetRef.current.x = Math.max(-1, Math.min(1, nx));
      pointerTargetRef.current.y = Math.max(-1, Math.min(1, ny));
    };
    const onPointerLeave = () => {
      pointerTargetRef.current.x = 0;
      pointerTargetRef.current.y = 0;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave, { passive: true });

    let rafId = 0;

    const update = () => {
      const p = flythroughProgressRef.current ?? 0;

      pointerSmoothRef.current.x += (pointerTargetRef.current.x - pointerSmoothRef.current.x) * 0.12;
      pointerSmoothRef.current.y += (pointerTargetRef.current.y - pointerSmoothRef.current.y) * 0.12;
      const mx = motionEnabled ? pointerSmoothRef.current.x : 0;
      const my = motionEnabled ? pointerSmoothRef.current.y : 0;

      // Smooth optical rise + solid color blend across Signpost -> Flythrough -> Archive
      if (stageRef.current) {
        const entryT = Math.min(1, Math.max(0, p / 0.1));
        const exitT = Math.min(1, Math.max(0, (1 - p) / 0.1));
        const smoothEntry = entryT * entryT * (3 - 2 * entryT);
        const smoothExit = exitT * exitT * (3 - 2 * exitT);
        const stageAlpha = Math.min(smoothEntry, smoothExit);
        stageRef.current.style.opacity = stageAlpha.toFixed(3);

        // Continuous RGB interpolation between adjacent band colors
        let bgCol = bands[0].bg;
        if (p <= bands[0].zPos) {
          bgCol = bands[0].bg;
        } else if (p >= bands[bands.length - 1].zPos) {
          bgCol = bands[bands.length - 1].bg;
        } else {
          for (let i = 0; i < bands.length - 1; i++) {
            if (p >= bands[i].zPos && p <= bands[i + 1].zPos) {
              const span = bands[i + 1].zPos - bands[i].zPos;
              const t = (p - bands[i].zPos) / span;
              const s = t * t * (3 - 2 * t);
              bgCol = mixHexColor(bands[i].bg, bands[i + 1].bg, s);
              break;
            }
          }
        }
        stageRef.current.style.backgroundColor = bgCol;

        if (perspRef.current && motionEnabled) {
          const riseY = (1 - smoothEntry) * 56 - (1 - smoothExit) * 32;
          const stageScale = 0.94 + smoothEntry * 0.06 - (1 - smoothExit) * 0.04;
          perspRef.current.style.transform = `translate3d(${(mx * -10).toFixed(1)}px, ${(riseY + my * -8).toFixed(1)}px, 0px) scale(${stageScale.toFixed(3)})`;
        }
      }

      let bestIdx = 0;
      let bestDist = Infinity;

      for (let i = 0; i < bands.length; i++) {
        const el = panelElsRef.current[i];
        if (!el) continue;
        const b = bands[i];
        const rel = b.zPos - p;
        const absRel = Math.abs(rel);
        if (absRel < bestDist) {
          bestDist = absRel;
          bestIdx = i;
        }

        const tz = -rel * 2100;
        const ty = rel * 140 + my * -14;
        const tx = mx * 20;
        const rx = rel * 16 + my * -8.5;
        const ry = mx * 10.5;
        const scale = Math.max(0.72, 1 - absRel * 0.56);

        let opacity = 0;
        if (rel > -0.15 && rel < 0.36) {
          opacity = rel >= 0 ? Math.max(0, 1 - rel / 0.36) : Math.max(0, 1 - -rel / 0.15);
        }

        const isInteractive = absRel < 0.09 && opacity > 0.5;
        el.style.opacity = opacity.toFixed(3);
        el.style.pointerEvents = isInteractive ? 'auto' : 'none';
        el.style.zIndex = String(Math.round(500 - absRel * 1000));
        el.style.transform = motionEnabled
          ? `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, ${tz.toFixed(1)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(${scale.toFixed(3)})`
          : `translate3d(0px, 0px, ${absRel < 0.09 ? 0 : -500}px)`;
      }

      if (bestIdx !== nearestRef.current) {
        nearestRef.current = bestIdx;
        setNearestIdx(bestIdx);
      }
      rafId = requestAnimationFrame(update);
    };

    rafId = requestAnimationFrame(update);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [active, bands, flythroughProgressRef, motionEnabled]);

  if (!active) return null;

  return (
    <motion.div
      ref={stageRef}
      className="solid-flythrough-stage"
      initial={false}
      exit={{ opacity: 0 }}
      transition={{ duration: motionEnabled ? 0.24 : 0.01, ease: [0.23, 1, 0.32, 1] }}
      aria-label="Solid color 3D page flythrough"
    >
      <div ref={perspRef} className="solid-flythrough-perspective">
        {bands.map((band, idx) => (
          <article
            key={band.id}
            ref={(el) => {
              panelElsRef.current[idx] = el;
            }}
            className="solid-page-sheet"
            style={{
              backgroundColor: band.bg,
              color: band.ink,
            }}
          >
            <div className="solid-page-grid">
              <div className="solid-page-copy">
                <span className="solid-page-tag" style={{ color: band.accent }}>
                  {band.tag}
                </span>
                <h2 className="solid-page-title">{band.title}</h2>
                <p className="solid-page-blurb">{band.blurb}</p>

                <div className="solid-page-tags">
                  {band.tags.map((t) => (
                    <span
                      key={t}
                      className="solid-page-chip"
                      style={{ borderColor: `${band.ink}33` }}
                    >
                      {t}
                    </span>
                  ))}
                </div>

                <div className="solid-page-actions">
                  {band.mediaItem ? (
                    <LiquidButton onClick={() => onOpenMedia(band.mediaItem)}>
                      <span>View project</span>
                      <ArrowUpRightIcon className="hi-xs" aria-hidden="true" />
                    </LiquidButton>
                  ) : (
                    <LiquidButton href={band.repoUrl} target="_blank" rel="noreferrer">
                      <span>Open GitHub</span>
                      <ArrowUpRightIcon className="hi-xs" aria-hidden="true" />
                    </LiquidButton>
                  )}
                </div>
              </div>

              <button
                type="button"
                className="solid-page-media"
                onClick={() =>
                  band.mediaItem
                    ? onOpenMedia(band.mediaItem)
                    : window.open(band.repoUrl, '_blank', 'noopener,noreferrer')
                }
                aria-label={`Open ${band.title}`}
              >
                <img src={band.image} alt={band.title} />
                {band.isVideo && (
                  <span className="solid-page-video-badge">
                    <PlayIcon className="hi-xs" aria-hidden="true" /> Video
                  </span>
                )}
              </button>
            </div>
          </article>
        ))}
      </div>

      <div className="solid-flythrough-dock">
        <button
          type="button"
          className="icon-frame-btn"
          onClick={() => onStepStation(Math.max(0, nearestIdx - 1), bands)}
          disabled={nearestIdx === 0}
          aria-label="Previous 3D page"
        >
          <ArrowLeftIcon className="hi-sm" aria-hidden="true" />
        </button>

        <span className="solid-flythrough-count">
          <RollingCounter value={`0${nearestIdx + 1}`} motionEnabled={motionEnabled} />
          <span> / 0{bands.length}</span>
        </span>

        <button
          type="button"
          className="icon-frame-btn"
          onClick={() =>
            nearestIdx === bands.length - 1
              ? onJumpArchive()
              : onStepStation(nearestIdx + 1, bands)
          }
          aria-label={nearestIdx === bands.length - 1 ? 'Open full archive' : 'Next 3D page'}
        >
          {nearestIdx === bands.length - 1 ? (
            <ChevronDownIcon className="hi-sm" aria-hidden="true" />
          ) : (
            <ArrowRightIcon className="hi-sm" aria-hidden="true" />
          )}
        </button>
      </div>
    </motion.div>
  );
}
