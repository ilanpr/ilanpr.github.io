import { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, ChevronLeft, ChevronRight, ExternalLink, Play } from 'lucide-react';

export function FoldCarousel({ items, mode = 'engineering', motionEnabled = true, onOpenMedia }) {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);

  const current = items[index];
  const step = (delta) => {
    setDirection(delta);
    setIndex((prev) => (prev + delta + items.length) % items.length);
  };

  return (
    <div className="fold-carousel">
      {/* 21st.dev Expanding Flex Strip directly serves as the visual media gallery (no duplicate thumbnail or nested card) */}
      {mode === 'design' ? (
        <div className="flex-expand-strip" role="tablist" aria-label="Design previews">
          {items.map((item, i) => {
            const isActive = i === index;
            const thumbSrc = item.type === 'video' ? item.poster : item.thumb || item.src;
            return (
              <motion.button
                key={item.id}
                type="button"
                layout={motionEnabled}
                onClick={() => {
                  setDirection(i > index ? 1 : -1);
                  setIndex(i);
                }}
                transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                className={`flex-expand-item ${isActive ? 'is-expanded' : ''}`}
                aria-selected={isActive}
              >
                <img src={thumbSrc} alt={item.title} className="flex-expand-img" />
                <div className="flex-expand-scrim" aria-hidden="true" />
                {isActive && item.type === 'video' && (
                  <span className="flex-expand-video-badge">
                    <Play size={10} /> Video
                  </span>
                )}
                {isActive && (
                  <motion.span
                    initial={motionEnabled ? { opacity: 0, y: 6 } : { opacity: 1 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex-expand-label"
                  >
                    {item.title}
                  </motion.span>
                )}
              </motion.button>
            );
          })}
        </div>
      ) : (
        <div className="eng-index-strip" role="tablist" aria-label="Engineering projects">
          {items.map((item, i) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={i === index}
              className={`eng-index-tab ${i === index ? 'is-active' : ''}`}
              onClick={() => {
                setDirection(i > index ? 1 : -1);
                setIndex(i);
              }}
            >
              <span className="eng-index-num">{String(i + 1).padStart(2, '0')}</span>
              <span>{item.title.split(' ')[0]}</span>
            </button>
          ))}
        </div>
      )}

      {/* Borderless editorial detail view (no card-inside-card) */}
      <motion.div
        key={current.id}
        className="fold-editorial-body"
        initial={motionEnabled ? { opacity: 0, x: direction * 14 } : { opacity: 1 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: motionEnabled ? 0.26 : 0.01, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="fold-editorial-head">
          <strong className="fold-editorial-title">{current.title}</strong>
          <span className="fold-editorial-tag">{current.status || current.category}</span>
        </div>

        <p className="fold-editorial-summary">{current.summary}</p>

        <div className="fold-editorial-stack">
          {(current.stack || current.tools || []).join(' · ')}
        </div>

        <div className="fold-editorial-actions">
          {mode === 'engineering' && current.repoUrl && (
            <a
              href={current.repoUrl}
              target="_blank"
              rel="noreferrer"
              className="split-pill-cta is-inline"
            >
              <span className="split-pill-label">View Source</span>
              <span className="split-pill-disc" aria-hidden="true">
                <ExternalLink size={13} />
              </span>
            </a>
          )}
          {mode === 'engineering' && current.secondaryUrl && (
            <a
              href={current.secondaryUrl}
              target="_blank"
              rel="noreferrer"
              className="editorial-text-link"
            >
              {current.secondaryLabel || 'Repo'} <ExternalLink size={12} />
            </a>
          )}
          {mode === 'design' && (
            <button
              type="button"
              className="split-pill-cta is-inline"
              onClick={() => onOpenMedia(current)}
            >
              <span className="split-pill-label">Inspect Work</span>
              <span className="split-pill-disc" aria-hidden="true">
                <ArrowRight size={14} />
              </span>
            </button>
          )}

          <div className="fold-arrows">
            <button
              type="button"
              className="icon-circle-btn"
              onClick={() => step(-1)}
              aria-label="Previous item"
            >
              <ChevronLeft size={15} />
            </button>
            <button
              type="button"
              className="icon-circle-btn"
              onClick={() => step(1)}
              aria-label="Next item"
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
