import { useLanguage, localizedDate } from '../i18n';
import { useState } from 'react';
import Modal from './Modal';
import { WEEK, formatDate } from '../data';

export default function EntryModal({ date, entry, initialValues, onSave, onClose }) {
  const { t, language } = useLanguage();
  const tLabel = t;
  const editing = Boolean(entry); // edit mode: prefilled, and 준비물 (a separate list) isn't offered
  const initial = entry || initialValues;
  const [type, setType] = useState(initial?.type || '일정');
  const [text, setText] = useState(initial?.text || '');
  const [time, setTime] = useState(initial ? (initial.time || '') : '18:00');
  const [important, setImportant] = useState(initial?.important || false);
  const [error, setError] = useState('');

  const submit = e => {
    e.preventDefault();
    if (!text.trim()) return;
    const maxLength = type === '준비물' ? 60 : 120;
    if (text.trim().length > maxLength) { setError(language === 'en' ? `Please keep ${t(type).toLowerCase()} under ${maxLength} characters.` : `${type}은 ${maxLength}자 이내로 입력해 주세요.`); return; }
    onSave({ type, text: text.trim(), time: type === '일정' ? time : '', important: type === '일정' ? important : false });
  };

  return (
    <Modal title={localizedDate(date, language, {month:'long',day:'numeric',weekday:'long'})} label={t(editing ? '기록 수정' : '기록 추가')} onClose={onClose}>
      <form className="entry-glass-form da-entry-form" onSubmit={submit}>
        <p className="da-modal-description">{t("일정, 메모, 준비물을 선택해 하루를 계획해 보세요.")}</p>
        <div className="segmented entry-kind-tabs">{(editing ? ['일정', '메모'] : ['일정', '메모', '준비물']).map(t => <button type="button" key={t} className={type === t ? 'chosen' : ''} onClick={() => { setType(t); setError(''); }}>{tLabel(t)}</button>)}</div>
        <label className="entry-form-field"><span>{type === '일정' ? t('일정 제목') : type === '메모' ? t('메모 내용') : t('준비물')}</span><input autoFocus value={text} onChange={e => { setText(e.target.value); setError(''); }} maxLength={type === '준비물' ? 60 : 120} required placeholder={type === '준비물' ? t('예: 우산, 충전기') : type === '일정' ? t('어떤 일정인가요?') : t('메모를 입력해 주세요')} /></label>
        {error && <p role="alert">{error}</p>}
        {type === '일정' && <><label className="entry-form-field"><span>{t("시작 시간")}</span><input type="time" required value={time} onChange={e => setTime(e.target.value)} /></label><label className="checkbox-label"><input type="checkbox" checked={important} onChange={e => setImportant(e.target.checked)} /> {t("중요한 일정으로 표시 ⭐")}</label></>}
        <button className="primary-button entry-save-button" type="submit">{t("저장")}</button>
      </form>
    </Modal>
  );
}
