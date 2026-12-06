import { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  PlayIcon,
} from '@heroicons/react/24/outline';
import { LiquidButton, SlidingTabs } from './MotionPrimitives.jsx';

export function FoldCarousel({
  items,
  mode = 'engineering',
  motionEnabled = true,
  onOpenMedia,
  onNextStop,
}) {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);

  const current = items[index];
  const step = (delta) => {
    setDirection(delta);
    setIndex((prev) => (prev + delta + items.length) % items.length);
  };

  if (mode === 'design') {
    const heroSrc = current.type === 'video' ? current.poster : current.src || current.thumb;
    return (
      <div className="fold-gallery">
        <button
          type="button"
          className="fold-gallery-stage"
          onClick={() => onOpenMedia(current)}
          aria-label={`Open ${current.title}`}
        >
          <motion.img
            key={current.id}
            src={heroSrc}
            alt={current.title}
            className="fold-gallery-hero-img"
            initial={motionEnabled ? { opacity: 0.35, scale: 1.03 } : { opacity: 1 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: motionEnabled ? 0.26 : 0.01, ease: [0.23, 1, 0.32, 1] }}
          />
          {current.type === 'video' && (
            <span className="flex-expand-video-badge">
              <PlayIcon className="hi-xs" aria-hidden="true" /> Video
            </span>
          )}
        </button>

        <div className="fold-thumb-strip" role="tablist" aria-label="Visual works">
          {items.map((item, i) => {
            const isActive = i === index;
            const thumbSrc = item.type === 'video' ? item.poster : item.thumb || item.src;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={item.title}
                onClick={() => {
                  setDirection(i > index ? 1 : -1);
                  setIndex(i);
                }}
                className={`fold-thumb-btn ${isActive ? 'is-active' : ''}`}
              >
                <img src={thumbSrc} alt="" />
              </button>
            );
          })}
        </div>

        <div className="fold-gallery-bar">
          <div className="fold-gallery-caption">
            <strong>{current.title}</strong>
          </div>
          <div className="fold-arrows">
            <button
              type="button"
              className="icon-frame-btn"
              onClick={() => step(-1)}
              aria-label="Previous work"
            >
              <ChevronLeftIcon className="hi-sm" aria-hidden="true" />
            </button>
            <button
              type="button"
              className="icon-frame-btn"
              onClick={() => step(1)}
              aria-label="Next work"
            >
              <ChevronRightIcon className="hi-sm" aria-hidden="true" />
            </button>
            {onNextStop && (
              <button
                type="button"
                className="stage-card-next-inline"
                onClick={onNextStop}
              >
                <span>Next</span>
                <ArrowRightIcon className="hi-xs" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fold-carousel">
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

      <motion.div
        key={current.id}
        className="fold-editorial-body"
        initial={motionEnabled ? { opacity: 0, x: direction * 10 } : { opacity: 1 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: motionEnabled ? 0.22 : 0.01, ease: [0.23, 1, 0.32, 1] }}
      >
        <div className="fold-editorial-head">
          <strong className="fold-editorial-title">{current.title}</strong>
        </div>

        <p className="fold-editorial-summary">{current.summary}</p>

        <div className="fold-editorial-actions">
          {current.repoUrl && (
            <LiquidButton href={current.repoUrl} target="_blank" rel="noreferrer">
              <span>GitHub</span>
              <ArrowUpRightIcon className="hi-xs" aria-hidden="true" />
            </LiquidButton>
          )}
          {current.secondaryUrl && (
            <a
              href={current.secondaryUrl}
              target="_blank"
              rel="noreferrer"
              className="editorial-text-link"
            >
              <span>Fork</span>
              <ArrowUpRightIcon className="hi-xs" aria-hidden="true" />
            </a>
          )}

          <div className="fold-arrows">
            <button
              type="button"
              className="icon-frame-btn"
              onClick={() => step(-1)}
              aria-label="Previous project"
            >
              <ChevronLeftIcon className="hi-sm" aria-hidden="true" />
            </button>
            <button
              type="button"
              className="icon-frame-btn"
              onClick={() => step(1)}
              aria-label="Next project"
            >
              <ChevronRightIcon className="hi-sm" aria-hidden="true" />
            </button>
            {onNextStop && (
              <button
                type="button"
                className="stage-card-next-inline"
                onClick={onNextStop}
              >
                <span>Next</span>
                <ArrowRightIcon className="hi-xs" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
