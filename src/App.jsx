import { LanguageProvider, useLanguage, localizedDate, localizedLocation } from './i18n';
import { useEffect, useRef, useState } from 'react';
import Welcome from './components/Welcome';
import Home from './components/Home';
import Sidebar from './components/Sidebar';
import Calendar from './components/Calendar';
import DayDetail from './components/DayDetail';
import SchedulePanel from './components/SchedulePanel';
import EntryModal from './components/EntryModal';
import AIPage from './components/AIPage';
import Settings from './components/Settings';
import SmartNotifications from './components/SmartNotifications';
import AuthPage from './components/AuthPage';
import { api } from './api';
import useToday from './useToday';
import useWeather from './useWeather';
import { LOCATION, WEEK, keyOf, environment, inForecast, setWeatherLocation } from './data';
import { DEFAULT_LOCATION_ID, getLocation } from './locations';
import { getMascotCondition } from './components/WeatherMascot';

const TITLES = { home: '홈', calendar: '캘린더', schedule: '일정 · 메모', ai: 'AI', settings: '설정' };
const WELCOME_MS = 4700;
const FADE_MS = 300;

function Dashboard({ user, onLogout, onExpired }) {
  const { t, language } = useLanguage();
  const today = useToday();
  const [locationId, setLocationId] = useState(() => {
    const id = getLocation(user.locationId)?.id || DEFAULT_LOCATION_ID;
    setWeatherLocation(id);
    return id;
  });
  const weather = useWeather(locationId);
  const [welcome, setWelcome] = useState('shown');
  const [tab, setTab] = useState('home');
  const [expanded, setExpanded] = useState(false);
  const [month, setMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState(today);
  const [entries, setEntries] = useState({});
  const [preparations, setPreparations] = useState({});
  const [modal, setModal] = useState(null);
  const [apiError, setApiError] = useState(false);
  const [notificationSettings, setNotificationSettings] = useState(null);
  useEffect(() => {
    let active = true;
    api.getSettings().then(result => {
      if (active && result?.settings) setNotificationSettings({
        schedule: result.settings.notificationEnabled,
        weather: result.settings.weatherNotificationEnabled,
        ai: result.settings.aiRecommendationEnabled
      });
    }).catch(() => { if (active) setNotificationSettings({schedule:false, weather:false, ai:false}); });
    return () => { active = false; };
  }, []);

  // Every server call goes through run(): an expired session returns to the login screen, other failures show a notice.
  // It resolves to the response, or null when the call failed.
  const run = async call => {
    try { setApiError(false); return await call(); }
    catch (error) { if (error.status === 401) onExpired(); else setApiError(true); return null; }
  };
  const changeLocation = async nextId => {
    const result = await run(() => api.updatePreferences({ locationId: nextId }));
    if (!result) throw new Error('location-save-failed');
    setWeatherLocation(result.preferences.locationId);
    setLocationId(result.preferences.locationId);
  };
  useEffect(() => { // load this account's records once
    let alive = true;
    Promise.all([run(api.listEntries), run(api.listPreparations)]).then(([e, p]) => {
      if (!alive) return;
      if (e) setEntries(e.entries);
      if (p) setPreparations(p.preparations);
    });
    return () => { alive = false; };
  }, []);

  const dismissWelcome = () => setWelcome(w => (w === 'shown' ? 'leaving' : w));
  useEffect(() => {
    if (welcome === 'shown') { const t = setTimeout(dismissWelcome, WELCOME_MS); return () => clearTimeout(t); }
    if (welcome === 'leaving') { const t = setTimeout(() => setWelcome('gone'), FADE_MS); return () => clearTimeout(t); }
  }, [welcome]);

  // When the real date rolls over, follow it if the user was looking at "today" / the current month.
  const previousToday = useRef(today);
  useEffect(() => {
    const prev = previousToday.current;
    if (keyOf(prev) === keyOf(today)) return;
    previousToday.current = today;
    setSelected(sel => (keyOf(sel) === keyOf(prev) ? today : sel));
    setMonth(m => (m.getFullYear() === prev.getFullYear() && m.getMonth() === prev.getMonth() ? new Date(today.getFullYear(), today.getMonth(), 1) : m));
  }, [today]);

  const todayEnv = environment(today);
  const todayKey = keyOf(today);
  const todayEntries = entries[todayKey] || [];
  const [alertLead, setAlertLead] = useState(() => {
    const stored = Number(localStorage.getItem('dayair-alert-lead') || 30);
    return [10, 30, 60].includes(stored) ? stored : 30;
  });
  const [nowMinute, setNowMinute] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNowMinute(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);
  const [activeAlert, setActiveAlert] = useState(null);
  // Check all schedules once per minute. A short grace period handles timer throttling
  // and reopening the tab without repeatedly notifying the same event.
  useEffect(() => {
    if (welcome !== 'gone' || notificationSettings?.schedule !== true) return;
    const candidates = Object.entries(entries).flatMap(([date, items]) =>
      (items || []).filter(item => item.type === '일정' && /^\d{2}:\d{2}$/.test(item.time || '')).map(item => ({
        item, date, start: new Date(`${date}T${item.time}:00`).getTime()
      }))
    ).filter(({start}) => Number.isFinite(start)).sort((a,b) => a.start - b.start);
    const candidate = candidates.find(({item, start}) => {
      const trigger = start - alertLead * 60000;
      const key = `dayair-alert:${user.id || user.userId || user.email}:${item.id}:${start}`;
      return nowMinute >= trigger && nowMinute < start && !sessionStorage.getItem(key);
    });
    if (!candidate) return;
    const {item, date, start} = candidate;
    const id = `dayair-alert:${user.id || user.userId || user.email}:${item.id}:${start}`;
    sessionStorage.setItem(id, '1');
    // Only use weather tied to the actual schedule time; never invent a forecast.
    let advice = '';
    if (weather.status === 'live') {
      try {
        const forecast = environment(new Date(start));
        if (forecast?.available === true && (forecast.rain === true || Number(forecast.precipProb) >= 60)) {
          advice = ' 외출할 때 우산을 확인해 주세요.';
        }
      } catch { /* Weather may be unavailable. The schedule reminder still works. */ }
    }
    setActiveAlert({id, message: `「${item.text}」 일정이 ${alertLead}분 후 시작돼요.${advice}`});
  }, [entries, nowMinute, alertLead, welcome, notificationSettings?.schedule, weather.status, user]);
  const env = environment(selected);
  const selectedKey = keyOf(selected);
  const dayEntries = entries[selectedKey] || [];
  const moveMonth = delta => setMonth(new Date(month.getFullYear(), month.getMonth() + delta, 1));
  const selectDate = date => { setSelected(date); if (date.getMonth() !== month.getMonth() || date.getFullYear() !== month.getFullYear()) setMonth(new Date(date.getFullYear(), date.getMonth(), 1)); };
  const goToday = () => { setTab('calendar'); selectDate(today); };
  const openDate = key => { const date = new Date(`${key}T12:00:00`); if (!inForecast(date)) setExpanded(true); selectDate(date); setTab('calendar'); };
  const putInDate = (map, item) => ({ ...map, [item.date]: [...(map[item.date] || []), item] });
  const replaceInDate = (map, item) => ({ ...map, [item.date]: (map[item.date] || []).map(x => (x.id === item.id ? item : x)) });
  const dropFromDate = (map, date, id) => ({ ...map, [date]: (map[date] || []).filter(x => x.id !== id) });

  // 일정 · 메모: create / update / delete
  const addEntry = async entry => {
    const dateKey = keyOf(modal?.date || selected);
    if (entry.type === '준비물') { if (await addPreparation(entry.text, modal?.source || 'user', dateKey)) setModal(null); return; }
    const res = await run(() => api.createEntry({ ...entry, date: dateKey, source: modal?.source || 'user' }));
    if (res) { setEntries(m => putInDate(m, res.item)); setModal(null); }
  };
  const editEntry = async (id, patch) => {
    const res = await run(() => api.updateEntry(id, patch));
    if (res) { setEntries(m => replaceInDate(m, res.item)); setModal(null); }
  };
  const removeEntry = async (dateKey, id) => { if (await run(() => api.deleteEntry(id))) setEntries(m => dropFromDate(m, dateKey, id)); };

  // 준비물: create / update (check) / delete
  const addPreparation = async (text, source = 'user', dateKey = selectedKey) => {
    const value = text?.trim();
    if (!value) return false;
    if ((preparations[dateKey] || []).some(item => item.text === value)) return true;
    const res = await run(() => api.createPreparation({ date: dateKey, text: value, source }));
    if (res) setPreparations(m => putInDate(m, res.item));
    return Boolean(res);
  };
  const togglePreparation = async (dateKey, id) => {
    const item = (preparations[dateKey] || []).find(x => x.id === id);
    if (!item) return;
    const res = await run(() => api.updatePreparation(id, { checked: !item.checked }));
    if (res) setPreparations(m => replaceInDate(m, res.item));
  };
  const removePreparation = async (dateKey, id) => { if (await run(() => api.deletePreparation(id))) setPreparations(m => dropFromDate(m, dateKey, id)); };
  const openEdit = (dateKey, item) => setModal({ edit: item, date: new Date(`${dateKey}T12:00:00`) });

  const shellWeather = getMascotCondition(todayEnv?.weather, todayEnv?.temperature, todayEnv?.pm10, todayEnv?.pm25);
  const fullPage = tab === 'home' || tab === 'schedule' || tab === 'ai' || tab === 'settings';
  return (
    <>
      <SmartNotifications message={activeAlert?.message || ''} enabled={welcome === 'gone' && Boolean(activeAlert)} />
      {welcome !== 'gone' && <Welcome env={todayEnv} leaving={welcome === 'leaving'} onDismiss={dismissWelcome} />}
      <div className={`app-shell dayair-shell-${new Date().getHours() >= 18 || new Date().getHours() < 6 ? 'night' : 'day'} dayair-weather-${shellWeather}`} aria-hidden={welcome === 'shown'}>
        <Sidebar tab={tab} onTab={setTab} />
        <main>
          <header className="topbar"><span className="topbar-product"><span className="topbar-mark">✦</span> DAYAIR <span className="topbar-breadcrumb">/ {t(tab)}</span></span><div><span className={`live-pill ${weather.status}`}>{weather.status === 'live' ? (weather.stale ? `○ ${t('저장된 예보')}` : `● ${t('liveWeather')}`) : weather.status === 'unavailable' ? `○ ${t('날씨 정보 없음')}` : `○ ${t('loading')}`}</span><span className="header-divider" /><span className="location-dot" />{localizedLocation(LOCATION, language)}<span className="header-divider" />{localizedDate(today, language, {year:'numeric',month:'short',day:'numeric',weekday:'short'})}
          <span className="header-divider" />
<button
  type="button"
  className="topbar-logout"
  onClick={onLogout}
>
  {t('로그아웃')}
</button>

</div></header>
          <div className="page">
           
{tab === 'home' && (
  <section className="page-heading">
    <div>
      <span className="eyebrow">YOUR DAILY WORKSPACE</span>
      <h1>{t(tab)}</h1>
    </div>

    <button
      className="outline-button"
      onClick={goToday}
    >
      {t('today')}
    </button>   
  </section>
)}

            {tab === 'home' && <Home hourly={weather.hourly || []} userName={user.name} todayEnv={todayEnv} entries={entries} preparations={preparations} onGoCalendar={goToday} onGoSchedule={() => setTab('schedule')} onGoAI={() => setTab('ai')} onAdd={() => setModal('entry')} onTogglePreparation={togglePreparation} />}
            {tab === 'calendar' && <div className="content-grid"><section className="calendar-panel"><Calendar month={month} selectedKey={selectedKey} entries={entries} expanded={expanded} onToggle={() => setExpanded(e => !e)} onMove={moveMonth} onSelect={selectDate} /></section><aside className="detail-column"><DayDetail date={selected} env={env} weather={weather} />
  <section className="calendar-ai-link">
    <div className="calendar-ai-link-content">
      <span className="calendar-ai-link-icon">✦</span>

      <div>
        <h3>{t("이 날짜의 AI 분석")}</h3>
        <p>
          {t("선택한 날짜의 날씨와 일정을 바탕으로")}
          {t("AI에게 질문해 보세요.")}
        </p>
      </div>
    </div>

  <button
    type="button"
    className="calendar-ai-link-button"
    onClick={() => setTab('ai')}
  >
    {t('AI와 대화하기')} <span aria-hidden="true">→</span>
  </button>
</section>
<section className="schedule-card"><div className="section-title"><h3>{t('일정')} <span>{dayEntries.length}</span></h3><button className="add-button" onClick={() => setModal('entry')}>+</button></div>{dayEntries.length ? dayEntries.map(item => <div className="entry" key={item.id}><i /> <div><span>{item.time || t('메모')}</span><p>{item.text}{item.important && '  ⭐'}</p></div><span className="item-actions"><button aria-label={`${item.text} ${t("수정")}`} onClick={() => openEdit(selectedKey, item)}>✎</button><button aria-label={`${item.text} ${t("삭제")}`} onClick={() => removeEntry(selectedKey, item.id)}>×</button></span></div>) : <div className="empty-entry">{t("등록된 일정이 없어요.")}</div>}</section></aside></div>}
            {tab === 'schedule' && <SchedulePanel entries={entries} preparations={preparations} onAdd={() => setModal('entry')} onOpenDate={openDate} onTogglePreparation={togglePreparation} onEdit={openEdit} onRemoveEntry={removeEntry} onRemovePreparation={removePreparation} />}
            {tab === 'ai' && 
<AIPage
  key={locationId}
  date={selected}
  env={env}
  getEnvironment={environment}
    entries={dayEntries}
  allEntries={entries}
  onDateChange={selectDate}
  onAddPreparation={(text, dateKey) =>
    addPreparation(text, 'ai', dateKey || selectedKey)
  }
  onRecommend={(item, dateKey) =>
    setModal({
      initialValues: item,
      date: new Date(`${dateKey}T12:00:00`),
      source: 'ai'
    })
  }
/>
}
            {tab === 'settings' && (
  <Settings
    user={user}
    onLogout={onLogout}
    locationId={locationId}
    onLocationChange={changeLocation}
    onSettingsChange={({ notifications }) => {
      setNotificationSettings(notifications);
    }}
    onAlertLeadChange={setAlertLead}
  />
)}
            {apiError && <p className="api-error" role="alert">서버와 통신하지 못했어요. 잠시 후 다시 시도해 주세요.</p>}
          </div>
        </main>
        {modal && <EntryModal key={modal.edit?.id ?? 'new'} date={modal.date || selected} entry={modal.edit} initialValues={modal.initialValues} onSave={modal.edit ? patch => editEntry(modal.edit.id, patch) : addEntry} onClose={() => setModal(null)} />}
      </div>
    </>
  );
}

function AppContent()  {
  const [user, setUser] = useState(undefined); // undefined = checking the session, null = signed out
  useEffect(() => { api.me().then(r => setUser(r.user), () => setUser(null)); }, []);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const logout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    setLogoutError('');
    try {
      await api.logout();
      setUser(null);
    } catch (error) {
      if (error?.status === 401) setUser(null);
      else setLogoutError('로그아웃에 실패했어요. 서버 연결을 확인하고 다시 시도해 주세요.');
    } finally { setLoggingOut(false); }
  };
  if (user === undefined) return <div className="auth-page" aria-busy="true" />;
  if (!user) return <AuthPage onAuth={setUser} />;
  return <>
    <Dashboard key={user.id} user={user} onLogout={logout} onExpired={() => setUser(null)} />
    {(loggingOut || logoutError) && <div role="status" aria-live="polite" className="dayair-auth-toast">
      {loggingOut ? '로그아웃 중...' : logoutError}
    </div>}
  </>;
}
export default function App() {
  return (
    <LanguageProvider>
      <AppContent />
    </LanguageProvider>
  );
}
