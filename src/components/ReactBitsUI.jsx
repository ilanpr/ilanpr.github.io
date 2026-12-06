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
              ? { opacity: 0, filter: 'blur(8px)', y: 18 }
              : { opacity: 1, filter: 'blur(0px)', y: 0 }
          }
          animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
          transition={
            motionEnabled
              ? { type: 'spring', bounce: 0.14, duration: 0.62, delay: delay + idx * 0.045 }
              : { duration: 0.01 }
          }
        >
          {word}
        </motion.span>
      ))}
    </span>
  );
}

export function TiltedCard({
  children,
  className = '',
  maxTilt = 10,
  scaleOnHover = 1.03,
  motionEnabled = true,
  ...rest
}) {
  const cardRef = useRef(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, hovering: false });

  const onMove = (e) => {
    if (!cardRef.current || !motionEnabled) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * maxTilt * 2,
      ry: (px - 0.5) * maxTilt * 2,
      gx: px * 100,
      gy: py * 100,
      hovering: true,
    });
  };

  const onLeave = () => {
    setTilt((prev) => ({ ...prev, rx: 0, ry: 0, hovering: false }));
  };

  return (
    <motion.div
      ref={cardRef}
      className={`rb-tilted-card ${className}`}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      animate={{
        rotateX: tilt.rx,
        rotateY: tilt.ry,
        scale: tilt.hovering && motionEnabled ? scaleOnHover : 1,
      }}
      transition={{ type: 'spring', stiffness: 320, damping: 24, mass: 0.6 }}
      style={{
        transformPerspective: 950,
        transformStyle: 'preserve-3d',
        '--glare-x': `${tilt.gx}%`,
        '--glare-y': `${tilt.gy}%`,
        '--glare-opacity': tilt.hovering ? 1 : 0,
      }}
      {...rest}
    >
      <div className="rb-tilted-glare" aria-hidden="true" />
      {children}
    </motion.div>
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
          <motion.button
            key={stop.id}
            type="button"
            className={`hud-pill ${isActive ? 'is-active' : ''}`}
            onClick={() => onSelect(idx)}
            whileHover={motionEnabled ? { scale: 1.07 } : undefined}
            whileTap={motionEnabled ? { scale: 0.96 } : undefined}
            transition={{ type: 'spring', stiffness: 460, damping: 28 }}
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
          </motion.button>
        );
      })}
    </nav>
  );
}
