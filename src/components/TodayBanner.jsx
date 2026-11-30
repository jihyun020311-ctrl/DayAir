import { useLanguage } from '../i18n';
import WeatherIcon from './WeatherIcon';
import { LOCATION } from '../data';

export default function TodayBanner({ env }) {
  const { t } = useLanguage();
  if (env.available === false) return <section className="today-banner"><p>{LOCATION} · 날씨 정보를 아직 받지 못했어요.</p></section>;
  return (
    <section className="today-banner">
      <div className="hero-weather">
        <WeatherIcon weather={env.weather} size="large" />
        <div className="hero-weather-copy">
          <span className="pill">{t("오늘")}</span>
          <h2>{env.weather} <strong>{env.temperature}°</strong></h2>
          <p>{LOCATION} · 미세먼지 {env.air}</p>
          <div className="range"><span><small>최저</small>{env.low}°</span><span><small>최고</small>{env.high}°</span></div>
        </div>
      </div>
      <div className="hero-advice">
        <span className="tiny-label">오늘의 준비</span>
        <ul className="checklist">
          {env.checklist.map(c => <li key={c.label} className={c.needed ? 'needed' : ''}><i />{c.label}</li>)}
        </ul>
      </div>
      <div className="hero-score hero-summary">
        <span>오늘의 한마디</span>
        <strong>{env.rain ? '☂' : '☀'}</strong>
        <p>{env.rain ? '우산을 챙겨주세요.' : '가볍게 외출해도 좋아요.'}</p>
      </div>
    </section>
  );
}
