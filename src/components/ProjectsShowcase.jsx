import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowUpIcon,
  ArrowUpRightIcon,
  CheckIcon,
  ClipboardDocumentIcon,
  DocumentTextIcon,
  FolderOpenIcon,
  PlayIcon,
} from '@heroicons/react/24/outline';
import { CV_DATA, PROJECTS } from '../data/portfolioData.js';
import { DRIVE_FOLDER_URL } from '../data/drivePortfolio.js';
import { LiquidButton, SlidingTabs } from './MotionPrimitives.jsx';

export function ProjectsShowcase({
  sectionRef,
  driveItems = [],
  driveLiveSynced = false,
  motionEnabled = true,
  onOpenMedia,
  onOpenCv,
  onBackToHero,
}) {
  const [filter, setFilter] = useState('all');
  const [copiedEmail, setCopiedEmail] = useState(false);

  const combinedVisuals = useMemo(() => {
    const driveConverted = driveItems.map((item) => ({
      ...item,
      isDrive: true,
    }));
    return [...PROJECTS.design, ...driveConverted];
  }, [driveItems]);

  const showEngineering = filter === 'all' || filter === 'engineering';
  const showVisuals = filter === 'all' || filter === 'design';
  const visibleVisuals =
    filter === 'budapest'
      ? combinedVisuals.filter((v) => v.category === 'Budapest')
      : combinedVisuals;

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CV_DATA.email);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      window.location.href = `mailto:${CV_DATA.email}`;
    }
  };

  return (
    <section
      id="projects-showcase"
      ref={sectionRef}
      className="projects-showcase"
      aria-label="Projects Archive"
    >
      <div className="projects-container">
        <header className="projects-header">
          <div>
            <span className="projects-index-label">
              {driveLiveSynced ? 'Live synced from Drive' : 'Selected works & Drive gallery'}
            </span>
            <h2 className="projects-headline">Projects &amp; Archive</h2>
          </div>

          <div className="projects-header-right">
            <SlidingTabs
              tabs={[
                { id: 'all', label: 'All' },
                { id: 'design', label: `Design (${combinedVisuals.length})` },
                { id: 'engineering', label: `Code (${PROJECTS.engineering.length})` },
              ]}
              activeId={filter}
              onSelect={setFilter}
              layoutId="archive-filter-pill"
              motionEnabled={motionEnabled}
              ariaLabel="Filter projects"
            />
            <a
              href={DRIVE_FOLDER_URL}
              target="_blank"
              rel="noreferrer"
              className="drive-folder-link"
            >
              <FolderOpenIcon className="hi-sm" aria-hidden="true" />
              <span>Portfolio Drive</span>
              <ArrowUpRightIcon className="hi-xs" aria-hidden="true" />
            </a>
          </div>
        </header>

        {showVisuals && (
          <div className="projects-block">
            <div className="projects-subhead">
              <span>Design, Motion &amp; Google Drive</span>
              <span>{visibleVisuals.length} items</span>
            </div>

            <div className="design-gallery-grid">
              {visibleVisuals.map((item, idx) => {
                const thumbSrc = item.type === 'video' ? item.poster : item.thumb || item.src;
                return (
                  <motion.button
                    key={item.id}
                    type="button"
                    className={`design-tile ${idx < 2 ? 'is-featured' : ''}`}
                    onClick={() => onOpenMedia(item)}
                    whileHover={motionEnabled ? { y: -2 } : undefined}
                    transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                  >
                    <div className="design-tile-media">
                      <img src={thumbSrc} alt={item.title} loading="lazy" />
                      {item.type === 'video' && (
                        <span className="design-tile-video">
                          <PlayIcon className="hi-xs" aria-hidden="true" /> Video
                        </span>
                      )}
                    </div>
                    <div className="design-tile-caption">
                      <strong className="design-tile-title">{item.title}</strong>
                      <span className="design-tile-cat">{item.category}</span>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </div>
        )}

        {showEngineering && (
          <div className="projects-block">
            <div className="projects-subhead">
              <span>Engineering &amp; Software</span>
              <span>GitHub repositories</span>
            </div>

            <div className="eng-archive-list">
              {PROJECTS.engineering.map((project, idx) => (
                <article key={project.id} className="eng-archive-row">
                  <span className="eng-archive-num">{String(idx + 1).padStart(2, '0')}</span>

                  <div className="eng-archive-main">
                    <div className="eng-archive-title-row">
                      <h3>{project.title}</h3>
                      <span className="eng-archive-status">{project.category}</span>
                    </div>
                    <p className="eng-archive-summary">{project.summary}</p>
                    <div className="eng-archive-stack-list">
                      {project.stack.map((token) => (
                        <span key={token} className="inline-meta-token">
                          {token}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="eng-archive-links">
                    <LiquidButton href={project.repoUrl} target="_blank" rel="noreferrer">
                      <span>GitHub</span>
                      <ArrowUpRightIcon className="hi-xs" aria-hidden="true" />
                    </LiquidButton>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        <footer className="projects-footer">
          <div className="projects-footer-left">
            <strong>{CV_DATA.name}</strong>
            <span>Computer Engineering · ITS Surabaya</span>
            <div className="projects-footer-links">
              <button type="button" className="footer-link-btn" onClick={copyEmail}>
                {copiedEmail ? (
                  <CheckIcon className="hi-xs" aria-hidden="true" />
                ) : (
                  <ClipboardDocumentIcon className="hi-xs" aria-hidden="true" />
                )}
                <span>{copiedEmail ? 'Copied email' : CV_DATA.email}</span>
              </button>
              {CV_DATA.socials.map((soc) => (
                <a
                  key={soc.label}
                  href={soc.url}
                  target="_blank"
                  rel="noreferrer"
                  className="footer-link-btn"
                >
                  <span>{soc.label}</span>
                  <ArrowUpRightIcon className="hi-xs" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>

          <div className="projects-footer-actions">
            <LiquidButton onClick={onOpenCv}>
              <DocumentTextIcon className="hi-xs" aria-hidden="true" />
              <span>Printable CV</span>
            </LiquidButton>
            <button
              type="button"
              className="icon-frame-btn is-large"
              onClick={onBackToHero}
              aria-label="Back to top"
              title="Back to top"
            >
              <ArrowUpIcon className="hi-sm" aria-hidden="true" />
            </button>
          </div>
        </footer>
      </div>
    </section>
  );
}
