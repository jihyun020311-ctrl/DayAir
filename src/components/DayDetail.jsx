import TemperatureBar from './TemperatureBar';
import { useLanguage, localizedDate, localizedWeekday } from '../i18n';
import WeatherIcon from './WeatherIcon';
import { WEEK, TODAY, FORECAST_END, keyOf, formatDate, inForecast, hasWeatherData, temperatureText } from '../data';

export default function DayDetail({ date, env, weather }) {
  const { t, language } = useLanguage();
  const isToday = keyOf(date) === keyOf(TODAY);
  if (!inForecast(date) || !hasWeatherData(date)) {
    const future = !inForecast(date);
    return (
      <section className="day-detail">
        <div className="detail-heading">
          <h2>{localizedDate(date,language)} <span>{localizedWeekday(date,language)}</span></h2>
        </div>
        <p className="no-forecast-note">{env.partialForecast ? env.partialForecast.hours.map(hour => `${hour.time} ${hour.temperature}°C 예보`).join(' · ') : future ? t('아직 예보가 없어요.') : t('이 날의 날씨 기록이 없어요.')}
          {env.airText && env.airText !== '정보 없음' ? <small>{t('미세먼지')}: {t(env.airText)}</small> : future && <small>{localizedDate(FORECAST_END,language)} {t('까지 예보가 제공돼요.')}</small>}</p>
      </section>
    );
  }
  return (
    <section className="day-detail">
      <div className="detail-heading">
        <h2>{localizedDate(date,language)} <span>{localizedWeekday(date,language)}</span></h2>
        {isToday && <span className="date-badge">{t("오늘")}</span>}
      </div>
      <div className="detail-weather">
        <WeatherIcon weather={env.weather} />
        <div>
          <strong>{temperatureText(env)}</strong>
          <span>{t(env.forecastText || env.weather)}</span>
         <TemperatureBar low={env.low} high={env.high} />
        </div>
      </div>
      <div className="metrics">
        <div><span>{t('강수확률')}</span><strong>{env.precipProb == null ? '—' : Math.round(env.precipProb)}<small>%</small></strong></div>
        <div><span>{t('습도')}</span><strong>{env.humidity ?? '-'}<small>%</small></strong></div>
        <div><span>{t('바람')}</span><strong>{env.windSpeed ?? '-'}<small>m/s</small></strong></div>
        <div><span>{t('미세먼지')}</span><strong className={env.air === '나쁨' || !env.airKnown && env.airForecast?.weekly?.risk === '높음' ? 'bad-text' : 'green-text'}>{t(env.airText ?? (env.airKnown === false ? '정보 없음' : env.air))}</strong></div>
      </div>
      {(env.sample || env.archived || env.forecastType === 'mid' || weather?.stale) && <p className="data-source">{env.sample ? t('샘플 데이터') : env.archived ? t('저장된 당시 예보') : env.forecastType === 'mid' ? `${t('기상청 중기예보')}${env.forecastStale ? ` · ${t('이전 발표 사용 중')}` : ''}` : t('이전 응답 사용 중')}</p>}
      {env.tips.length > 0 && <div className="weather-tip"><span>{t('오늘의 준비')}</span><strong>{env.tips.map(t).join(' · ')}</strong></div>}
    </section>
  );
}
