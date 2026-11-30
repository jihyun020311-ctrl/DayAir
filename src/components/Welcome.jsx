import { useLanguage } from '../i18n';
import DayAirLogo from './DayAirLogo';
import WeatherMascot from './WeatherMascot';
export default function Welcome({env,leaving,onDismiss}) {
  const { t } = useLanguage();
  const night = new Date().getHours()<6 || new Date().getHours()>=18;
  return <button className={`weather-welcome visual-intro ${night?'night':'day'} ${leaving?'leaving':''}`} onClick={onDismiss} onKeyDown={e=>{if(e.key==='Escape')onDismiss();}} aria-label="홈 화면으로 이동">
    <span className="visual-intro-center"><WeatherMascot weather={env?.weather} temperature={env?.temperature} pm10={env?.pm10} pm25={env?.pm25} size="large" className="intro-brand-mascot" /><span className="visual-intro-logo"><DayAirLogo /></span><span className="visual-intro-caption">{t('날씨와 일정이 더 편한 하루')}</span><span className="visual-intro-track"><span/></span><span className="visual-intro-wait">{t('잠시만 기다려 주세요...')}</span></span>
  </button>;
}
