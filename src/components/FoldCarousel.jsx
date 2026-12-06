import { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowUpRightIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  PlayIcon,
} from '@heroicons/react/24/outline';
import { LiquidButton, SlidingTabs } from './MotionPrimitives.jsx';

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
      {/* 21st.dev Expanding Flex Strip for visual media, Animate UI SlidingTabs for engineering */}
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
                    <PlayIcon className="hi-xs" aria-hidden="true" /> Video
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
        <SlidingTabs
          tabs={items.slice(0, 4).map((item, i) => ({
            id: String(i),
            label: item.title.split(' ')[0],
          }))}
          activeId={String(Math.min(index, 3))}
          onSelect={(id) => {
            const next = Number(id);
            setDirection(next > index ? 1 : -1);
            setIndex(next);
          }}
          layoutId="eng-inline-tab"
          motionEnabled={motionEnabled}
          className="eng-sliding-tabs"
          ariaLabel="Engineering project selector"
        />
      )}

      <motion.div
        key={current.id}
        className="fold-editorial-body"
        initial={motionEnabled ? { opacity: 0, x: direction * 12 } : { opacity: 1 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: motionEnabled ? 0.24 : 0.01, ease: [0.23, 1, 0.32, 1] }}
      >
        <div className="fold-editorial-head">
          <strong className="fold-editorial-title">{current.title}</strong>
          <span className="fold-editorial-tag">{current.status || current.category}</span>
        </div>

        <p className="fold-editorial-summary">{current.summary}</p>

        <div className="fold-editorial-stack">
          {(current.stack || current.tools || []).map((token) => (
            <span key={token} className="inline-meta-token">
              {token}
            </span>
          ))}
        </div>

        <div className="fold-editorial-actions">
          {mode === 'engineering' && current.repoUrl && (
            <LiquidButton href={current.repoUrl} target="_blank" rel="noreferrer">
              <span>Repository</span>
              <ArrowUpRightIcon className="hi-xs" aria-hidden="true" />
            </LiquidButton>
          )}
          {mode === 'engineering' && current.secondaryUrl && (
            <a
              href={current.secondaryUrl}
              target="_blank"
              rel="noreferrer"
              className="editorial-text-link"
            >
              <span>{current.secondaryLabel || 'Related'}</span>
              <ArrowUpRightIcon className="hi-xs" aria-hidden="true" />
            </a>
          )}
          {mode === 'design' && (
            <LiquidButton onClick={() => onOpenMedia(current)}>
              <span>Inspect work</span>
              <ArrowUpRightIcon className="hi-xs" aria-hidden="true" />
            </LiquidButton>
          )}

          <div className="fold-arrows">
            <button
              type="button"
              className="icon-frame-btn"
              onClick={() => step(-1)}
              aria-label="Previous item"
            >
              <ChevronLeftIcon className="hi-sm" aria-hidden="true" />
            </button>
            <button
              type="button"
              className="icon-frame-btn"
              onClick={() => step(1)}
              aria-label="Next item"
            >
              <ChevronRightIcon className="hi-sm" aria-hidden="true" />
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
