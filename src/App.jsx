import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { AnimatePresence, LayoutGroup, MotionConfig, motion } from 'motion/react';
import {
  ArrowDown,
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  FileText,
  Mail,
} from 'lucide-react';
import { CV_DATA, PROJECTS, SIGN_STOPS } from './data/portfolioData.js';
import { PortfolioCanvas } from './scene/PortfolioCanvas.jsx';
import { FoldCarousel } from './components/FoldCarousel.jsx';
import { ProjectsShowcase } from './components/ProjectsShowcase.jsx';
import { MediaModal } from './components/MediaModal.jsx';
import { CvModal } from './components/CvModal.jsx';
import { BlurText } from './components/ReactBitsUI.jsx';

gsap.registerPlugin(useGSAP, ScrollTrigger);

function BrandEmblem() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="4.2" r="2.2" fill="currentColor" />
      <circle cx="18.7" cy="8.1" r="2.2" fill="currentColor" opacity="0.88" />
      <circle cx="18.7" cy="15.9" r="2.2" fill="currentColor" opacity="0.72" />
      <circle cx="12" cy="19.8" r="2.2" fill="currentColor" opacity="0.88" />
      <circle cx="5.3" cy="15.9" r="2.2" fill="currentColor" opacity="0.72" />
      <circle cx="5.3" cy="8.1" r="2.2" fill="currentColor" />
    </svg>
  );
}

export function App() {
  const containerRef = useRef(null);
  const trackRef = useRef(null);
  const showcaseRef = useRef(null);
  const scrollProgressRef = useRef(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [inShowcase, setInShowcase] = useState(false);
  const [chapterMenuOpen, setChapterMenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(() => window.innerWidth <= 768);
  const [motionEnabled] = useState(
    () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const [cvOpen, setCvOpen] = useState(false);
  const [mediaItem, setMediaItem] = useState(null);
  const [copiedEmail, setCopiedEmail] = useState(false);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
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
        },
        onLeave: () => setInShowcase(true),
        onEnterBack: () => setInShowcase(false),
      });
    },
    { scope: containerRef }
  );

  const jumpToStop = (index) => {
    setChapterMenuOpen(false);
    const trackEl = trackRef.current;
    const trackSpan = trackEl
      ? Math.max(0, trackEl.offsetHeight - window.innerHeight)
      : document.documentElement.scrollHeight - window.innerHeight;
    const targetY = (index / (SIGN_STOPS.length - 1)) * trackSpan;
    window.scrollTo({
      top: targetY,
      behavior: motionEnabled ? 'smooth' : 'auto',
    });
  };

  const jumpToShowcase = () => {
    setChapterMenuOpen(false);
    showcaseRef.current?.scrollIntoView({
      behavior: motionEnabled ? 'smooth' : 'auto',
      block: 'start',
    });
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
  const chapterNumber = String(activeIndex + 1).padStart(2, '0');
  const ringCircumference = 2 * Math.PI * 20;
  const ringOffset = ringCircumference * (1 - (activeIndex + 1) / SIGN_STOPS.length);
  const isLastStop = activeIndex === SIGN_STOPS.length - 1;

  return (
    <MotionConfig reducedMotion={motionEnabled ? 'user' : 'always'}>
      <LayoutGroup>
        <div ref={containerRef}>
          <PortfolioCanvas
            scrollProgressRef={scrollProgressRef}
            isMobile={isMobile}
            motionEnabled={motionEnabled}
            onSelectStop={jumpToStop}
          />

          {/* Bare minimal sky-edge chrome (switches to crisp dark ink over Projects Showcase) */}
          <header className={`hud-bar ${inShowcase ? 'is-on-light' : ''}`}>
            <button type="button" className="hud-wordmark" onClick={() => jumpToStop(0)}>
              <BrandEmblem />
              <span>ilanpr</span>
            </button>

            <div className="hud-actions">
              <button
                type="button"
                className="hud-link-bare"
                onClick={jumpToShowcase}
              >
                <span>Projects</span>
              </button>
              <button
                type="button"
                className="hud-orb-btn"
                onClick={() => setCvOpen(true)}
                aria-label="Open Curriculum Vitae"
                title="Open Curriculum Vitae"
              >
                <FileText size={16} />
              </button>
            </div>
          </header>

          {/* Stop 0: Open Sky Editorial Title */}
          <AnimatePresence>
            {!inShowcase && activeIndex === 0 && (
              <motion.section
                key="hero-overlay"
                className="hero-sky-overlay"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: motionEnabled ? 0.35 : 0.01 }}
                aria-label="Portfolio Introduction"
              >
                <div className="hero-sky-title-wrap">
                  <h1 className="hero-sky-title">
                    <BlurText text="ILAN HAWWARI PRASOJO" motionEnabled={motionEnabled} />
                  </h1>
                  <p className="hero-sky-sub">
                    Computer Engineering at ITS · Embedded Systems, Software &amp; Visual Design
                  </p>
                </div>
              </motion.section>
            )}
          </AnimatePresence>

          {/* Bottom-left Circular Progress Dial + On-Demand Chapter Index (hero only) */}
          <AnimatePresence>
            {!inShowcase && (
              <motion.div
                className="chapter-dial-wrap"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                transition={{ duration: motionEnabled ? 0.22 : 0.01 }}
              >
                <AnimatePresence>
                  {chapterMenuOpen && (
                    <motion.nav
                      className="chapter-drawer"
                      aria-label="Signpost chapters"
                      initial={motionEnabled ? { opacity: 0, y: 10, scale: 0.96 } : { opacity: 1 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={motionEnabled ? { opacity: 0, y: 8, scale: 0.96 } : { opacity: 0 }}
                      transition={{ duration: motionEnabled ? 0.2 : 0.01 }}
                    >
                      {SIGN_STOPS.map((stop, idx) => (
                        <button
                          key={stop.id}
                          type="button"
                          className={`chapter-item ${idx === activeIndex ? 'is-active' : ''}`}
                          onClick={() => jumpToStop(idx)}
                        >
                          <span className="chapter-item-num">{String(idx + 1).padStart(2, '0')}</span>
                          <span>{stop.label}</span>
                        </button>
                      ))}
                      <button type="button" className="chapter-item" onClick={jumpToShowcase}>
                        <span className="chapter-item-num">07</span>
                        <span>All Projects</span>
                      </button>
                    </motion.nav>
                  )}
                </AnimatePresence>

                <button
                  type="button"
                  className="chapter-dial"
                  onClick={() => setChapterMenuOpen((prev) => !prev)}
                  aria-expanded={chapterMenuOpen}
                  aria-label={`Chapter ${chapterNumber} of 0${SIGN_STOPS.length}: ${activeStop.label}. Open chapter menu`}
                >
                  <svg className="chapter-dial-ring" viewBox="0 0 46 46" aria-hidden="true">
                    <circle className="chapter-dial-track" cx="23" cy="23" r="20" />
                    <circle
                      className="chapter-dial-progress"
                      cx="23"
                      cy="23"
                      r="20"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringOffset}
                    />
                  </svg>
                  <span className="chapter-dial-num">{chapterNumber}</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Bottom-center Signature Split Capsule CTA (hero only; transitions into Projects Showcase after Stop 6) */}
          <AnimatePresence>
            {!inShowcase && (
              <motion.div
                className="bottom-cta-wrap"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                transition={{ duration: motionEnabled ? 0.22 : 0.01 }}
              >
                <button
                  type="button"
                  className="split-pill-cta"
                  onClick={() => (isLastStop ? jumpToShowcase() : jumpToStop(activeIndex + 1))}
                >
                  <span className="split-pill-label">
                    {activeIndex === 0 ? 'Explore' : isLastStop ? 'All Projects' : 'Next'}
                  </span>
                  <span className="split-pill-disc" aria-hidden="true">
                    {isLastStop ? <ArrowDown size={15} /> : <ArrowRight size={15} />}
                  </span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Stops 1-5: Solid Matte Editorial Card (hero only) */}
          <AnimatePresence mode="wait">
            {!inShowcase && activeIndex > 0 && (
              <div className="stage-card-layer">
                <motion.article
                  key={activeStop.id}
                  className="stage-card"
                  initial={motionEnabled ? { opacity: 0, y: 18, scale: 0.985 } : { opacity: 1 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={motionEnabled ? { opacity: 0, y: -12, scale: 0.985 } : { opacity: 0 }}
                  transition={{ type: 'spring', bounce: 0, duration: motionEnabled ? 0.34 : 0.01 }}
                >
                  <div className="stage-card-meta">
                    <span className="stage-card-index">
                      {chapterNumber} / {activeStop.label.toUpperCase()}
                    </span>
                    <span className="stage-card-sign">{activeStop.signTitle}</span>
                  </div>

                  <h2 className="stage-card-title">
                    <BlurText text={activeStop.heading} motionEnabled={motionEnabled} />
                  </h2>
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
                          <span className="about-meta">ITS Computer Engineering · GPA 3.39 / 4.0</span>
                        </div>
                      </div>

                      <ul className="editorial-spec-list">
                        {activeStop.highlights.map((item, idx) => (
                          <li key={item} className="editorial-spec-row">
                            <span className="editorial-spec-num">0{idx + 1}</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>

                      <div className="stage-card-footer">
                        <button
                          type="button"
                          className="split-pill-cta is-inline"
                          onClick={() => setCvOpen(true)}
                        >
                          <span className="split-pill-label">Open Full CV</span>
                          <span className="split-pill-disc" aria-hidden="true">
                            <ArrowRight size={14} />
                          </span>
                        </button>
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
                        <button
                          type="button"
                          className="split-pill-cta is-inline"
                          onClick={() => setCvOpen(true)}
                        >
                          <span className="split-pill-label">Printable CV</span>
                          <span className="split-pill-disc" aria-hidden="true">
                            <ArrowRight size={14} />
                          </span>
                        </button>
                      </div>
                    </>
                  )}

                  {activeStop.id === 'contact' && (
                    <div className="contact-list">
                      <button type="button" className="contact-line" onClick={copyEmail}>
                        <span className="contact-line-left">
                          <Mail size={15} />
                          <span>{CV_DATA.email}</span>
                        </span>
                        <span className="contact-line-action">
                          {copiedEmail ? <Check size={14} color="#0d9488" /> : <Copy size={14} />}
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
                          <ExternalLink size={14} />
                        </a>
                      ))}
                    </div>
                  )}
                </motion.article>
              </div>
            )}
          </AnimatePresence>

          {/* 6-Stop Virtual Scroll Hero Track */}
          <div ref={trackRef} className="scroll-track" aria-label="Scrollable 3D signpost hero">
            {SIGN_STOPS.map((stop) => (
              <div key={stop.id} id={`stop-${stop.id}`} className="scroll-stop-anchor" />
            ))}
          </div>

          {/* Full Dedicated Post-Hero Projects Showcase Section */}
          <main>
            <ProjectsShowcase
              sectionRef={showcaseRef}
              motionEnabled={motionEnabled}
              onOpenMedia={setMediaItem}
              onOpenCv={() => setCvOpen(true)}
              onBackToHero={() => jumpToStop(0)}
            />
          </main>

          <MediaModal item={mediaItem} onClose={() => setMediaItem(null)} />
          <CvModal open={cvOpen} onClose={() => setCvOpen(false)} />
        </div>
      </LayoutGroup>
    </MotionConfig>
  );
}

export default App;
