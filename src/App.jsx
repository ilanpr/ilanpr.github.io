import { Suspense, lazy, useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { AnimatePresence, LayoutGroup, MotionConfig, motion } from 'motion/react';
import { CV_DATA, SIGN_STOPS } from './data/portfolioData.js';
import { SEEDED_DRIVE_ITEMS } from './data/drivePortfolio.js';
import { syncPortfolioDrive } from './services/googleDriveSync.js';
import { HeroPortfolioWordmark } from './components/HeroPortfolioWordmark.jsx';

const PortfolioCanvas = lazy(() =>
  import('./scene/PortfolioCanvas.jsx').then((m) => ({ default: m.PortfolioCanvas }))
);
const FlythroughStage = lazy(() =>
  import('./components/FlythroughStage.jsx').then((m) => ({ default: m.FlythroughStage }))
);
const ProjectsShowcase = lazy(() =>
  import('./components/ProjectsShowcase.jsx').then((m) => ({ default: m.ProjectsShowcase }))
);
const MediaModal = lazy(() =>
  import('./components/MediaModal.jsx').then((m) => ({ default: m.MediaModal }))
);
const CvModal = lazy(() =>
  import('./components/CvModal.jsx').then((m) => ({ default: m.CvModal }))
);

gsap.registerPlugin(useGSAP, ScrollTrigger);

export function App() {
  const containerRef = useRef(null);
  const heroTrackRef = useRef(null);
  const heroTopRef = useRef(null);
  const heroBottomRef = useRef(null);
  const flythroughTrackRef = useRef(null);
  const showcaseRef = useRef(null);
  const archiveLoadRef = useRef(null);
  const scrollTweenRef = useRef(null);
  const transitionRequestIdRef = useRef(0);
  const scrollProgressRef = useRef(0);
  const flythroughProgressRef = useRef(0);

  const [activeIndex, setActiveIndex] = useState(0);
  const [portfolioVisible, setPortfolioVisible] = useState(true);
  const [act, setAct] = useState('signpost'); // 'signpost' | 'flythrough' | 'archive'
  const [isMobile, setIsMobile] = useState(() => window.innerWidth <= 768);
  const [motionEnabled] = useState(
    () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const [driveItems, setDriveItems] = useState(SEEDED_DRIVE_ITEMS);
  const [driveLiveSynced, setDriveLiveSynced] = useState(false);
  const [cvOpen, setCvOpen] = useState(false);
  const [mediaItem, setMediaItem] = useState(null);
  const [archiveReady, setArchiveReady] = useState(false);
  const [featuredTransitionRequest, setFeaturedTransitionRequest] = useState(null);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const cancelProgrammaticScroll = () => {
      scrollTweenRef.current?.kill();
      scrollTweenRef.current = null;
      setFeaturedTransitionRequest(null);
    };
    const onKeyDown = (event) => {
      if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(event.key)) {
        cancelProgrammaticScroll();
      }
    };
    window.addEventListener('wheel', cancelProgrammaticScroll, { passive: true });
    window.addEventListener('touchstart', cancelProgrammaticScroll, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('wheel', cancelProgrammaticScroll);
      window.removeEventListener('touchstart', cancelProgrammaticScroll);
      window.removeEventListener('keydown', onKeyDown);
      cancelProgrammaticScroll();
    };
  }, []);

  useLayoutEffect(() => {
    if (!featuredTransitionRequest) return undefined;
    const scrollPosition = { y: window.scrollY };
    const timeline = gsap.timeline({
      onComplete: () => {
        scrollTweenRef.current = null;
        setFeaturedTransitionRequest(null);
      },
    });
    timeline.to(scrollPosition, {
      y: featuredTransitionRequest.targetY,
      duration: 1.5,
      ease: 'power2.inOut',
      onUpdate: () => window.scrollTo(0, scrollPosition.y),
    });
    scrollTweenRef.current = timeline;
    return () => timeline.kill();
  }, [featuredTransitionRequest]);

  useEffect(() => {
    const target = archiveLoadRef.current;
    if (!target) return undefined;
    if (!('IntersectionObserver' in window)) {
      setArchiveReady(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setArchiveReady(true);
          observer.disconnect();
        }
      },
      { rootMargin: '450px 0px' }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let active = true;
    syncPortfolioDrive().then((res) => {
      if (!active) return;
      setDriveItems(res.items);
      setDriveLiveSynced(res.liveSynced);
    });
    return () => {
      active = false;
    };
  }, []);

  useGSAP(
    () => {
      ScrollTrigger.create({
        trigger: '.scroll-track',
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
        onUpdate: (self) => {
          scrollProgressRef.current = self.progress;
          setPortfolioVisible(self.progress < 0.003);
          const idx = Math.round(self.progress * (SIGN_STOPS.length - 1));
          setActiveIndex(idx);
          if (self.progress < 0.995 && flythroughProgressRef.current <= 0.002) {
            setAct('signpost');
          }
        },
      });

      ScrollTrigger.create({
        trigger: '.flythrough-track',
        start: 'top bottom',
        end: 'bottom bottom',
        scrub: true,
        onUpdate: (self) => {
          flythroughProgressRef.current = self.progress;
          if (self.progress > 0.005 && self.progress < 0.995) {
            setAct('flythrough');
          } else if (self.progress <= 0.005) {
            setAct('signpost');
          }
        },
        onLeave: () => {
          flythroughProgressRef.current = 1;
          setAct('archive');
        },
        onEnterBack: () => {
          setAct('flythrough');
        },
      });

      // Choreographed GSAP scroll exit: clears navbar (scales down subtly & fades cleanly before Stop 1 zoom completes)
      if (motionEnabled) {
        const heroTl = gsap.timeline({
          scrollTrigger: {
            trigger: '.scroll-track',
            start: 'top top',
            end: () => `+=${Math.round(window.innerHeight * 0.24)}`,
            scrub: 0.25,
            onUpdate: (self) => {
              if (heroBottomRef.current) {
                heroBottomRef.current.style.pointerEvents = self.progress < 0.28 ? 'auto' : 'none';
              }
            },
          },
        });

        heroTl
          .to(
            '.hero-portfolio-art',
            {
              y: 22,
              rotationX: 16,
              scale: 0.84,
              opacity: 0,
              filter: 'blur(6px)',
              ease: 'power2.in',
              duration: 1,
            },
            0
          )
          .to(
            '.hero-bottom-bar',
            {
              y: 28,
              scale: 0.9,
              opacity: 0,
              ease: 'power2.in',
              duration: 0.7,
            },
            0
          );
      }
    },
    { scope: containerRef, dependencies: [motionEnabled] }
  );

  const jumpToStop = (index) => {
    scrollTweenRef.current?.kill();
    scrollTweenRef.current = null;
    setFeaturedTransitionRequest(null);
    const trackEl = heroTrackRef.current;
    const trackSpan = trackEl ? Math.max(0, trackEl.offsetHeight - window.innerHeight) : 0;
    const targetY = (index / (SIGN_STOPS.length - 1)) * trackSpan;
    window.scrollTo({
      top: targetY,
      behavior: motionEnabled ? 'smooth' : 'auto',
    });
  };

  const jumpToFlythrough = (fraction = 0.12) => {
    const flyEl = flythroughTrackRef.current;
    if (!flyEl) return;
    const startY = flyEl.offsetTop - window.innerHeight;
    const span = flyEl.offsetHeight;
    const targetY = Math.max(0, startY + span * fraction);
    scrollTweenRef.current?.kill();
    scrollTweenRef.current = null;
    setAct('flythrough');
    if (!motionEnabled) {
      setFeaturedTransitionRequest(null);
      window.scrollTo(0, targetY);
      return;
    }
    setFeaturedTransitionRequest({ id: ++transitionRequestIdRef.current, targetY });
  };

  const jumpToArchive = () => {
    scrollTweenRef.current?.kill();
    scrollTweenRef.current = null;
    setFeaturedTransitionRequest(null);
    setArchiveReady(true);
    archiveLoadRef.current?.scrollIntoView({
      behavior: motionEnabled ? 'smooth' : 'auto',
      block: 'start',
    });
  };

  const handleActNav = (id) => {
    if (id === 'signpost') jumpToStop(0);
    else if (id === 'flythrough') jumpToFlythrough(0.12);
    else if (id === 'archive') jumpToArchive();
  };

  const activeStop = SIGN_STOPS[activeIndex];
  const stopCode = String(activeIndex).padStart(2, '0');
  const showPortfolioWordmark = act === 'signpost' && portfolioVisible;

  return (
    <MotionConfig reducedMotion={motionEnabled ? 'user' : 'always'}>
      <LayoutGroup>
        <div ref={containerRef}>
          <div className="scene-loading-backdrop" aria-hidden="true" />
          <Suspense fallback={null}>
            <PortfolioCanvas
              scrollProgressRef={scrollProgressRef}
              isMobile={isMobile}
              motionEnabled={motionEnabled}
              onSelectStop={jumpToStop}
            />
          </Suspense>

          {/* Quiet text navigation keeps the 3D scene in front. */}
          <header className={`studio-header ${act === 'signpost' && activeIndex > 0 ? 'is-scene-active' : ''}`}>
            <button type="button" className="studio-brand-text" onClick={() => jumpToStop(0)}>
              ILAN PRASOJO
            </button>

            <nav className="studio-nav-text" aria-label="Main sections">
              {[
                { id: 'signpost', label: 'Overview' },
                { id: 'flythrough', label: 'Featured' },
                { id: 'archive', label: 'Archive' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={act === item.id ? 'is-active' : ''}
                  onClick={() => handleActNav(item.id)}
                  aria-current={act === item.id ? 'page' : undefined}
                >
                  {item.label}
                </button>
              ))}
            </nav>

            <button
              type="button"
              className="studio-cv-text"
              onClick={() => setCvOpen(true)}
            >
              CV <span aria-hidden="true">↗</span>
            </button>
          </header>

          {/* Act I Stop 0: Kept mounted so GSAP ScrollTrigger remains bound across Signpost/3D Pages/Archive jumps */}
          <motion.section
            ref={heroTopRef}
            className="hero-top-stage"
            aria-label="Portfolio Hero"
            aria-hidden={!showPortfolioWordmark}
            initial={false}
            animate={{ opacity: showPortfolioWordmark ? 1 : 0 }}
            transition={{ duration: motionEnabled ? 0.22 : 0.01, ease: [0.23, 1, 0.32, 1] }}
            style={{ pointerEvents: showPortfolioWordmark ? 'auto' : 'none' }}
          >
            <HeroPortfolioWordmark motionEnabled={motionEnabled} />

            <div ref={heroBottomRef} className="hero-bottom-bar">
              <button type="button" className="hero-text-action" onClick={() => jumpToFlythrough(0.12)}>
                Explore works <span aria-hidden="true">↘</span>
              </button>
            </div>
          </motion.section>

          {/* Text-only chapter copy leaves the animated 3D scene unobstructed. */}
          <AnimatePresence mode="wait">
            {act === 'signpost' && activeIndex > 0 && (
              <motion.section
                key={activeStop.id}
                className="stage-copy"
                aria-label={activeStop.heading || activeStop.label}
                initial={motionEnabled ? { opacity: 0, y: 12 } : { opacity: 1 }}
                animate={{ opacity: 1, y: 0 }}
                exit={motionEnabled ? { opacity: 0, y: -8 } : { opacity: 0 }}
                transition={{ duration: motionEnabled ? 0.22 : 0.01, ease: [0.23, 1, 0.32, 1] }}
              >
                <p className="stage-copy-eyebrow">{stopCode} / {activeStop.eyebrow || activeStop.label}</p>
                <h2 className={`stage-copy-heading${activeStop.id === 'about' ? ' is-handwritten' : ''}`}>
                  {activeStop.id === 'about' ? CV_DATA.name : activeStop.heading || activeStop.label}
                </h2>
                <p className="stage-copy-summary">{activeStop.summary}</p>

                {activeStop.id === 'about' && (
                  <p className="stage-copy-detail">Computer Engineering · ITS Surabaya</p>
                )}

                {activeStop.id === 'cv' && (
                  <div className="stage-copy-list">
                    {CV_DATA.organizations.slice(0, 2).map((org) => (
                      <p key={org.organization}>
                        <strong>{org.organization}</strong>
                        <span>{org.role} · {org.period}</span>
                      </p>
                    ))}
                  </div>
                )}

                <div className="stage-copy-links">
                  {activeStop.id === 'contact' ? (
                    <>
                      <a href={'mailto:' + CV_DATA.email}>{CV_DATA.email} <span aria-hidden="true">↗</span></a>
                      {CV_DATA.socials.map((soc) => (
                        <a key={soc.label} href={soc.url} target="_blank" rel="noreferrer">
                          {soc.label} <span aria-hidden="true">↗</span>
                        </a>
                      ))}
                    </>
                  ) : activeStop.id === 'cv' ? (
                    <button type="button" onClick={() => setCvOpen(true)}>Open CV <span aria-hidden="true">↗</span></button>
                  ) : activeStop.id === 'about' ? (
                    <button type="button" onClick={() => setCvOpen(true)}>Read my CV <span aria-hidden="true">↗</span></button>
                  ) : (
                    <button type="button" onClick={jumpToArchive}>View selected work <span aria-hidden="true">↗</span></button>
                  )}
                </div>
              </motion.section>
            )}
          </AnimatePresence>

          {/* Act II: Featured project carousel */}
          <Suspense fallback={null}>
            <AnimatePresence>
              {act === 'flythrough' && (
                <FlythroughStage
                  key="flythrough-stage"
                  active
                  entering={Boolean(featuredTransitionRequest)}
                  isMobile={isMobile}
                  flythroughProgressRef={flythroughProgressRef}
                  driveItems={driveItems}
                  motionEnabled={motionEnabled}
                  onOpenMedia={setMediaItem}
                />
              )}
            </AnimatePresence>
          </Suspense>

          {/* Act I Track */}
          <div ref={heroTrackRef} className="scroll-track" aria-label="Signpost chapters track">
            {SIGN_STOPS.map((stop) => (
              <div key={stop.id} id={`stop-${stop.id}`} className="scroll-stop-anchor" />
            ))}
          </div>

          {/* Act II Solid-Color 3D Page Flythrough Track */}
          <div
            ref={flythroughTrackRef}
            className="flythrough-track"
            aria-label="Solid 3D page flythrough track"
          />

          {/* Act III: Full Projects & Google Drive Archive */}
          <main ref={archiveLoadRef}>
            <Suspense fallback={null}>
              {archiveReady && (
                <ProjectsShowcase
                  sectionRef={showcaseRef}
                  driveItems={driveItems}
                  driveLiveSynced={driveLiveSynced}
                  motionEnabled={motionEnabled}
                  onOpenMedia={setMediaItem}
                  onOpenCv={() => setCvOpen(true)}
                  onBackToHero={() => jumpToStop(0)}
                />
              )}
            </Suspense>
          </main>

          <Suspense fallback={null}>
            {mediaItem && <MediaModal item={mediaItem} onClose={() => setMediaItem(null)} />}
            {cvOpen && <CvModal open onClose={() => setCvOpen(false)} />}
          </Suspense>
        </div>
      </LayoutGroup>
    </MotionConfig>
  );
}

export default App;
