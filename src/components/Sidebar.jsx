import DayAirLogo from './DayAirLogo';
import { useLanguage } from '../i18n';

const ICONS = {
  home: <><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z" /></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/></>,
  schedule: <><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></>,
  ai: <><path d="m12 2 2.1 6.9L21 11l-6.9 2.1L12 20l-2.1-6.9L3 11l6.9-2.1zM19 19l.7 1.3L21 21l-1.3.7L19 23l-.7-1.3L17 21l1.3-.7z"/></>,
  settings: <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.8 1.8 0 0 0 .36 2l-1.7 1.7a1.8 1.8 0 0 0-2-.36l-1 .4-.4 2.1h-2.4l-.4-2.1-1-.4a1.8 1.8 0 0 0-2 .36l-1.7-1.7a1.8 1.8 0 0 0 .36-2l-.4-1-2.1-.4v-2.4l2.1-.4.4-1a1.8 1.8 0 0 0-.36-2L8.9 6.1a1.8 1.8 0 0 0 2 .36l1-.4.4-2.1h2.4l.4 2.1 1 .4a1.8 1.8 0 0 0 2-.36l1.7 1.7a1.8 1.8 0 0 0-.36 2l.4 1 2.1.4v2.4l-2.1.4z" transform="translate(-1 -1) scale(.94)"/></>,
};
const TABS = ['home', 'calendar', 'schedule', 'ai', 'settings'];
export default function Sidebar({ tab, onTab }) {
  const { t } = useLanguage();
  return <aside className="sidebar">
    <a className="brand" href="./" aria-label="DayAir 홈"><DayAirLogo /></a>
    <nav aria-label={t('mainNavigation')}>
      {TABS.map(id => <button key={id} className={tab === id ? 'active' : ''} onClick={() => onTab(id)} aria-current={tab === id ? 'page' : undefined}>
        <span className="nav-symbol" aria-hidden="true"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{ICONS[id]}</svg></span>{t(id)}
      </button>)}
    </nav>
    <div className="sidebar-footer"><span className="sidebar-footer-dot" /><div><strong>DayAir Workspace</strong><small>{t("오늘을 더 스마트하게")}</small></div></div>
  </aside>;
}
