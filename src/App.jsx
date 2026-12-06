import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { AnimatePresence, LayoutGroup, MotionConfig, motion } from 'motion/react';
import {
  ArrowDown,
  Check,
  Copy,
  ExternalLink,
  FileText,
  Mail,
  Pause,
  Play,
  Sparkles,
} from 'lucide-react';
import { CV_DATA, PROJECTS, SIGN_STOPS } from './data/portfolioData.js';
import { PortfolioCanvas } from './scene/PortfolioCanvas.jsx';
import { FoldCarousel } from './components/FoldCarousel.jsx';
import { MediaModal } from './components/MediaModal.jsx';
import { CvModal } from './components/CvModal.jsx';
import { BlurText, DockNav, SpotlightCard } from './components/ReactBitsUI.jsx';

gsap.registerPlugin(useGSAP, ScrollTrigger);

export function App() {
  const containerRef = useRef(null);
  const scrollProgressRef = useRef(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isMobile, setIsMobile] = useState(() => window.innerWidth <= 768);
  const [motionEnabled, setMotionEnabled] = useState(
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
      });
    },
    { scope: containerRef }
  );

  const jumpToStop = (index) => {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const targetY = (index / (SIGN_STOPS.length - 1)) * maxScroll;
    window.scrollTo({
      top: targetY,
      behavior: motionEnabled ? 'smooth' : 'auto',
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

      {/* Minimal Top HUD */}
      <header className="hud-bar">
        <button type="button" className="hud-brand" onClick={() => jumpToStop(0)}>
          <Sparkles size={16} color="#1d4ed8" />
          <span>Ilan Prasojo</span>
        </button>

        <DockNav
          stops={SIGN_STOPS}
          activeIndex={activeIndex}
          onSelect={jumpToStop}
          motionEnabled={motionEnabled}
        />

        <div className="hud-actions">
          <button
            type="button"
            className="btn-ghost"
            onClick={() => setMotionEnabled((prev) => !prev)}
            aria-label={motionEnabled ? 'Pause motion' : 'Resume motion'}
          >
            {motionEnabled ? <Pause size={14} /> : <Play size={14} />}
            <span>{motionEnabled ? 'Motion' : 'Paused'}</span>
          </button>
          <button type="button" className="btn-primary" onClick={() => setCvOpen(true)}>
            <FileText size={14} />
            <span>CV</span>
          </button>
        </div>
      </header>

      {/* Stop 0: Hero Sky Overlay */}
      <AnimatePresence>
        {activeIndex === 0 && (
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

            <div className="hero-sky-bottom">
              <button type="button" className="hero-scroll-cue" onClick={() => jumpToStop(1)}>
                <span>Scroll to explore</span>
                <ArrowDown size={15} />
              </button>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Stops 1-5: Minimal Klook-simple Floating Editorial Card (zero nested cards or scrollbars) */}
      <AnimatePresence mode="wait">
        {activeIndex > 0 && (
          <div className="stage-card-layer">
            <SpotlightCard
              key={activeStop.id}
              className="stage-card"
              initial={motionEnabled ? { opacity: 0, y: 16, scale: 0.98 } : { opacity: 1 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={motionEnabled ? { opacity: 0, y: -12, scale: 0.98 } : { opacity: 0 }}
              transition={{ type: 'spring', bounce: 0, duration: motionEnabled ? 0.34 : 0.01 }}
            >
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
                      <strong style={{ display: 'block', fontSize: 15 }}>{CV_DATA.name}</strong>
                      <span style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
                        ITS Computer Engineering · GPA 3.39/4.0
                      </span>
                    </div>
                  </div>
                  <div className="chip-list">
                    {activeStop.highlights.map((item) => (
                      <span key={item} className="chip">
                        {item}
                      </span>
                    ))}
                  </div>
                  <button type="button" className="btn-primary" onClick={() => setCvOpen(true)}>
                    <FileText size={14} /> Open Full CV
                  </button>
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
                  <div className="cv-mini-list">
                    {CV_DATA.organizations.slice(0, 3).map((org) => (
                      <div key={org.organization} className="cv-mini-item">
                        <strong>
                          {org.organization} · {org.role}
                        </strong>
                        <span>
                          {org.period} — {org.location}
                        </span>
                      </div>
                    ))}
                  </div>
                  <button type="button" className="btn-primary" onClick={() => setCvOpen(true)}>
                    <FileText size={14} /> View Full &amp; Printable CV
                  </button>
                </>
              )}

              {activeStop.id === 'contact' && (
                <div className="contact-grid">
                  <button type="button" className="contact-row" onClick={copyEmail}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <Mail size={16} color="#1d4ed8" />
                      {CV_DATA.email}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12 }}>
                      {copiedEmail ? <Check size={14} color="#059669" /> : <Copy size={14} />}
                      {copiedEmail ? 'Copied' : 'Copy'}
                    </span>
                  </button>

                  {CV_DATA.socials.map((soc) => (
                    <a
                      key={soc.label}
                      href={soc.url}
                      target="_blank"
                      rel="noreferrer"
                      className="contact-row"
                    >
                      <span>
                        {soc.label} <span style={{ color: 'var(--ink-muted)' }}>({soc.handle})</span>
                      </span>
                      <ExternalLink size={15} />
                    </a>
                  ))}
                </div>
              )}
            </SpotlightCard>
          </div>
        )}
      </AnimatePresence>

      {/* 6-Stop Virtual Scroll Track */}
      <main className="scroll-track" aria-label="Scrollable portfolio chapters">
        {SIGN_STOPS.map((stop) => (
          <div key={stop.id} id={`stop-${stop.id}`} className="scroll-stop-anchor" />
        ))}
      </main>

      <MediaModal item={mediaItem} onClose={() => setMediaItem(null)} />
      <CvModal open={cvOpen} onClose={() => setCvOpen(false)} />
        </div>
      </LayoutGroup>
    </MotionConfig>
  );
}

export default App;
