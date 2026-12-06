import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { AnimatePresence, LayoutGroup, MotionConfig, motion } from 'motion/react';
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  CheckIcon,
  ClipboardDocumentIcon,
  DocumentTextIcon,
  EnvelopeIcon,
} from '@heroicons/react/24/outline';
import { CV_DATA, PROJECTS, SIGN_STOPS } from './data/portfolioData.js';
import { SEEDED_DRIVE_ITEMS } from './data/drivePortfolio.js';
import { syncPortfolioDrive } from './services/googleDriveSync.js';
import { FoldCarousel } from './components/FoldCarousel.jsx';
import { HeroPortfolioWordmark } from './components/HeroPortfolioWordmark.jsx';
import {
  LiquidButton,
  MagneticAction,
  RollingCounter,
  SlidingTabs,
  UnlumenFrame,
} from './components/MotionPrimitives.jsx';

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
  const flythroughTrackRef = useRef(null);
  const showcaseRef = useRef(null);
  const scrollProgressRef = useRef(0);
  const flythroughProgressRef = useRef(0);

  const [activeIndex, setActiveIndex] = useState(0);
  const [act, setAct] = useState('signpost'); // 'signpost' | 'flythrough' | 'archive'
  const [isMobile, setIsMobile] = useState(() => window.innerWidth <= 768);
  const [motionEnabled] = useState(
    () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const [driveItems, setDriveItems] = useState(SEEDED_DRIVE_ITEMS);
  const [driveLiveSynced, setDriveLiveSynced] = useState(false);
  const [cvOpen, setCvOpen] = useState(false);
  const [mediaItem, setMediaItem] = useState(null);
  const [copiedEmail, setCopiedEmail] = useState(false);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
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
    },
    { scope: containerRef }
  );

  const jumpToStop = (index) => {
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
    window.scrollTo({
      top: Math.max(0, startY + span * fraction),
      behavior: motionEnabled ? 'smooth' : 'auto',
    });
  };

  const stepFlythroughStation = (stationIdx, bands) => {
    const target = bands[stationIdx];
    if (!target) return;
    jumpToFlythrough(target.zPos);
  };

  const jumpToArchive = () => {
    showcaseRef.current?.scrollIntoView({
      behavior: motionEnabled ? 'smooth' : 'auto',
      block: 'start',
    });
  };

  const handleActNav = (id) => {
    if (id === 'signpost') jumpToStop(0);
    else if (id === 'flythrough') jumpToFlythrough(0.12);
    else if (id === 'archive') jumpToArchive();
  };

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CV_DATA.email);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      window.location.href = `mailto:${CV_DATA.email}`;
    }
  };

  const activeStop = SIGN_STOPS[activeIndex];
  const stopCode = String(activeIndex + 1).padStart(2, '0');

  return (
    <MotionConfig reducedMotion={motionEnabled ? 'user' : 'always'}>
      <LayoutGroup>
        <div ref={containerRef}>
          <Suspense fallback={null}>
            <PortfolioCanvas
              scrollProgressRef={scrollProgressRef}
              isMobile={isMobile}
              motionEnabled={motionEnabled}
              onSelectStop={jumpToStop}
            />
          </Suspense>

          {/* High-contrast crisp warm-pill Header readable over any sky or solid color */}
          <header className="studio-header">
            <button type="button" className="studio-brand-pill" onClick={() => jumpToStop(0)}>
              <span className="studio-brand-dot" aria-hidden="true" />
              <strong>Ilan Prasojo</strong>
            </button>

            <div className="studio-nav-pill">
              <SlidingTabs
                tabs={[
                  { id: 'signpost', label: 'Signpost' },
                  { id: 'flythrough', label: '3D Pages' },
                  { id: 'archive', label: 'Archive' },
                ]}
                activeId={act}
                onSelect={handleActNav}
                layoutId="top-act-pill"
                motionEnabled={motionEnabled}
                ariaLabel="Main sections"
              />
            </div>

            <button
              type="button"
              className="studio-cv-pill"
              onClick={() => setCvOpen(true)}
            >
              <span className="concentric-mini-badge" aria-hidden="true">
                <DocumentTextIcon className="hi-xs" />
              </span>
              <span>CV</span>
            </button>
          </header>

          {/* Subtle Left Chapter Rail during Signpost & Flythrough */}
          <AnimatePresence>
            {act !== 'archive' && (
              <motion.aside
                className="depth-rail"
                aria-label="Chapter rail"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: motionEnabled ? 0.2 : 0.01 }}
              >
                <div className="depth-rail-ticks">
                  {SIGN_STOPS.map((stop, idx) => {
                    const isCurrent = act === 'signpost' && activeIndex === idx;
                    return (
                      <button
                        key={stop.id}
                        type="button"
                        className={`depth-tick ${isCurrent ? 'is-active' : ''}`}
                        onClick={() => jumpToStop(idx)}
                        aria-label={`Jump to ${stop.label}`}
                        title={stop.label}
                      >
                        <span className="depth-tick-bar" aria-hidden="true" />
                        <span className="depth-tick-label">{stop.label}</span>
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    className={`depth-tick is-fly ${act === 'flythrough' ? 'is-active' : ''}`}
                    onClick={() => jumpToFlythrough(0.12)}
                    aria-label="3D Page Flythrough"
                  >
                    <span className="depth-tick-bar" aria-hidden="true" />
                    <span className="depth-tick-label">3D Pages</span>
                  </button>
                </div>

                <div className="depth-rail-counter">
                  <RollingCounter
                    value={act === 'flythrough' ? '3D' : stopCode}
                    motionEnabled={motionEnabled}
                  />
                </div>
              </motion.aside>
            )}
          </AnimatePresence>

          {/* Act I Stop 0: Big Middle-Top Artistic Mixed-Media PORTFOLIO Wordmark + Concise Bottom Pill */}
          <AnimatePresence>
            {act === 'signpost' && activeIndex === 0 && (
              <motion.section
                key="hero-overlay"
                className="hero-top-stage"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: motionEnabled ? 0.28 : 0.01 }}
                aria-label="Portfolio Hero"
              >
                <HeroPortfolioWordmark motionEnabled={motionEnabled} />

                <div className="hero-bottom-bar">
                  <div className="hero-identity-pill">
                    <strong>Ilan Hawwari Prasojo</strong>
                    <span>ITS Computer Engineering</span>
                  </div>

                  <MagneticAction motionEnabled={motionEnabled}>
                    <LiquidButton onClick={() => jumpToFlythrough(0.12)}>
                      <span>Explore works</span>
                      <span className="concentric-arrow-disc" aria-hidden="true">
                        <ArrowRightIcon className="hi-xs" />
                      </span>
                    </LiquidButton>
                  </MagneticAction>
                </div>
              </motion.section>
            )}
          </AnimatePresence>

          {/* Act I Stops 1-5: Crisp High-Contrast Readable Card (simple, concise copy) */}
          <AnimatePresence mode="wait">
            {act === 'signpost' && activeIndex > 0 && (
              <div className="stage-card-layer">
                <UnlumenFrame
                  key={activeStop.id}
                  className="stage-card"
                  initial={motionEnabled ? { opacity: 0, y: 14, scale: 0.985 } : { opacity: 1 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={motionEnabled ? { opacity: 0, y: -10, scale: 0.985 } : { opacity: 0 }}
                  transition={{ duration: motionEnabled ? 0.24 : 0.01, ease: [0.23, 1, 0.32, 1] }}
                >
                  <div className="stage-card-meta">
                    <span className="stage-card-index">
                      {activeStop.label}
                    </span>
                    <button
                      type="button"
                      className="stage-card-next-mini"
                      onClick={() =>
                        activeIndex === SIGN_STOPS.length - 1
                          ? jumpToFlythrough(0.12)
                          : jumpToStop(activeIndex + 1)
                      }
                    >
                      <span>{activeIndex === SIGN_STOPS.length - 1 ? '3D Pages' : 'Next'}</span>
                      <ArrowRightIcon className="hi-xs" aria-hidden="true" />
                    </button>
                  </div>

                  <h2 className="stage-card-title">{activeStop.signTitle}</h2>
                  <p className="stage-card-summary">{activeStop.summary}</p>

                  {activeStop.id === 'about' && (
                    <>
                      <div className="about-profile-row">
                        <img
                          src={CV_DATA.portrait}
                          alt="Ilan Hawwari Prasojo"
                          className="about-portrait"
                        />
                        <div>
                          <strong className="about-name">{CV_DATA.name}</strong>
                          <span className="about-meta">ITS Computer Engineering · GPA 3.39</span>
                        </div>
                      </div>

                      <div className="stage-card-footer">
                        <LiquidButton onClick={() => setCvOpen(true)}>
                          <DocumentTextIcon className="hi-xs" aria-hidden="true" />
                          <span>Full CV</span>
                        </LiquidButton>
                      </div>
                    </>
                  )}

                  {activeStop.id === 'engineering' && (
                    <FoldCarousel
                      items={PROJECTS.engineering}
                      mode="engineering"
                      motionEnabled={motionEnabled}
                    />
                  )}

                  {activeStop.id === 'design' && (
                    <FoldCarousel
                      items={PROJECTS.design}
                      mode="design"
                      motionEnabled={motionEnabled}
                      onOpenMedia={setMediaItem}
                    />
                  )}

                  {activeStop.id === 'cv' && (
                    <>
                      <div className="editorial-timeline">
                        {CV_DATA.organizations.slice(0, 3).map((org) => (
                          <div key={org.organization} className="editorial-timeline-row">
                            <div>
                              <strong>{org.organization}</strong>
                              <span className="editorial-timeline-role">{org.role}</span>
                            </div>
                            <span className="editorial-timeline-period">{org.period}</span>
                          </div>
                        ))}
                      </div>

                      <div className="stage-card-footer">
                        <LiquidButton onClick={() => setCvOpen(true)}>
                          <DocumentTextIcon className="hi-xs" aria-hidden="true" />
                          <span>Printable CV</span>
                        </LiquidButton>
                      </div>
                    </>
                  )}

                  {activeStop.id === 'contact' && (
                    <>
                      <div className="contact-list">
                        <button type="button" className="contact-line" onClick={copyEmail}>
                          <span className="contact-line-left">
                            <EnvelopeIcon className="hi-sm" aria-hidden="true" />
                            <span>{CV_DATA.email}</span>
                          </span>
                          <span className="contact-line-action">
                            {copiedEmail ? (
                              <CheckIcon className="hi-xs" aria-hidden="true" />
                            ) : (
                              <ClipboardDocumentIcon className="hi-xs" aria-hidden="true" />
                            )}
                            <span>{copiedEmail ? 'Copied' : 'Copy'}</span>
                          </span>
                        </button>

                        {CV_DATA.socials.map((soc) => (
                          <a
                            key={soc.label}
                            href={soc.url}
                            target="_blank"
                            rel="noreferrer"
                            className="contact-line"
                          >
                            <span className="contact-line-left">
                              <strong>{soc.label}</strong>
                              <span className="contact-handle">{soc.handle}</span>
                            </span>
                            <ArrowUpRightIcon className="hi-xs" aria-hidden="true" />
                          </a>
                        ))}
                      </div>

                      <div className="stage-card-footer">
                        <LiquidButton onClick={() => jumpToFlythrough(0.12)}>
                          <span>Enter 3D Pages</span>
                          <span className="concentric-arrow-disc" aria-hidden="true">
                            <ArrowRightIcon className="hi-xs" />
                          </span>
                        </LiquidButton>
                      </div>
                    </>
                  )}
                </UnlumenFrame>
              </div>
            )}
          </AnimatePresence>

          {/* Act II: Solid-Color 3D Page Flythrough wrapped in AnimatePresence for smooth transitions */}
          <Suspense fallback={null}>
            <AnimatePresence>
              {act === 'flythrough' && (
                <FlythroughStage
                  key="flythrough-stage"
                  active
                  flythroughProgressRef={flythroughProgressRef}
                  driveItems={driveItems}
                  motionEnabled={motionEnabled}
                  onOpenMedia={setMediaItem}
                  onStepStation={stepFlythroughStation}
                  onJumpArchive={jumpToArchive}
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
          <main>
            <Suspense fallback={null}>
              <ProjectsShowcase
                sectionRef={showcaseRef}
                driveItems={driveItems}
                driveLiveSynced={driveLiveSynced}
                motionEnabled={motionEnabled}
                onOpenMedia={setMediaItem}
                onOpenCv={() => setCvOpen(true)}
                onBackToHero={() => jumpToStop(0)}
              />
            </Suspense>
          </main>

          <Suspense fallback={null}>
            <MediaModal item={mediaItem} onClose={() => setMediaItem(null)} />
            <CvModal open={cvOpen} onClose={() => setCvOpen(false)} />
          </Suspense>
        </div>
      </LayoutGroup>
    </MotionConfig>
  );
}

export default App;
