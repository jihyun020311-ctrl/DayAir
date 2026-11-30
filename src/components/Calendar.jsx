import { useEffect, useState } from 'react';
import { useLanguage, localizedDate, localizedWeekday } from '../i18n';
import WeatherIcon from './WeatherIcon';
import { WEEK, TODAY, FORECAST_END, keyOf, addDays, inForecast, isPast, environment, formatDate, hasWeatherData, temperatureText } from '../data';

export default function Calendar({ month, selectedKey, entries, expanded, onToggle, onMove, onSelect }) {
  const { t, language } = useLanguage();
  const [mobile, setMobile] = useState(() => typeof window !== 'undefined' && window.matchMedia('(max-width: 760px)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 760px)');
    const update = () => setMobile(mq.matches);
    update(); mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  const showMonth = expanded || mobile;
  const year = month.getFullYear();
  const m = month.getMonth();
  const todayKey = keyOf(TODAY);

  let cells;
  if (showMonth) {
    const firstDay = new Date(year, m, 1).getDay();
    const days = new Date(year, m + 1, 0).getDate();
    cells = Array.from({ length: Math.ceil((firstDay + days) / 7) * 7 }, (_, i) => new Date(year, m, i - firstDay + 1));
  } else {
    const days = Math.max(1, Math.round((Date.parse(keyOf(FORECAST_END)) - Date.parse(keyOf(TODAY))) / 86400000) + 1);
    cells = Array.from({ length: days }, (_, i) => addDays(TODAY, i));
  }

  return (
    <>
      <header className="da-section-heading da-calendar-heading"><div><span className="da-kicker">DAYAIR · CALENDAR</span><h1>{t('날씨와 함께 보는 캘린더')}</h1><p>{t('날짜를 선택하면 날씨와 일정 정보를 확인할 수 있어요.')}</p></div><span className="da-heading-symbol" aria-hidden="true">▦</span></header><div className="calendar-toolbar">
        <div className="month-title">
          {showMonth
            ? <h2>{localizedDate(month, language, {year:'numeric',month:'long'})}</h2>
            : <><div><span className="eyebrow">WEATHER FORECAST</span><h2>{t('단기 예보')}</h2></div><div className="range"><span><small>{t("오늘")}</small>{localizedDate(TODAY, language)}</span><span><small>{t('마지막')}</small>{localizedDate(FORECAST_END, language)}</span></div></>}
          {showMonth && (
            <div className="month-controls">
              <button aria-label={t('이전 달')} onClick={() => onMove(-1)}>‹</button>
              <button aria-label={t('다음 달')} onClick={() => onMove(1)}>›</button>
            </div>
          )}
        </div>
        <button className="toggle-button" type="button" onClick={() => onSelect(TODAY)}>{t("오늘")}</button>
        <button className="toggle-button" aria-pressed={showMonth} onClick={onToggle}>{showMonth ? t('단기 예보') : t('전체 달력')}</button>
      </div>
      <div className="calendar-legend">
  <span>
    <i className="important-star legend-star">★</i>
    {t('중요 일정')}
  </span>
  <span className="calendar-legend-tip">
    {t('날짜를 선택하면 상세 정보를 확인할 수 있어요.')}
  </span>
</div>
      <div className={`calendar-grid ${showMonth ? '' : 'compact'}`}>
        {showMonth && WEEK.map((d, i) => <div key={d} className={`weekday ${i === 0 ? 'sunday' : ''}`}>{localizedWeekday(new Date(2026, 10, 1 + i), language)}</div>)}
        {cells.map(date => {
          const key = keyOf(date);
          const current = !showMonth || date.getMonth() === m;
          const forecast = inForecast(date);
          const data = forecast && hasWeatherData(date) ? environment(date) : null;
          const dayEntries = entries[key] || [];
          return (
            <button key={key} onClick={() => onSelect(date)}
              aria-label={`${localizedDate(date, language)}${data ? `, ${t(data.weather)}, ${temperatureText(data)}` : `, ${t('예보 없음')}`}`}
              aria-pressed={selectedKey === key}
              className={`day-cell ${data ? '' : 'no-forecast'} ${isPast(date) ? 'past' : ''} ${current ? '' : 'outside'} ${selectedKey === key ? 'selected' : ''} ${date.getDay() === 0 ? 'sunday' : ''}`}>
              <div className="day-number">
                <span className={key === todayKey ? 'today-number' : ''}>{date.getDate()}</span>
                {!showMonth && <small>{localizedWeekday(date, language)}</small>}
                {dayEntries.some(e => e.important) && <i className="important-star" aria-label={t('중요 일정 있음')}>★</i>}
                {dayEntries.length > 0 && (
  <span
    className="day-event-dot"
    title={`${t('일정 및 메모')} ${dayEntries.length}`}
    aria-label={`${t('등록된 일정 및 메모')} ${dayEntries.length}`}
  />
)}
              </div>
              {data && <div className="cell-weather"><WeatherIcon weather={data.weather} size="small" /><strong>{temperatureText(data)}</strong></div>}
            </button>
          );
        })}
      </div>
    </>
  );
}
