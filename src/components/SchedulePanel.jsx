import PreparationIcon from './PreparationIcon';
import { useLanguage } from '../i18n';
import { useMemo, useState } from 'react';

export default function SchedulePanel({ entries, preparations, onAdd, onOpenDate, onTogglePreparation, onEdit, onRemoveEntry, onRemovePreparation }) {
  const { t } = useLanguage();
  const [tab, setTab] = useState('schedule');
  const [searchQuery, setSearchQuery] = useState('');
  
const [showPastSchedules, setShowPastSchedules] = useState(false);

const now = new Date();
const todayKey = [
  now.getFullYear(),
  String(now.getMonth() + 1).padStart(2, '0'),
  String(now.getDate()).padStart(2, '0')
].join('-');

  const groups = Object.entries(entries)
  .filter(([, list]) => list.length > 0)
  .sort(([a], [b]) => a.localeCompare(b));


const sortedGroups = [...groups].sort(([dateA], [dateB]) => {
  const a = String(dateA).slice(0, 10);
  const b = String(dateB).slice(0, 10);

  return a.localeCompare(b);
});

const scheduleGroups = sortedGroups
  .filter(([date]) => {
    const dateKey = String(date).slice(0, 10);
    return showPastSchedules || dateKey >= todayKey;
  })
  .map(([date, list]) => [
    date,
    list.filter(item =>
      item.type !== '메모' &&
      String(item.text ?? '')
        .toLowerCase()
        .includes(searchQuery.trim().toLowerCase())
    )
  ])
  .filter(([, list]) => list.length > 0);

  const prepGroups = Object.entries(preparations).filter(([, list]) => list.length).sort(([a], [b]) => a.localeCompare(b));
  const memoCount = useMemo(() => Object.values(entries).flat().filter(e => e.type === '메모').length, [entries]);
  const summary = useMemo(() => {
  const allEntries = Object.entries(entries).flatMap(
    ([date, list]) => list.map(item => ({ ...item, date }))
  );

  const schedules = allEntries.filter(
    item => item.type !== '메모'
  );

  const today = new Date();
  const todayKey = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0')
  ].join('-');

  const upcoming = schedules.filter(
    item => item.date >= todayKey
  ).length;

  const allPreparations = Object.values(preparations).flat();

  const completed = allPreparations.filter(
    item => item.checked
  ).length;

  const completionRate = allPreparations.length
    ? Math.round((completed / allPreparations.length) * 100)
    : 0;

  return {
    totalSchedules: schedules.length,
    upcoming,
    totalMemos: allEntries.filter(
      item => item.type === '메모'
    ).length,
    completionRate
  };
}, [entries, preparations]);

  const actions = (date, item) => <span className="item-actions"><button aria-label={`${item.text} 수정`} onClick={() => onEdit(date, item)}>✎</button><button aria-label={`${item.text} 삭제`} onClick={() => onRemoveEntry(date, item.id)}>×</button></span>;

  return (
    <section className="management-page">
      <div className="management-head">
  <div className="management-head-copy">
    <span className="da-kicker">DAYAIR · PLANNER</span>
    <h1>{t('일정 · 메모')}</h1>
    <p>{t('일정과 메모, 준비물을 한 곳에서 관리해요.')}</p>
  </div>

  <button
    type="button"
    className="primary-button compact-button"
    onClick={onAdd}
  >
    {t('＋ 추가')}
  </button>
</div>

      <div className="management-tabs" role="tablist">
        {[['schedule', t('일정')], ['memo', `${t('메모')} ${memoCount || ''}`], ['preparation', t('준비물')]].map(([id, label]) => <button key={id} className={tab === id ? 'chosen' : ''} onClick={() => setTab(id)} role="tab" aria-selected={tab === id}>{label}</button>)}
      </div>

      {tab === 'schedule' && (
  <div className="simple-schedule-search">
    <span aria-hidden="true">⌕</span>

    <input
      type="search"
      placeholder={t('일정 검색')}
      aria-label={t('일정 검색')}
      value={searchQuery}
      onChange={e => setSearchQuery(e.target.value)}
    />
  </div>
)}
      {tab === 'schedule' && <div className="management-list">
        {scheduleGroups.length === 0 && (
  <div className="empty-management">
    <p>
      {searchQuery.trim()
        ? t('검색 결과가 없어요.')
        : t('등록된 일정이 없어요.')}
    </p>
    {!searchQuery.trim() && (
      <button className="text-button" onClick={onAdd}>
        {t('+ 일정 추가')}
      </button>
    )}
  </div>
)}
        {scheduleGroups.map(([date, list]) => <div className="management-group" key={date}><button className="date-link" onClick={() => onOpenDate(date)}>{date} ›</button>{list.map(item => <div className="management-item" key={item.id}><span>{item.time || t('종일')}</span><strong>{item.text}</strong>{item.important && <b>★</b>}{actions(date, item)}</div>)}</div>)}
      </div>}

      {tab === 'memo' && <div className="management-list">
        {memoCount === 0 && <div className="empty-management">작성한 메모가 없어요.<button className="text-button" onClick={onAdd}>+ 메모 추가</button></div>}
        {groups.map(([date, list]) => { const memos = list.filter(e => e.type === '메모'); return memos.length ? <div className="management-group" key={date}><button className="date-link" onClick={() => onOpenDate(date)}>{date} ›</button>{memos.map(item => <div className="memo-item" key={item.id}><strong>{item.text}</strong>{actions(date, item)}</div>)}</div> : null; })}
      </div>}

      

{tab === 'preparation' && (
  <div className="management-list">
    {prepGroups.length === 0 && (
      <div className="empty-management">
        등록한 준비물이 없어요.
        <button
          className="text-button"
          onClick={onAdd}
        >
          + 준비물 추가
        </button>
      </div>
    )}

    {prepGroups.map(([date, list]) => (
      <div className="management-group" key={date}>
        <button
          className="date-link"
          onClick={() => onOpenDate(date)}
        >
          {date} ›
        </button>

        {list.map(item => (
          <div
            className={`prep-item ${item.checked ? 'checked' : ''}`}
            key={item.id}
          >
            <label className="prep-item-main">
              <input
                type="checkbox"
                checked={item.checked}
                onChange={() =>
                  onTogglePreparation(date, item.id)
                }
              />

              <span className="home-prep-content">
                <PreparationIcon text={item.text} />
                <span>{item.text}</span>
              </span>
            </label>

            {item.source === 'ai' && (
              <em>{t('AI 추천')}</em>
            )}

            <button
              className="prep-delete"
              type="button"
              aria-label={`${item.text} 삭제`}
              onClick={() =>
                onRemovePreparation(date, item.id)
              }
            >
              ×
            </button>
          </div>
        ))}
      </div>
    ))}
  </div>
)}

    </section>
  );
}
