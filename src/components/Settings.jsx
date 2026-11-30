import { useLanguage, localizedLocation } from '../i18n';
import { useEffect, useRef, useState } from 'react';
import { LOCATIONS, PROVINCES } from '../locations';
import { api } from '../api';

const NOTIFICATION_FIELDS = { schedule: 'notificationEnabled', weather: 'weatherNotificationEnabled', ai: 'aiRecommendationEnabled' };

export default function Settings({ user, onLogout, locationId, onLocationChange, onSettingsChange, onAlertLeadChange }) {
  const { language, setLanguage, t } = useLanguage();
  const [notifications, setNotifications] = useState({ schedule: true, weather: true, ai: true });
  const [theme, setTheme] = useState('light');
  const [alertLead, setAlertLead] = useState(() => Number(localStorage.getItem('dayair-alert-lead') || 30));
  const [savingLocation, setSavingLocation] = useState(false);
  const [locationError, setLocationError] = useState(false);
  const [locationSearch, setLocationSearch] = useState('');
  const [locationPickerOpen, setLocationPickerOpen] = useState(false);
  const [savingSettings, setSavingSettings] = useState(true);
  const [settingsError, setSettingsError] = useState(false);
  const pickerRef = useRef(null);
  const searchRef = useRef(null);

  const applySettings = settings => {
    if (!settings) return;
    const nextNotifications = {
      schedule: Boolean(settings.notificationEnabled),
      weather: Boolean(settings.weatherNotificationEnabled),
      ai: Boolean(settings.aiRecommendationEnabled)
    };
    setNotifications(nextNotifications);
    const nextTheme = settings.theme === 'dark' ? 'dark' : 'light';
    setTheme(nextTheme);
    document.documentElement.dataset.theme = nextTheme;
    onSettingsChange?.({ notifications: nextNotifications, theme: nextTheme });
  };

  useEffect(() => {
    let alive = true;
    api.getSettings()
      .then(result => { if (alive) applySettings(result.settings); }, () => { if (alive) setSettingsError(true); })
      .finally(() => { if (alive) setSavingSettings(false); });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!locationPickerOpen) return;
    searchRef.current?.focus();
    const closeOnOutsideClick = event => {
      if (!pickerRef.current?.contains(event.target)) {
        setLocationPickerOpen(false);
        setLocationSearch('');
      }
    };
    const closeOnEscape = event => {
      if (event.key === 'Escape') {
        setLocationPickerOpen(false);
        setLocationSearch('');
      }
    };
    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [locationPickerOpen]);

  const saveSettings = async patch => {
    setSavingSettings(true);
    setSettingsError(false);
    try { applySettings((await api.updateSettings(patch)).settings); }
    catch { setSettingsError(true); }
    finally { setSavingSettings(false); }
  };

  const changeLocation = async selectedId => {
    setSavingLocation(true);
    setLocationError(false);
    try {
      await onLocationChange(selectedId);
      setLocationPickerOpen(false);
      setLocationSearch('');
    } catch { setLocationError(true); }
    finally { setSavingLocation(false); }
  };

  const provinceGroups = PROVINCES.map(province => ({
    ...province,
    ids: LOCATIONS.filter(location => location.province === province.ko).map(location => location.id)
  }));
  const [selectedProvince, setSelectedProvince] = useState('');
  const query = locationSearch.trim().toLocaleLowerCase();
  const byId = new Map(LOCATIONS.map(location => [location.id, location]));
  const matchesCity = location => [location.name, localizedLocation(location.name, 'en'), location.id]
    .some(value => String(value ?? '').toLocaleLowerCase().includes(query));
  const visibleGroups = provinceGroups.map(group => ({
    ...group,
    cities: group.ids.map(id => byId.get(id)).filter(Boolean)
      .sort((a, b) => localizedLocation(a.name, language).localeCompare(localizedLocation(b.name, language), language === 'en' ? 'en' : 'ko'))
  })).filter(group => group.cities.length && (!query || [group.ko, group.en].some(name => name.toLocaleLowerCase().includes(query)) || group.cities.some(matchesCity)))
    .sort((a, b) => (language === 'en' ? a.en.localeCompare(b.en, 'en') : a.ko.localeCompare(b.ko, 'ko')));
  const activeProvince = visibleGroups.find(group => group.ko === selectedProvince) || visibleGroups[0];
  const visibleCities = activeProvince ? activeProvince.cities.filter(city => !query || [activeProvince.ko, activeProvince.en].some(name => name.toLocaleLowerCase().includes(query)) || matchesCity(city)) : [];
  const selectedLocation = LOCATIONS.find(location => location.id === locationId);

  return (
    <section className="settings-page">
      <div className="settings-intro">
        <span className="da-kicker">DAYAIR · PREFERENCES</span>
        <h1>{t('앱 설정')}</h1>
        <p>{t('dayair를 사용하는 데 필요한 설정만 간단하게 관리할 수 있어요.')}</p>
      </div>
      <div className="settings-list">
        <div className={`settings-section location-settings-section${locationPickerOpen ? ' picker-open' : ''}`}>
          <h3>{t('지역')}</h3>
          <div className="setting-row">
            <div><strong>{t('날씨 지역')}</strong></div>
            <div className="location-picker" ref={pickerRef}>
              <button type="button" className="location-picker-trigger" aria-haspopup="listbox" aria-expanded={locationPickerOpen} aria-controls="dayair-location-options" disabled={savingLocation}
                onClick={() => { setLocationPickerOpen(open => !open); setLocationSearch(''); setSelectedProvince(provinceGroups.find(group => group.ids.includes(locationId))?.ko || '경기도'); }}>
                <span>{selectedLocation ? localizedLocation(selectedLocation.name, language) : t('지역 선택')}</span>
                <span aria-hidden="true">⌄</span>
              </button>
              {locationPickerOpen && (
                <div className="location-picker-menu" id="dayair-location-options">
                  <input ref={searchRef} type="search" value={locationSearch} onChange={event => setLocationSearch(event.target.value)} placeholder={language === 'en' ? 'Search provinces and cities' : '시·도 또는 시·군·구 검색'} aria-label={language === 'en' ? 'Search provinces and cities' : '시·도 또는 시·군·구 검색'} />
                  <div className="location-hierarchy">
                    <div className="location-provinces" aria-label={language === 'en' ? 'Province or metropolitan city' : '시·도'}>
                      {visibleGroups.map(group => (
                        <button type="button" key={group.ko} className={group.ko === activeProvince?.ko ? 'selected' : ''}
                          onClick={() => setSelectedProvince(group.ko)}>
                          {language === 'en' ? group.en : group.ko}
                        </button>
                      ))}
                    </div>
                    <div className="location-cities" aria-label={language === 'en' ? 'City, county or district' : '시·군·구'}>
                      {visibleCities.map(location => (
                        <button type="button" key={location.id} className={location.id === locationId ? 'selected' : ''}
                          disabled={savingLocation} onClick={() => changeLocation(location.id)}>
                          {localizedLocation(location.name, language)}
                        </button>
                      ))}
                      {!visibleCities.length && <p className="muted">{t('검색 결과가 없어요.')}</p>}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
          {savingLocation && <p className="muted" role="status">{t('저장 중…')}</p>}
          {locationError && <p className="api-error" role="alert">{t('지역을 저장하지 못했어요. 다시 시도해 주세요.')}</p>}
        </div>
        <div className="settings-section">
          <h3>{t('언어')}</h3>
          <div className="setting-row">
            <div><strong>{t('표시 언어')}</strong><span>{t('앱에서 사용할 언어를 선택하세요.')}</span></div>
            <select value={language} onChange={event => setLanguage(event.target.value)}>
              <option value="ko">한국어</option><option value="en">English</option>
            </select>
          </div>
        </div>
        <div className="settings-section">
          <h3>{t('프로필')}</h3>
          <div className="setting-row"><div><strong>{user?.name || ''}</strong><span>{user?.email || ''}</span></div></div>
        </div>
        <div className="settings-section">
          <h3>{t('알림')}</h3>
          <div className="setting-row">
            <div><strong>{t('일정 시작 전 알림')}</strong><span>{t('일정별 한 번, 웹사이트 사용 중에만 표시돼요.')}</span></div>
            <select aria-label={t('일정 알림 시점')} value={alertLead} onChange={event => {
              const minutes = Number(event.target.value);
              setAlertLead(minutes);
              onAlertLeadChange?.(minutes);
              localStorage.setItem('dayair-alert-lead', String(minutes));
            }}>
              <option value={10}>{t('10분 전')}</option><option value={30}>{t('30분 전')}</option><option value={60}>{t('1시간 전')}</option>
            </select>
          </div>
          {[['schedule', t('scheduleAlert'), t('scheduleAlertDesc')]].map(([key, title, desc]) => (
            <div className="setting-row" key={key}>
              <div><strong>{title}</strong><span>{desc}</span></div>
              <button type="button" className={`switch ${notifications[key] ? 'on' : ''}`} disabled={savingSettings}
                onClick={() => saveSettings({ [NOTIFICATION_FIELDS[key]]: !notifications[key] })}
                aria-label={title} aria-pressed={notifications[key]}><span /></button>
            </div>
          ))}
        </div>
        <div className="settings-section">
          <h3>{t('화면')}</h3>
          <div className="setting-row">
            <div><strong>{t('테마')}</strong><span>{t('현재 화면 스타일')}</span></div>
            <select value={theme} disabled={savingSettings} onChange={event => saveSettings({ theme: event.target.value })}>
              <option value="light">{t('light')}</option><option value="dark">{t('dark')}</option>
            </select>
          </div>
          {settingsError && <p className="api-error" role="alert">{t('설정을 저장하거나 불러오지 못했어요. 다시 시도해 주세요.')}</p>}
        </div>
      </div>
    </section>
  );
}
