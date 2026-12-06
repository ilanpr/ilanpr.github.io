import { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, ArrowUp, Check, Copy, ExternalLink, Play } from 'lucide-react';
import { CV_DATA, PROJECTS } from '../data/portfolioData.js';

export function ProjectsShowcase({
  sectionRef,
  motionEnabled = true,
  onOpenMedia,
  onOpenCv,
  onBackToHero,
}) {
  const [filter, setFilter] = useState('all');
  const [copiedEmail, setCopiedEmail] = useState(false);

  const showEngineering = filter === 'all' || filter === 'engineering';
  const showDesign = filter === 'all' || filter === 'design';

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
      aria-label="Selected Projects and Visual Works"
    >
      <div className="projects-container">
        <header className="projects-header">
          <div>
            <span className="projects-index-label">
              ARCHIVE · {PROJECTS.engineering.length + PROJECTS.design.length} SELECTED WORKS
            </span>
            <h2 className="projects-headline">
              Engineering systems &amp; visual craft.
            </h2>
          </div>

          <div className="projects-filter-tabs" role="tablist" aria-label="Filter projects">
            {[
              { id: 'all', label: `All (${PROJECTS.engineering.length + PROJECTS.design.length})` },
              { id: 'engineering', label: `Engineering (${PROJECTS.engineering.length})` },
              { id: 'design', label: `Design & Motion (${PROJECTS.design.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={filter === tab.id}
                className={`projects-filter-tab ${filter === tab.id ? 'is-active' : ''}`}
                onClick={() => setFilter(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </header>

        {showDesign && (
          <div className="projects-block">
            <div className="projects-subhead">
              <span>01 / VISUAL &amp; MOTION</span>
              <span>Click any piece to inspect full resolution</span>
            </div>

            <div className="design-gallery-grid">
              {PROJECTS.design.map((item, idx) => {
                const thumbSrc = item.type === 'video' ? item.poster : item.thumb || item.src;
                return (
                  <motion.button
                    key={item.id}
                    type="button"
                    className={`design-tile ${idx < 2 ? 'is-featured' : ''}`}
                    onClick={() => onOpenMedia(item)}
                    whileHover={motionEnabled ? { y: -3 } : undefined}
                    transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <div className="design-tile-media">
                      <img src={thumbSrc} alt={item.title} loading="lazy" />
                      {item.type === 'video' && (
                        <span className="design-tile-video">
                          <Play size={11} /> Motion Reel
                        </span>
                      )}
                    </div>
                    <div className="design-tile-caption">
                      <div>
                        <span className="design-tile-num">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <strong className="design-tile-title">{item.title}</strong>
                      </div>
                      <span className="design-tile-cat">{item.category}</span>
                    </div>
                    <p className="design-tile-summary">{item.summary}</p>
                    <span className="design-tile-tools">{item.tools.join(' · ')}</span>
                  </motion.button>
                );
              })}
            </div>
          </div>
        )}

        {showEngineering && (
          <div className="projects-block">
            <div className="projects-subhead">
              <span>02 / SOFTWARE, AIOT &amp; EMBEDDED</span>
              <span>Open-source repositories on GitHub</span>
            </div>

            <div className="eng-archive-list">
              {PROJECTS.engineering.map((project, idx) => (
                <article key={project.id} className="eng-archive-row">
                  <span className="eng-archive-num">{String(idx + 1).padStart(2, '0')}</span>

                  <div className="eng-archive-main">
                    <div className="eng-archive-title-row">
                      <h3>{project.title}</h3>
                      <span className="eng-archive-status">{project.status}</span>
                    </div>
                    <p className="eng-archive-summary">{project.summary}</p>
                    <span className="eng-archive-stack">{project.stack.join(' · ')}</span>
                  </div>

                  <div className="eng-archive-links">
                    <a
                      href={project.repoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="split-pill-cta is-inline"
                    >
                      <span className="split-pill-label">Repository</span>
                      <span className="split-pill-disc" aria-hidden="true">
                        <ExternalLink size={13} />
                      </span>
                    </a>
                    {project.secondaryUrl && (
                      <a
                        href={project.secondaryUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="editorial-text-link"
                      >
                        {project.secondaryLabel || 'Related Repo'} <ExternalLink size={12} />
                      </a>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        <footer className="projects-footer">
          <div className="projects-footer-left">
            <strong>{CV_DATA.name}</strong>
            <span>Computer Engineering · Institut Teknologi Sepuluh Nopember</span>
            <div className="projects-footer-links">
              <button type="button" className="footer-link-btn" onClick={copyEmail}>
                {copiedEmail ? <Check size={13} /> : <Copy size={13} />}
                <span>{copiedEmail ? 'Email copied' : CV_DATA.email}</span>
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
                  <ExternalLink size={12} />
                </a>
              ))}
            </div>
          </div>

          <div className="projects-footer-actions">
            <button type="button" className="split-pill-cta is-inline" onClick={onOpenCv}>
              <span className="split-pill-label">Printable CV</span>
              <span className="split-pill-disc" aria-hidden="true">
                <ArrowRight size={14} />
              </span>
            </button>
            <button
              type="button"
              className="icon-circle-btn is-large"
              onClick={onBackToHero}
              aria-label="Back to 3D signpost hero"
              title="Back to 3D signpost hero"
            >
              <ArrowUp size={16} />
            </button>
          </div>
        </footer>
      </div>
    </section>
  );
}
