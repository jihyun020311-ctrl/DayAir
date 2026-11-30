import { useState } from 'react';
import WeatherIcon from './WeatherIcon';
import WeatherMascot, { getMascotCondition } from './WeatherMascot';
import { useLanguage, localizedDate, localizedLocation } from '../i18n';
import { getComfortPrediction, getComfortScore } from '../ai/comfortScore';
import { LOCATION, TODAY, keyOf, temperatureText } from '../data';
import { displayRating } from '../ai/ratingPolicy';

export default function Home({
  hourly = [],
  userName,
  todayEnv,
  entries,
  preparations,
  onGoCalendar,
  onGoSchedule,
  onGoAI,
  onAdd,
  onTogglePreparation
}) {
  const { t, language } = useLanguage();
  const todayKey = keyOf(TODAY);
  const hourNow = new Date().getHours();
  const night = hourNow < 6 || hourNow >= 18;
  const koreanToday = new Date(Date.now() + 9*3600000).toISOString().slice(0,10);

  // 기존 MLP 쾌적도 분석 유지
  const prediction = getComfortPrediction(TODAY, todayEnv);
  const comfortScore = getComfortScore(prediction);

  const comfortLabel = prediction
    ? displayRating(prediction, t)
    : t('데이터 없음');

  const calendarStart = new Date(TODAY.getFullYear(), TODAY.getMonth(), 1);
  const calendarCells = Array.from({length: calendarStart.getDay() + new Date(TODAY.getFullYear(), TODAY.getMonth()+1, 0).getDate()}, (_, index) => {
    const day = index - calendarStart.getDay() + 1;
    return day > 0 ? { day, key: keyOf(new Date(TODAY.getFullYear(), TODAY.getMonth(), day)) } : null;
  });
  const advice = (() => {
    const weather = String(todayEnv?.weather || '');
    const temp = Number(todayEnv?.temperature);
    const pm25 = Number(todayEnv?.pm25);
    const pm10 = Number(todayEnv?.pm10);
    if (todayEnv?.available === false || !todayEnv) return language === 'ko' ? '날씨 정보를 확인하면 외출 준비물을 추천해 드려요.' : 'Check the weather to get a preparation tip.';
    if (todayEnv?.rain || /비|소나기|rain|shower/i.test(weather)) return language === 'ko' ? '오늘은 비가 예상돼요. 외출할 때 우산을 챙기세요.' : 'Rain is expected today. Take an umbrella.';
    if (/눈|snow/i.test(weather)) return language === 'ko' ? '오늘은 눈이 예상돼요. 미끄럼에 주의하고 따뜻하게 입으세요.' : 'Snow is expected today. Dress warmly and watch your step.';
    if ((Number.isFinite(pm25) && todayEnv?.pm25 != null && pm25 > 35) || (Number.isFinite(pm10) && todayEnv?.pm10 != null && pm10 > 80)) return language === 'ko' ? '오늘은 미세먼지 농도가 높아요. 외출 시 마스크를 챙기세요.' : 'Air pollution is elevated. Consider taking a mask.';
    if (Number.isFinite(temp) && todayEnv?.temperature != null && temp <= 10) return language === 'ko' ? '오늘은 쌀쌀해요. 따뜻한 겉옷을 챙기세요.' : 'It is chilly today. Bring a warm jacket.';
    if (Number.isFinite(temp) && todayEnv?.temperature != null && temp >= 28) return language === 'ko' ? '오늘은 더워요. 물을 챙기고 햇볕을 피하세요.' : 'It is hot today. Bring water and avoid strong sun.';
    return language === 'ko' ? '오늘은 외출하기 좋은 날씨예요. 일정과 준비물을 확인해 보세요.' : 'The weather looks comfortable. Check your plans before heading out.';
  })();

  const [selectedDay, setSelectedDay] = useState(todayKey);
  const selectedEntries = (entries[selectedDay] || []);
  const selectedSchedules = selectedEntries.filter(item => item.type !== '메모').sort((a,b)=>(a.time || '').localeCompare(b.time || '')).slice(0,2);
  const selectedMemos = selectedEntries.filter(item => item.type === '메모').slice(0,1);
  const selectedDate = new Date(`${selectedDay}T12:00:00`);
  const selectedLabel = language === 'ko' ? `${selectedDate.getMonth()+1}월 ${selectedDate.getDate()}일` : selectedDate.toLocaleDateString('en-US',{month:'short',day:'numeric'});
  const currentHour = new Date().getHours();
  const greeting = currentHour < 11 ? t('좋은 아침이에요') : currentHour < 18 ? t('좋은 하루예요') : t('좋은 저녁이에요');
  const futureSlots = hourly.filter(slot => `${slot.date}T${slot.time}` >= `${koreanToday}T${new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',hour12:false,timeZone:'Asia/Seoul'})}`).slice(0,12);
  const skyCondition = getMascotCondition(todayEnv?.weather, todayEnv?.temperature, todayEnv?.pm10, todayEnv?.pm25);
  return (
    <section className={`dayair-visual-home da-unified-home ${night ? 'night' : 'day'} sky-${skyCondition}`}>
      <div className="visual-sky-hero">
        <header className="da-unified-heading">
          <h1>{greeting}{userName ? `, ${userName}${language === 'ko' ? '님' : ''}` : ''}!</h1>
          <span>{localizedLocation(LOCATION,language)} · {localizedDate(TODAY,language)}</span>
        </header>

        <section className="da-unified-weather glass-pane" aria-label={language === 'ko' ? '날씨와 외출 준비' : 'Weather and outing preparation'}>
          <div className="da-unified-weather-top">
            <div className="da-unified-conditions">
              <span className="da-unified-overline">{language === 'ko' ? '현재 날씨' : 'Current weather'}</span>
              <div className="da-unified-current">
                <div className="da-unified-temperature">
                  <strong>{todayEnv && todayEnv.available !== false ? temperatureText(todayEnv) : '—°'}</strong>
                  <span>{t(todayEnv?.weather || '날씨 정보 없음')}</span>
                  <small>{t('최저')} {todayEnv?.low ?? '—'}° · {t('최고')} {todayEnv?.high ?? '—'}°</small>
                </div>
                <WeatherMascot weather={todayEnv?.weather} temperature={todayEnv?.temperature} pm10={todayEnv?.pm10} pm25={todayEnv?.pm25} size="large" className="da-unified-mascot" />
              </div>
            </div>
            <div className="da-unified-comfort">
              <div className="da-unified-score-area">
                <span className="da-unified-overline">{t('외출 쾌적도')}</span>
                <div className="da-unified-score"><strong>{comfortScore ?? '—'}</strong><small>{comfortScore == null ? '' : '/100'}</small></div>
                <b>{comfortLabel}</b>
              </div>
              <div className="da-unified-metrics">
                <div><span>{t('기온')}</span><strong>{todayEnv?.temperature ?? '—'}°</strong></div>
                <div><span>{t('습도')}</span><strong>{todayEnv?.humidity ?? '—'}%</strong></div>
                <div><span>{t('풍속')}</span><strong>{todayEnv?.windSpeed ?? todayEnv?.wind ?? '—'} m/s</strong></div>
                <div><span>{t('미세먼지')}</span><strong>{todayEnv?.pm10 ?? '—'}</strong></div>
              </div>
            </div>
          </div>
          <div className="da-unified-hourly" aria-label={t('시간대별 날씨')}>
            {futureSlots.length ? <div className="da-unified-hourly-track">{futureSlots.map((slot,i)=><div className="da-unified-hour" key={`${slot.date}-${slot.time}`}><span>{i===0?t('지금'):slot.time}</span><WeatherIcon weather={slot.weather} size="small" night={Number(slot.time.slice(0,2))<6||Number(slot.time.slice(0,2))>=19}/><strong>{Number.isFinite(Number(slot.temperature))?`${Math.round(Number(slot.temperature))}°`:'—'}</strong></div>)}</div> : <p className="visual-no-data">{t('예보를 불러오지 못했어요. API 연결을 확인해 주세요.')}</p>}
          </div>
          <div className="da-unified-ai">
            <div className="da-unified-ai-copy"><span className="da-unified-overline">✦ {language === 'ko' ? '오늘의 AI 추천' : 'Today’s AI tip'}</span><p>{advice}</p></div>
            <button type="button" onClick={onGoAI}>{language === 'ko' ? '오늘의 AI와 대화하기' : 'Chat with AI today'} <span aria-hidden="true">→</span></button>
          </div>
        </section>

        <section className="da-unified-plans glass-pane" aria-label={language === 'ko' ? '캘린더와 일정 메모 요약' : 'Calendar, schedule and memo summary'}>
          <div className="da-unified-calendar">
            <div className="da-unified-plan-head"><h2>{language === 'ko' ? `${TODAY.getMonth()+1}월 캘린더` : TODAY.toLocaleDateString('en-US',{month:'long',year:'numeric'})}</h2><button type="button" onClick={onGoCalendar} aria-label={language === 'ko' ? '캘린더 화면으로 이동' : 'Open calendar'}>↗</button></div>
            <div className="da-unified-calendar-grid">
              {(language === 'ko' ? ['일','월','화','수','목','금','토'] : ['S','M','T','W','T','F','S']).map((day,i)=><span className="da-unified-weekday" key={i}>{day}</span>)}
              {calendarCells.map((cell,i)=>cell ? <button type="button" key={cell.key} className={`${cell.key === selectedDay ? 'is-selected' : ''} ${cell.key === todayKey ? 'is-today' : ''}`} onClick={()=>setSelectedDay(cell.key)} aria-label={`${cell.day}${language === 'ko' ? '일 선택' : ' select date'}`}>{cell.day}{entries[cell.key]?.length > 0 && <i aria-hidden="true" />}</button> : <span key={`blank-${i}`} />)}
            </div>
          </div>
          <div className="da-unified-agenda">
            <div className="da-unified-plan-head"><h2>{selectedLabel} · {language === 'ko' ? '일정 및 메모' : 'Plans & memos'}</h2><button type="button" className="da-unified-see-all" onClick={onGoSchedule}>{language === 'ko' ? '전체 보기' : 'View all'} <span aria-hidden="true">→</span></button></div>
            <div className="da-unified-agenda-content">
              <div className="da-unified-agenda-section"><span className="da-unified-agenda-label">{language === 'ko' ? '일정' : 'Schedules'}</span>{selectedSchedules.length ? selectedSchedules.map(item=><div className="da-unified-agenda-line" key={item.id}><time>{item.time || '—'}</time><strong>{item.text}</strong></div>) : <p className="da-unified-empty">{language === 'ko' ? '등록된 일정이 없어요.' : 'No schedules for this date.'}</p>}</div>
              <div className="da-unified-agenda-section"><span className="da-unified-agenda-label">{language === 'ko' ? '메모' : 'Memos'}</span>{selectedMemos.length ? selectedMemos.map(item=><div className="da-unified-agenda-line" key={item.id}><strong>{item.text}</strong></div>) : <p className="da-unified-empty">{language === 'ko' ? '등록된 메모가 없어요.' : 'No memos for this date.'}</p>}</div>
            </div>
          </div>
        </section>
      </div>
    </section>
  );
}
