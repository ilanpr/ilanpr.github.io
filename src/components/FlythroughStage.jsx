import { useEffect, useMemo, useRef } from 'react';
import { motion } from 'motion/react';
import { PROJECTS } from '../data/portfolioData.js';
import CircularCarousel from './reactbits/CircularCarousel.jsx';

// Featured card data, adapted for the circular carousel.
function buildFeaturedProjects(driveItems = []) {
  const budapest = driveItems.find((d) => d.name?.toLowerCase().includes('budapest') || d.category === 'Budapest');

  return [
    {
      title: PROJECTS.engineering[0].title,
      blurb: 'Air-quality sensor dashboard tracking live metrics and alerts.',
      image: '/assets/aerosense-dashboard-cover.svg',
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
  entering,
  isMobile,
  flythroughProgressRef,
  driveItems = [],
  motionEnabled = true,
  onOpenMedia,
}) {
  const stageRef = useRef(null);
  const bands = useMemo(() => buildFeaturedProjects(driveItems), [driveItems]);
  const items = useMemo(
    () =>
      bands.map((band) => ({
        src: band.image,
        alt: band.title,
        title: band.title,
        subtitle: band.blurb,
      })),
    [bands]
  );

  useEffect(() => {
    if (!active) return undefined;
    let rafId = 0;

    const update = () => {
      const p = flythroughProgressRef.current ?? 0;
      if (stageRef.current) {
        const entryT = Math.min(1, Math.max(0, p / 0.1));
        const exitT = Math.min(1, Math.max(0, (1 - p) / 0.1));
        const smoothEntry = entryT * entryT * (3 - 2 * entryT);
        const smoothExit = exitT * exitT * (3 - 2 * exitT);
        const stageAlpha = Math.min(smoothEntry, smoothExit);
        stageRef.current.style.opacity = (entering ? 1 : stageAlpha).toFixed(3);
      }
      rafId = requestAnimationFrame(update);
    };

    rafId = requestAnimationFrame(update);
    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [active, entering, flythroughProgressRef]);

  if (!active) return null;

  const openProject = (item, index) => {
    const band = bands[index];
    if (!band) return;
    if (band.mediaItem) onOpenMedia(band.mediaItem);
    else if (band.repoUrl) window.open(band.repoUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <motion.div
      ref={stageRef}
      className={`solid-flythrough-stage${motionEnabled ? '' : ' is-static'}${entering && motionEnabled ? ' is-entering' : ''}`}
      initial={false}
      exit={{ opacity: 0 }}
      transition={{ duration: motionEnabled ? 0.24 : 0.01, ease: [0.23, 1, 0.32, 1] }}
      role="region"
      aria-label="Featured project carousel"
    >
      <div className="featured-warp-field" aria-hidden="true" />
      <CircularCarousel
        className="featured-reactbits-carousel"
        style={{ width: 'min(100%, 1160px)', height: 'min(88vh, 900px)' }}
        items={items}
        preset="cylinder"
        intro="none"
        cardWidth={isMobile ? 250 : 410}
        aspectRatio={1.18}
        gap={24}
        autoplay={motionEnabled ? 'drift' : 'off'}
        speed={16}
        draggable={motionEnabled}
        momentum={0.62}
        snap
        pauseOnHover
        focusOnClick
        parallax={motionEnabled ? 0.2 : 0}
        stretch={motionEnabled ? 0.3 : 0}
        depthFade={0.35}
        fadeColor="#170f24"
        innerShade={0.52}
        cornerRadius={14}
        captions
        onItemClick={openProject}
      />
    </motion.div>
  );
}
