import { useState } from 'react';
import { motion } from 'motion/react';
import { ChevronLeft, ChevronRight, ExternalLink, Maximize2, Play } from 'lucide-react';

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
      {/* 21st.dev-style Expanding Flex Strip for visual design works */}
      {mode === 'design' && (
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
      )}

      <div className="fold-stage">
        <div className="fold-fan fold-fan-left" aria-hidden="true" />
        <div className="fold-fan fold-fan-right" aria-hidden="true" />
        <motion.div
          key={current.id}
          className="fold-slide"
          initial={
            motionEnabled
              ? { opacity: 0, rotateY: direction > 0 ? 14 : -14, x: direction * 20, scale: 0.97 }
              : { opacity: 1 }
          }
          animate={{ opacity: 1, rotateY: 0, x: 0, scale: 1 }}
          transition={{ duration: motionEnabled ? 0.36 : 0.01, ease: [0.22, 1, 0.36, 1] }}
        >
            {mode === 'design' && (
              <div style={{ position: 'relative' }}>
                <img
                  src={current.type === 'video' ? current.poster : current.thumb || current.src}
                  alt={current.title}
                  className="fold-media-thumb"
                />
                {current.type === 'video' && (
                  <span
                    style={{
                      position: 'absolute',
                      right: 10,
                      bottom: 10,
                      background: 'rgba(15,23,42,0.78)',
                      color: '#fff',
                      borderRadius: 999,
                      padding: '5px 10px',
                      fontSize: 11,
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                    }}
                  >
                    <Play size={12} /> Video
                  </span>
                )}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
              <strong style={{ fontFamily: 'var(--font-display)', fontSize: 18 }}>{current.title}</strong>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--accent)' }}>
                {current.status || current.category}
              </span>
            </div>

            <p style={{ margin: '8px 0 12px', fontSize: 14, lineHeight: 1.55, color: 'var(--ink-muted)' }}>
              {current.summary}
            </p>

            <div className="chip-list" style={{ marginBottom: 12 }}>
              {(current.stack || current.tools || []).map((tag) => (
                <span key={tag} className="chip">
                  {tag}
                </span>
              ))}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {mode === 'engineering' && current.repoUrl && (
                <a href={current.repoUrl} target="_blank" rel="noreferrer" className="btn-primary">
                  Source <ExternalLink size={13} />
                </a>
              )}
              {mode === 'engineering' && current.secondaryUrl && (
                <a href={current.secondaryUrl} target="_blank" rel="noreferrer" className="btn-ghost">
                  {current.secondaryLabel || 'Repo'} <ExternalLink size={13} />
                </a>
              )}
              {mode === 'design' && (
                <button type="button" className="btn-primary" onClick={() => onOpenMedia(current)}>
                  Inspect Work <Maximize2 size={13} />
                </button>
              )}
            </div>
          </motion.div>
      </div>

      <div className="fold-controls">
        <button
          type="button"
          className="btn-ghost"
          onClick={() => step(-1)}
          aria-label="Previous project"
          style={{ padding: '7px 10px' }}
        >
          <ChevronLeft size={16} />
        </button>

        <div className="fold-dots" role="tablist" aria-label="Project slides">
          {items.map((item, i) => (
            <button
              key={item.id}
              type="button"
              className={`fold-dot ${i === index ? 'is-active' : ''}`}
              aria-label={`Show ${item.title}`}
              aria-selected={i === index}
              onClick={() => {
                setDirection(i > index ? 1 : -1);
                setIndex(i);
              }}
            />
          ))}
        </div>

        <button
          type="button"
          className="btn-ghost"
          onClick={() => step(1)}
          aria-label="Next project"
          style={{ padding: '7px 10px' }}
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}
