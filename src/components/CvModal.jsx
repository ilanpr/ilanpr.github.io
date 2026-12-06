import { useEffect } from 'react';
import { PrinterIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { CV_DATA, PROJECTS } from '../data/portfolioData.js';

export function CvModal({ open, onClose }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Curriculum Vitae" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 28 }}>{CV_DATA.name}</h2>
            <p style={{ margin: '4px 0 0', fontSize: 14, color: 'var(--ink-muted)' }}>{CV_DATA.roleLine}</p>
            <p style={{ margin: '4px 0 0', fontSize: 13, fontFamily: 'var(--font-mono)', color: 'var(--ink-muted)' }}>
              {CV_DATA.location} · {CV_DATA.email}
            </p>
          </div>
          <div className="no-print" style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="liquid-btn liquid-btn-solid" onClick={() => window.print()}>
              <span className="liquid-btn-fill" aria-hidden="true" />
              <span className="liquid-btn-content">
                <PrinterIcon className="hi-xs" aria-hidden="true" />
                <span>Print PDF</span>
              </span>
            </button>
            <button type="button" className="icon-frame-btn" onClick={onClose} aria-label="Close CV">
              <XMarkIcon className="hi-md" aria-hidden="true" />
            </button>
          </div>
        </div>

        <p style={{ fontSize: 14.5, lineHeight: 1.6, margin: 0, color: '#334155' }}>{CV_DATA.summary}</p>

        <section className="cv-sheet-section">
          <h3>Education</h3>
          {CV_DATA.education.map((edu) => (
            <div key={edu.institution} className="cv-entry">
              <div className="cv-entry-head">
                <span>{edu.institution}</span>
                <span>{edu.period}</span>
              </div>
              <div className="cv-entry-sub">
                {edu.program} · {edu.location}
              </div>
            </div>
          ))}
        </section>

        <section className="cv-sheet-section">
          <h3>Organizational Experience</h3>
          {CV_DATA.organizations.map((org) => (
            <div key={org.organization + org.role} className="cv-entry">
              <div className="cv-entry-head">
                <span>
                  {org.organization} — {org.role}
                </span>
                <span>{org.period}</span>
              </div>
              <p className="cv-entry-desc">{org.details}</p>
            </div>
          ))}
        </section>

        <section className="cv-sheet-section">
          <h3>Committee & Volunteer Experience</h3>
          {CV_DATA.committees.map((com) => (
            <div key={com.event} className="cv-entry">
              <div className="cv-entry-head">
                <span>
                  {com.event} — {com.role}
                </span>
                <span>{com.period}</span>
              </div>
              <p className="cv-entry-desc">{com.details}</p>
            </div>
          ))}
        </section>

        <section className="cv-sheet-section">
          <h3>Selected Technical Projects</h3>
          {PROJECTS.engineering.slice(0, 4).map((proj) => (
            <div key={proj.id} className="cv-entry">
              <div className="cv-entry-head">
                <span>{proj.title}</span>
                <span style={{ fontWeight: 500, color: 'var(--ink-muted)' }}>{proj.category}</span>
              </div>
              <p className="cv-entry-desc">{proj.summary}</p>
            </div>
          ))}
        </section>

        <section className="cv-sheet-section">
          <h3>Skills & Training</h3>
          <p className="cv-entry-desc">
            <strong>Engineering:</strong> {CV_DATA.skills.engineering.join(', ')}
          </p>
          <p className="cv-entry-desc" style={{ marginTop: 4 }}>
            <strong>Design & Media:</strong> {CV_DATA.skills.design.join(', ')}
          </p>
          <p className="cv-entry-desc" style={{ marginTop: 4 }}>
            <strong>Training:</strong> {CV_DATA.training.join(', ')}
          </p>
        </section>
      </div>
    </div>
  );
}
