import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';

/* React Bits: BlurText (crisp, fast, human spring reveal — zero cipher scramble) */
export function BlurText({ text, className = '', motionEnabled = true, delay = 0 }) {
  const words = String(text).split(' ');
  return (
    <span className={`rb-blur-text ${className}`}>
      {words.map((word, idx) => (
        <motion.span
          key={`${word}-${idx}`}
          style={{ display: 'inline-block', marginRight: idx === words.length - 1 ? 0 : '0.25em' }}
          initial={
            motionEnabled
              ? { opacity: 0, filter: 'blur(4px)', y: 10 }
              : { opacity: 1, filter: 'blur(0px)', y: 0 }
          }
          animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
          transition={
            motionEnabled
              ? { type: 'spring', stiffness: 360, damping: 28, delay: delay + idx * 0.025 }
              : { duration: 0.01 }
          }
        >
          {word}
        </motion.span>
      ))}
    </span>
  );
}

/* React Bits: MagneticAction (subtle spring pointer attraction) */
export function MagneticAction({ children, strength = 5, motionEnabled = true, className = '' }) {
  const ref = useRef(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const onMove = (e) => {
    if (!motionEnabled || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setOffset({ x: nx * strength, y: ny * strength });
  };

  return (
    <motion.div
      ref={ref}
      className={`magnetic-wrap ${className}`}
      onMouseMove={onMove}
      onMouseLeave={() => setOffset({ x: 0, y: 0 })}
      animate={{ x: offset.x, y: offset.y }}
      transition={{ type: 'spring', stiffness: 360, damping: 24, mass: 0.45 }}
    >
      {children}
    </motion.div>
  );
}

/* Animate UI: SlidingTabs (spring layoutId capsule pill or underline indicator) */
export function SlidingTabs({
  tabs,
  activeId,
  onSelect,
  layoutId = 'sliding-tab-pill',
  variant = 'pill',
  motionEnabled = true,
  className = '',
  ariaLabel = 'Section navigation',
}) {
  return (
    <div
      className={`animate-sliding-tabs variant-${variant} ${className}`}
      role="tablist"
      aria-label={ariaLabel}
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeId;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            className={`animate-sliding-tab ${isActive ? 'is-active' : ''}`}
            onClick={() => onSelect(tab.id)}
          >
            {isActive && (
              <motion.span
                layoutId={layoutId}
                className={variant === 'pill' ? 'animate-sliding-pill' : 'animate-sliding-rule'}
                transition={
                  motionEnabled
                    ? { type: 'spring', stiffness: 460, damping: 32 }
                    : { duration: 0.01 }
                }
              />
            )}
            <span className="animate-sliding-tab-label">{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/* Animate UI: RollingCounter */
export function RollingCounter({ value, className = '', motionEnabled = true }) {
  const str = String(value);
  return (
    <span className={`rolling-counter ${className}`} aria-live="polite">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={str}
          className="rolling-counter-val"
          initial={motionEnabled ? { y: 10, opacity: 0 } : { y: 0, opacity: 1 }}
          animate={{ y: 0, opacity: 1 }}
          exit={motionEnabled ? { y: -10, opacity: 0 } : { y: 0, opacity: 0 }}
          transition={{ duration: motionEnabled ? 0.18 : 0.01, ease: [0.23, 1, 0.32, 1] }}
        >
          {str}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/* Tactile Physical Keycap Concentric Button (matched to 3D enamel/clay artstyle) */
export function LiquidButton({
  children,
  onClick,
  href,
  target,
  rel,
  variant = 'solid',
  className = '',
  ariaLabel,
}) {
  const cls = `concentric-btn concentric-btn-${variant} ${className}`;
  const inner = (
    <span className="concentric-btn-shell">
      <span className="concentric-btn-fill" aria-hidden="true" />
      <span className="concentric-btn-content">{children}</span>
    </span>
  );
  if (href) {
    return (
      <a href={href} target={target} rel={rel} className={cls} aria-label={ariaLabel}>
        {inner}
      </a>
    );
  }
  return (
    <button type="button" onClick={onClick} className={cls} aria-label={ariaLabel}>
      {inner}
    </button>
  );
}

/* Tactile Enameled Sign Plaque Frame with subtle live 3D mouse-look parallax */
export function UnlumenFrame({ children, className = '', as = 'article', tone = 'cream', ...rest }) {
  const Comp = as === 'div' ? motion.div : motion.article;
  const frameRef = useRef(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const handleMove = (e) => {
    if (!frameRef.current) return;
    const rect = frameRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    setTilt({ rx: ny * -5.5, ry: nx * 6.5 });
  };

  return (
    <Comp
      ref={frameRef}
      onMouseMove={handleMove}
      onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
      className={`tactile-plaque tone-${tone} ${className}`}
      style={{
        transformPerspective: 920,
      }}
      animate={{ rotateX: tilt.rx, rotateY: tilt.ry }}
      transition={{ type: 'spring', stiffness: 260, damping: 24, mass: 0.5 }}
      {...rest}
    >
      <div className="tactile-plaque-tray">{children}</div>
    </Comp>
  );
}
