import { useLanguage } from '../i18n';
import { useState } from 'react';
import Modal from './Modal';
import { formatDate, inForecast, FORECAST_END } from '../data';

const SUGGESTIONS = ['옷차림', '우산', '공기'];

// Local rule-based answers. Replace with a real assistant API.
function answer(question, date, env) {
  const when = formatDate(date);
  if (!inForecast(date)) return `${when}은 아직 예보가 없어요. 지금은 ${formatDate(FORECAST_END)}까지만 예보가 있으니, 날짜가 가까워지면 다시 물어봐 주세요.`;
  if (/마스크|공기|미세/.test(question)) {
    return env.air === '좋음'
      ? `${when}의 미세먼지는 좋음이에요. 마스크 없이 외출해도 괜찮고, 창문을 열어 환기하기에도 좋은 날이에요.`
      : `${when}의 미세먼지는 ${env.air}이에요. 오래 걷는다면 마스크를 챙기고, 실내에서는 창문을 닫아 두는 편이 좋아요.`;
  }
  if (/우산|비/.test(question)) {
    return env.rain
      ? `${when}은 비 예보가 있어요. 강수 확률이 80% 정도라 우산은 꼭 챙기고, 젖어도 괜찮은 신발을 신는 게 편해요.`
      : `${when}은 ${env.weather}이고 비 예보는 없어요. 우산 없이 나가도 되지만, 출발 전에 한 번 더 확인하면 안심이에요.`;
  }
  const clothes = env.temperature >= 27 ? '반팔에 얇은 바지면 충분해요' : env.temperature >= 24 ? '반팔에 가벼운 셔츠 정도가 좋아요' : '긴팔이나 얇은 겉옷을 챙기세요';
  const range = `최저 ${env.low}°, 최고 ${env.high}°`;
  return `${when}은 ${env.weather}, 낮 기온 ${env.temperature}°예요 (${range}). ${clothes}. ${env.tips.length ? `준비물은 ${env.tips.join(', ')}이에요.` : '따로 챙길 건 없어요.'}`;
}

export default function ChatModal({ date, env, onClose }) {
  const { t } = useLanguage();
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([]);

  const ask = (value = question) => {
    if (!value.trim()) return;
    setMessages(prev => [...prev, { role: 'user', text: value }, { role: 'assistant', text: answer(value, date, env) }]);
    setQuestion('');
  };

  return (
    <Modal title={`AI 질문 · ${formatDate(date)}`} label="AI 질문" className="chat-modal" onClose={onClose}>
      <div className="messages" aria-live="polite">
        {messages.length === 0 && <div className="message assistant">이 날짜의 날씨를 기준으로 답해 드려요. 옷차림, 우산, 공기 중 궁금한 걸 물어보세요.</div>}
        {messages.map((m, i) => <div className={`message ${m.role}`} key={i}>{m.text}</div>)}
      </div>
      <div className="suggestions">
        {SUGGESTIONS.map(s => <button key={s} onClick={() => ask(s)}>{s}</button>)}
      </div>
      <form className="chat-form" onSubmit={e => { e.preventDefault(); ask(); }}>
        <input autoFocus aria-label="질문" value={question} onChange={e => setQuestion(e.target.value)} placeholder="질문" />
        <button aria-label="보내기" type="submit" disabled={!question.trim()}>↑</button>
      </form>
    </Modal>
  );
}
