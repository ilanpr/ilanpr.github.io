import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { PROJECTS } from '../data/portfolioData.js';
import FlipCard from './reactbits/FlipCard.jsx';
import InfiniteSpiral from './reactbits/InfiniteSpiral.jsx';
import './FeaturedPresentation.css';

function buildFeaturedProjects(driveItems = []) {
  const budapest = driveItems.find((d) => d.name?.toLowerCase().includes('budapest') || d.category === 'Budapest');

  return [
    {
      title: PROJECTS.engineering[0].title,
      blurb: 'Air-quality sensor dashboard tracking live metrics and alerts.',
      image: '/assets/aerosense-dashboard-cover.webp',
      repoUrl: PROJECTS.engineering[0].repoUrl,
    },
    {
      title: PROJECTS.design[0].title,
      blurb: 'Event recap layouts designed for HIMATEKKOM ITS.',
      image: PROJECTS.design[0].thumb || PROJECTS.design[0].src,
      mediaItem: PROJECTS.design[0],
    },
    {
      title: 'Budapest Posters',
      blurb: 'Poster series stored in Portfolio Drive.',
      image: budapest?.src || PROJECTS.design[1].thumb,
      mediaItem: budapest || PROJECTS.design[1],
    },
    {
      title: PROJECTS.engineering[1].title,
      blurb: 'Flutter location client backed by Supabase.',
      image: '/assets/spots-feed-mobile.webp',
      repoUrl: PROJECTS.engineering[1].repoUrl,
    },
    {
      title: 'Car Detection & Physics',
      blurb: 'Python vehicle detection paired with C++ rigid-body physics.',
      image: '/assets/car-detection-result.webp',
      repoUrl: PROJECTS.engineering[2].repoUrl,
    },
    {
      title: PROJECTS.design[4].title,
      blurb: 'Audio player UI motion study.',
      image: PROJECTS.design[4].poster,
      mediaItem: PROJECTS.design[4],
    },
  ];
}

export function FlythroughStage({
  active,
  isMobile,
  flythroughProgressRef,
  driveItems = [],
  motionEnabled = true,
  onOpenMedia,
}) {
  const stageRef = useRef(null);
  const [selectedProjectIndex, setSelectedProjectIndex] = useState(null);
  const bands = useMemo(() => buildFeaturedProjects(driveItems), [driveItems]);
  const spiralItems = useMemo(
    () =>
      Array.from({ length: bands.length * 2 }, (_, index) => {
        const projectIndex = index % bands.length;
        const band = bands[projectIndex];
        return {
          id: `spiral-${projectIndex}-${index}`,
          src: band.image,
          alt: band.title,
          label: `Select ${band.title}`,
          projectIndex,
        };
      }),
    [bands]
  );

  useEffect(() => {
    if (!active) return undefined;
    let rafId = 0;

    const returnToSpiral = () => setSelectedProjectIndex(null);
    let touchStart = null;
    const handleTouchStart = (event) => {
      touchStart = event.touches?.[0]
        ? { x: event.touches[0].clientX, y: event.touches[0].clientY }
        : null;
    };
    const handleTouchMove = (event) => {
      if (!touchStart || !event.touches?.[0]) return;
      const dx = event.touches[0].clientX - touchStart.x;
      const dy = event.touches[0].clientY - touchStart.y;
      if (Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx) * 1.15) {
        returnToSpiral();
        touchStart = null;
      }
    };
    const handleKeyDown = (event) => {
      if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(event.key)) {
        returnToSpiral();
      }
    };
    window.addEventListener('wheel', returnToSpiral, { passive: true });
    window.addEventListener('scroll', returnToSpiral, { passive: true });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('keydown', handleKeyDown);

    const update = () => {
      const p = flythroughProgressRef.current ?? 0;
      if (stageRef.current) {
        const entryT = Math.min(1, Math.max(0, p / 0.14));
        const smoothEntry = entryT * entryT * (3 - 2 * entryT);
        const stageAlpha = smoothEntry;
        stageRef.current.style.opacity = stageAlpha.toFixed(3);
        const rise = motionEnabled ? (1 - smoothEntry) * 100 : 0;
        stageRef.current.style.transform = `translate3d(0, ${rise}%, 0)`;
        stageRef.current.style.pointerEvents = stageAlpha > 0.05 ? 'auto' : 'none';
      }
      rafId = requestAnimationFrame(update);
    };

    rafId = requestAnimationFrame(update);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('wheel', returnToSpiral);
      window.removeEventListener('scroll', returnToSpiral);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [active, flythroughProgressRef, motionEnabled]);

  if (!active) return null;

  const selectedProject = selectedProjectIndex === null ? null : bands[selectedProjectIndex];
  const openProject = (band) => {
    if (band.mediaItem) onOpenMedia(band.mediaItem);
    else if (band.repoUrl) window.open(band.repoUrl, '_blank', 'noopener,noreferrer');
  };
  const cardWidth = Math.min(isMobile ? 330 : 390, window.innerWidth * (isMobile ? 0.84 : 0.78));
  const cardHeight = Math.min(isMobile ? 460 : 560, window.innerHeight * (isMobile ? 0.68 : 0.72));

  return (
    <motion.div
      ref={stageRef}
      className={`solid-flythrough-stage${motionEnabled ? '' : ' is-static'}`}
      initial={false}
      exit={{ opacity: 0 }}
      transition={{ duration: motionEnabled ? 0.24 : 0.01, ease: [0.23, 1, 0.32, 1] }}
      role="region"
      aria-label="Featured projects"
    >
      <div className="featured-warp-field" aria-hidden="true" />
      <div className="featured-presentation">
        <AnimatePresence initial={false}>
          {selectedProject ? (
            <motion.div
              key={`reflective-${selectedProjectIndex}`}
              className="featured-reflective-view"
              initial={motionEnabled ? { opacity: 0, scale: 0.88, rotateY: -9, y: 18 } : false}
              animate={{ opacity: 1, scale: 1, rotateY: 0, y: 0 }}
              exit={motionEnabled ? { opacity: 0, scale: 1.04, rotateY: 8, y: -12 } : { opacity: 0 }}
              transition={{ duration: motionEnabled ? 0.44 : 0.01, ease: [0.22, 1, 0.36, 1] }}
            >
              <button
                type="button"
                className="featured-back-button"
                onClick={() => setSelectedProjectIndex(null)}
              >
                <span aria-hidden="true">←</span> Back to spiral
              </button>
              <FlipCard
                className="featured-reflective-card"
                width={cardWidth}
                height={cardHeight}
                radius={8}
                background="#171020"
                color="#fffaf0"
                axis="y"
                flipOnClick
                draggable={motionEnabled}
                tilt={motionEnabled}
                tiltMax={5}
                glare={motionEnabled}
                glareOpacity={0.12}
                hoverScale={1.015}
                perspective={1050}
                stiffness={185}
                damping={23}
                shadow
                shadowColor="#0b0610"
                shadowOpacity={0.5}
                ariaLabel={`${selectedProject.title} project card`}
                front={
                  <div className="featured-card-art">
                    <img src={selectedProject.image} alt={selectedProject.title} />
                    <span>Featured · {String(selectedProjectIndex + 1).padStart(2, '0')}</span>
                  </div>
                }
                back={
                  <div className="featured-card-details">
                    <p className="featured-card-kicker">Featured project</p>
                    <h2>{selectedProject.title}</h2>
                    <p className="featured-card-description">{selectedProject.blurb}</p>
                    <button
                      type="button"
                      className="featured-card-action"
                      onPointerDown={(event) => event.stopPropagation()}
                      onClick={() => openProject(selectedProject)}
                    >
                      {selectedProject.repoUrl ? 'View repository' : 'View project'}
                      <span aria-hidden="true">↗</span>
                    </button>
                    <span className="featured-card-hint">Tap the card to return to the artwork</span>
                  </div>
                }
              />
              <p className="featured-view-hint">Tap or drag the card to turn it</p>
            </motion.div>
          ) : (
            <motion.div
              key="infinite-spiral"
              className="featured-spiral-view"
              exit={motionEnabled ? { opacity: 0, scale: 1.08, filter: 'blur(8px)' } : { opacity: 0 }}
              transition={{ duration: motionEnabled ? 0.35 : 0.01, ease: [0.22, 1, 0.36, 1] }}
            >
              <InfiniteSpiral
                className="featured-infinite-spiral"
                items={spiralItems}
                animationMode="auto"
                speed={motionEnabled ? 0.32 : 0}
                direction="up"
                radius={isMobile ? 148 : 236}
                cardWidth={isMobile ? 100 : 148}
                cardHeight={isMobile ? 128 : 190}
                verticalSpacing={isMobile ? 158 : 232}
                perspective={1600}
                cardsPerTurn={6}
                cardTilt={-3}
                cardRadius={7}
                centerScale={1.05}
                edgeFade={0.52}
                edgeBlur={3}
                pauseOnHover={false}
                imageFit="contain"
                onSelect={(_, item) => setSelectedProjectIndex(item.projectIndex)}
              />
              <p className="featured-view-hint">Select a project to open its reflective card</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
