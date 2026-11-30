import { useLanguage } from '../i18n';
export default function Modal({ title, label, className = '', onClose, children }) {
  const { t } = useLanguage();
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section
        className={`modal ${className}`}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        onClick={e => e.stopPropagation()}
        onKeyDown={e => { if (e.key === 'Escape') onClose(); }}
      >
        <div className="section-title">
          <h2>{title}</h2>
          <button aria-label={t('닫기')} className="close-button" onClick={onClose}>×</button>
        </div>
        {children}
      </section>
    </div>
  );
}
