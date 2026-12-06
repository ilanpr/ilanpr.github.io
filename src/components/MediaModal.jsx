import { useEffect } from 'react';
import { XMarkIcon } from '@heroicons/react/24/outline';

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
            <p className="modal-category">{item.category}</p>
            <h2 className="modal-title">{item.title}</h2>
          </div>
          <button type="button" className="icon-frame-btn" onClick={onClose} aria-label="Close media preview">
            <XMarkIcon className="hi-md" aria-hidden="true" />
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

        <p className="modal-summary">{item.summary}</p>
      </div>
    </div>
  );
}
