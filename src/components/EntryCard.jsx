import { useLanguage } from '../i18n';
export default function EntryCard({ entries, onAdd, onRemove }) {
  const { t } = useLanguage();
  return (
    <section className="schedule-card">
      <div className="section-title">
        <h3>일정 · 메모 <span>{entries.length}</span></h3>
        <button aria-label="추가" className="add-button" onClick={onAdd}>+</button>
      </div>
      {entries.length ? entries.map(item => (
        <div className="entry" key={item.id}>
          <i />
          <div><span>{item.time || '메모'}</span><p>{item.text}</p></div>
          <button aria-label={`${item.text} 삭제`} onClick={() => onRemove(item.id)}>×</button>
        </div>
      )) : (
        <div className="empty-entry"><button className="text-button" onClick={onAdd}>+ 추가</button></div>
      )}
    </section>
  );
}
