import { useEffect } from 'react';
import { X } from 'lucide-react';

export function MediaModal({ item, onClose }) {
  useEffect(() => {
    if (!item) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [item, onClose]);

  if (!item) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={item.title} onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <p className="stage-card-kicker">{item.category}</p>
            <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 24 }}>{item.title}</h2>
          </div>
          <button type="button" className="btn-ghost" onClick={onClose} aria-label="Close media preview">
            <X size={18} />
          </button>
        </div>

        {item.type === 'video' ? (
          <video
            src={item.src}
            poster={item.poster}
            controls
            playsInline
            className="modal-media-video"
          />
        ) : (
          <img src={item.src} alt={item.title} className="modal-media-img" />
        )}

        <p style={{ marginTop: 16, fontSize: 15, lineHeight: 1.6, color: 'var(--ink-muted)' }}>
          {item.summary}
        </p>
      </div>
    </div>
  );
}
