import { useRef, useState } from 'react';
import { motion } from 'motion/react';

export function BlurText({ text, className = '', motionEnabled = true, delay = 0 }) {
  const words = String(text).split(' ');
  return (
    <span className={`rb-blur-text ${className}`}>
      {words.map((word, idx) => (
        <motion.span
          key={`${word}-${idx}`}
          style={{ display: 'inline-block', marginRight: idx === words.length - 1 ? 0 : '0.26em' }}
          initial={
            motionEnabled
              ? { opacity: 0, filter: 'blur(10px)', y: 12 }
              : { opacity: 1, filter: 'blur(0px)', y: 0 }
          }
          animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
          transition={{
            duration: motionEnabled ? 0.45 : 0.01,
            delay: motionEnabled ? delay + idx * 0.05 : 0,
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          {word}
        </motion.span>
      ))}
    </span>
  );
}

export function SpotlightCard({
  children,
  className = '',
  spotlightColor = 'rgba(56, 189, 248, 0.16)',
  ...rest
}) {
  const ref = useRef(null);
  const [coords, setCoords] = useState({ x: 50, y: 50, active: false });

  const handleMove = (e) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    setCoords({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
      active: true,
    });
  };

  return (
    <motion.article
      ref={ref}
      className={`rb-spotlight-card ${className}`}
      onMouseMove={handleMove}
      onMouseLeave={() => setCoords((prev) => ({ ...prev, active: false }))}
      style={{
        '--spot-x': `${coords.x}%`,
        '--spot-y': `${coords.y}%`,
        '--spot-color': spotlightColor,
        '--spot-opacity': coords.active ? 1 : 0,
      }}
      {...rest}
    >
      <div className="rb-spotlight-glow" aria-hidden="true" />
      <div className="rb-spotlight-inner">{children}</div>
    </motion.article>
  );
}

export function DockNav({ stops, activeIndex, onSelect, motionEnabled = true }) {
  return (
    <nav className="hud-nav" aria-label="Signpost chapters">
      {stops.map((stop, idx) => {
        const isActive = idx === activeIndex;
        return (
          <button
            key={stop.id}
            type="button"
            className={`hud-pill ${isActive ? 'is-active' : ''}`}
            onClick={() => onSelect(idx)}
          >
            {isActive && (
              <motion.span
                layoutId="hud-active-pill"
                className="hud-pill-bg"
                transition={
                  motionEnabled
                    ? { type: 'spring', stiffness: 420, damping: 34 }
                    : { duration: 0.01 }
                }
              />
            )}
            <span className="hud-pill-label">{stop.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
