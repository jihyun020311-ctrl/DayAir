import { useLanguage, localizedDate } from '../i18n';
import { formatDate, RATINGS, hasWeatherData, keyOf, temperatureText } from '../data';
import { useEffect, useMemo, useState } from 'react';
import WeatherIcon from './WeatherIcon';
import { answerQuestion } from '../ai/aiEngine';
import { getComfortPrediction, getComfortScore } from '../ai/comfortScore';

function getQuestionDate(question, selectedDate) {
  const match = question.match(
  /(?:(\d{4})년\s*)?(\d{1,2})월\s*(\d{1,2})일/
);

  if (!match) {
    if (/모레/.test(question)) {
      const d = new Date();
      d.setDate(d.getDate() + 2);
      return d;
    }
    if (/내일/.test(question)) {
      const d = new Date();
      d.setDate(d.getDate() + 1);
      return d;
    }
    if (/오늘/.test(question)) return new Date();

    return selectedDate;
  }

  const year = match[1]
    ? Number(match[1])
    : selectedDate.getFullYear();

  const month = Number(match[2]);
  const day = Number(match[3]);

  const result = new Date(year, month - 1, day, 12);

  if (
    result.getFullYear() !== year ||
    result.getMonth() !== month - 1 ||
    result.getDate() !== day
  ) {
    return null;
  }

  return result;
}
const SUGGESTIONS = [
  '오늘 뭐 입을까?',
  '우산이 필요할까?',
  '오늘 일정 정리해줘'
];

function sourceLabel(source, t) {
  if (source === 'gemma') return 'AI';
  if (source === 'rule-based') return t('기본 응답');
  if (source === 'invalid-question') return t('질문 확인');
  if (source === 'validation' || source === 'forecast-validation') return t('입력 확인');
  return 'AI';
}



export default function AIPage({
  date,
  env,
    getEnvironment,
  entries,
  allEntries = {},
  onAddPreparation,
  onRecommend,
  onDateChange
}) {
  const { t, language } = useLanguage();

  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([]);
  const [pending, setPending] = useState(false);
  
  const preference = useMemo(() => getComfortPrediction(date, env), [date, env]);
  const [modelReady, setModelReady] = useState(false);
  useEffect(() => {
    let alive = true;
    const check = async () => {
      try {
        const response = await fetch('/api/ai/status', { signal: AbortSignal.timeout(4000) });
        const status = response.ok ? await response.json() : null;
        if (alive) setModelReady(Boolean(status?.connected));
      } catch { if (alive) setModelReady(false); }
    };
    check();
    const timer = setInterval(check, 15000);
    return () => { alive = false; clearInterval(timer); };
  }, []);

  const factors = useMemo(() => [
    { label: t('기온'), value: temperatureText(env, '°C') },
    { label: t('습도'), value: `${env.humidity ?? '—'}%` },
    { label: t('바람'), value: `${env.windSpeed ?? '—'} m/s` },
  ], [env, t]);



  const ask = async (value = question) => {
  const text = value.trim();
  if (!text || pending) return;

 const targetDate = getQuestionDate(text, date);

if (!targetDate) {
  setMessages(prev => [
    ...prev,
    { role: 'user', text },
    {
      role: 'assistant',
      text: t('올바른 날짜를 입력해 주세요.'),
      source: 'validation'
    }
  ]);
  setQuestion('');
  return;
}

const targetKey = keyOf(targetDate);
if (targetKey !== keyOf(date)) onDateChange?.(targetDate);

const targetEnv =
  keyOf(targetDate) === keyOf(date)
    ? env
    : getEnvironment(targetDate);

const targetEntries = allEntries[targetKey] || [];

  setMessages(prev => [
    ...prev,
    { role: 'user', text }
  ]);

  setQuestion('');
  setPending(true);

  try {
    const result = await answerQuestion({
      question: text,
      date: targetDate,
      env: targetEnv,
      entries: targetEntries
    });

    setMessages(prev => [
      ...prev,
      {
        role: 'assistant',
        text: result.text,
        answer: result.answer,
        date: targetKey,
        preference: result.preference,
        source: result.source,
        fallbackReason: result.fallbackReason
      }
    ]);

    if (result.source === 'gemma') {
      setModelReady(true);
    }
  } finally {
    setPending(false);
  }
};

  
const hasComfort = Number.isFinite(preference?.score);
const score = getComfortScore(preference);

const rating = hasComfort
  ? (preference.displayLabel || preference.label || RATINGS[2])
  : '예측 정보 없음';

const temperatureLabel = temperatureText(env, '°C');

  
const saveAdvice = (event, text, type, dateKey) => {
  event.currentTarget.closest('details')?.removeAttribute('open');
  onRecommend({ type, text, time: '' }, dateKey);
};


 
return (
  <section className="ai-page">
    {!hasWeatherData(date) && (
      <div className="ai-weather-notice" role="status">
        <strong>{t('날씨 예보를 불러오지 못했어요.')}</strong>
        <p>
          {localizedDate(date,language)}{language === 'en' ? ' weather data is unavailable.' : '의 날씨 데이터가 없습니다.'}
          {t('날씨 기반 분석은 제한되지만 AI 질문은 계속할 수 있어요.')}
        </p>
      </div>
    )}

      <div className="ai-intro">
        <div>
          <span className="da-kicker">DAYAIR · ASSISTANT</span>
          <h1>{t('AI 도우미')}</h1>
          <p>{t('날씨와 일정을 바탕으로 필요한 정보를 물어보세요.')}</p>
        </div>
        <div className="ai-context"><WeatherIcon weather={env.weather} size="small" /><span>{localizedDate(date,language)} · {temperatureLabel} · {t(rating)}</span><span
  className="ai-model-status"
  title={t(modelReady ? 'AI 서버 연결됨' : 'AI 서버 연결 확인 중 또는 연결 안 됨')}
>
  {t(modelReady ? 'AI 연결됨' : '기본 모드')}
</span></div>
      </div>

      <div className="ai-dashboard-grid">
        <div className="ai-score-card">
          <div className="ai-card-head"><span className="tiny-label">OUTDOOR COMFORT · {localizedDate(date,language)}</span></div>
          
{hasComfort ? (
  <div className="score-row">
    <div
      className="score-ring"
      style={{ '--score': `${score * 3.6}deg` }}
    >
      <strong>{score}</strong>
      <span>{t('점')}</span>
    </div>
    <div><h3>{t(rating)}</h3></div>
  </div>
) : (
  <div className="score-row">
    <div>
      <h3>{t('쾌적도 예측 정보 없음')}</h3>
      <p className="muted">
        {t('이 날짜의 쾌적도 예측에 필요한 자료가 부족해요.')}
      </p>
    </div>
  </div>
)}

          <p className="muted">{t('강수')}: {t(env.rain ? '있음' : '없음')} · {t('미세먼지')}: {t(env.airText ?? (env.airKnown === false ? '정보 없음' : env.air))}</p>
          <details className="ai-weather-details">
  <summary>{t('날씨 상세 정보')}</summary>
  <div className="factor-list">
    {factors.map(f => (
      <div className="factor" key={f.label}>
        <div className="factor-top">
          <span>{f.label}</span>
          <strong>{f.value}</strong>
        </div>
      </div>
    ))}
  </div>
</details>
        </div>

        <div className="ai-recommendation ai-recommendation-panel">
          <span className="tiny-label">✦ TODAY'S RECOMMENDATION</span>
          <h3>{t(env.rain ? '우산을 챙기고 외출하세요.' : '가볍게 외출해도 좋아요.')}</h3>
          <p>{t(env.weather)} {temperatureLabel}, {t('미세먼지')} {t(env.airText ?? env.air)}. {env.tips.length ? `${env.tips.map(t).join(', ')} ${t('준비를 추천해요.')}` : t('특별히 필요한 준비물은 없어요.')}</p>
          <div className="recommendation-reasons">
            <span>{t('기온')} {temperatureLabel}</span><span>{t('공기')} {t(env.airText ?? env.air)}</span><span>{t(env.rain ? '강수 있음' : '강수 없음')}</span>
          </div>
          {env.tips[0] && <button className="soft-button" onClick={() => onAddPreparation(env.tips[0])}>+ {t(env.tips[0])} {t('준비물에 추가')}</button>}
        </div>
      </div>


      {messages.length > 0 && (
  <div className="ai-quick-actions">
    <span>{t('다른 질문도 해보세요')}</span>
    <div>
      {SUGGESTIONS.map(s => (
        <button
          key={s}
          type="button"
          onClick={() => ask(s)}
          disabled={pending}
        >
          {t(s)}
        </button>
      ))}
    </div>
  </div>
)}
      <div className="ai-chat-card">
        <div className="messages" aria-live="polite">
          {messages.length === 0 && !pending && (
  <div className="ai-welcome">
    <div className="ai-welcome-symbol" aria-hidden="true">
      ✦
    </div>

    <h3>{t('오늘은 무엇을 도와드릴까요?')}</h3>

    <p>
      {t('날씨에 맞는 옷차림부터 외출 준비물까지,')}
      <br />
      {t('DayAir AI에게 편하게 물어보세요.')}
    </p>

    <div className="ai-welcome-suggestions">
      {SUGGESTIONS.map(s => (
        <button
          key={s}
          type="button"
          onClick={() => ask(s)}
          disabled={pending}
        >
          {t(s)} ↗
        </button>
      ))}
    </div>
  </div>
)}
          {messages.map((m, i) => <div className={`message ${m.role}`} key={i}>
            {m.answer ? <div className="structured-answer"><p>{m.answer.summary}</p>
              <strong>{t('근거')}</strong><ul>{m.answer.reasons.map((reason, index) => <li key={index}>{reason}</li>)}</ul>
              
{m.answer.advice.length > 0 && <>
  <strong>{t('제안')}</strong><ul>{m.answer.advice.map((advice, index) => <li className="advice-item" key={index}>
                <span>{advice}</span>
                <details className="advice-add"><summary aria-label={`${advice} ${t("저장 위치 선택")}`}>{t('추가')}</summary>
                  <div className="advice-destinations" role="group" aria-label={t("저장 위치")}>
                    {['일정', '메모', '준비물'].map(type => <button type="button" key={type}
                      onClick={event => saveAdvice(event, advice, type, m.date)}>{t(type)}</button>)}
                  </div>
                </details>
              </li>)}</ul></>}
            </div> : m.text}
            
{m.role === 'assistant' && (
  <div className="message-meta">
    <span>{sourceLabel(m.source, t)}</span>
    {m.date && <span>{m.date}</span>}
    {m.preference && <span>{t('외출 쾌적도')} {Math.round(m.preference.score * 100)}{t('점')}</span>}
  </div>
)}
          </div>)}
          {pending && <div className="message assistant">{t('환경 데이터와 일정을 확인하고 있어요…')}</div>}
        </div>
        <form className="chat-form" onSubmit={e => { e.preventDefault(); ask(); }}>
          <input value={question} onChange={e => setQuestion(e.target.value)} placeholder={t("날씨, 옷차림, 우산, 일정 등을 물어보세요")} aria-label={t("AI 질문")} disabled={pending} maxLength={300} />
          <button type="submit" disabled={!question.trim() || pending} aria-label={t("보내기")}>↑</button>
        </form>
      </div>
    </section>
  );
}
