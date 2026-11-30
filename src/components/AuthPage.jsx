import DayAirLogo from './DayAirLogo';
import { useLanguage } from '../i18n';
import { useState } from 'react';
import { api } from '../api';

const MESSAGES = {
  'invalid-credentials': '이메일 또는 비밀번호가 올바르지 않아요.',
  'email-taken': '이미 가입된 이메일이에요.',
  'invalid-email': '이메일 형식을 확인해 주세요.',
  'invalid-name': '이름은 1~30자로 입력해 주세요.',
  'weak-password': '비밀번호는 8자 이상이어야 해요.',
  'rate-limited': '시도가 너무 많아요. 잠시 후 다시 해 주세요.',
  network: '서버에 연결할 수 없어요. 서버가 실행 중인지 확인해 주세요.',
};

export default function AuthPage({ onAuth }) {
  const { t } = useLanguage();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const signup = mode === 'signup';
  const set = key => e => setForm(f => ({ ...f, [key]: e.target.value }));

  const submit = async e => {
    e.preventDefault();
    if (signup && form.password !== form.confirm) return setError('비밀번호가 서로 달라요.');
    setBusy(true); setError('');
    try {
      const { user } = signup ? await api.signup({ name: form.name, email: form.email, password: form.password }) : await api.login({ email: form.email, password: form.password });
      onAuth(user);
    } catch (err) { setError(MESSAGES[err.code] || '문제가 생겼어요. 잠시 후 다시 시도해 주세요.'); setBusy(false); }
  };

  return (
    <div className="auth-page">
      <section className="modal auth-card" aria-label={signup ? '회원가입' : '로그인'}>
        <span className="auth-brand"><DayAirLogo /></span>
        <p className="auth-sub">나의 하루를 위한 캘린더</p>
        <div className="segmented">{[['login', '로그인'], ['signup', '회원가입']].map(([id, label]) => <button type="button" key={id} className={mode === id ? 'chosen' : ''} onClick={() => { setMode(id); setError(''); }}>{label}</button>)}</div>
        <form onSubmit={submit}>
          {signup && <label>이름<input autoFocus value={form.name} onChange={set('name')} maxLength={30} required autoComplete="name" /></label>}
          <label>이메일<input type="email" autoFocus={!signup} value={form.email} onChange={set('email')} maxLength={254} required autoComplete="email" /></label>
          <label>비밀번호<input type="password" value={form.password} onChange={set('password')} minLength={signup ? 8 : undefined} maxLength={128} required autoComplete={signup ? 'new-password' : 'current-password'} placeholder={signup ? '8자 이상' : ''} /></label>
          {signup && <label>비밀번호 확인<input type="password" value={form.confirm} onChange={set('confirm')} maxLength={128} required autoComplete="new-password" /></label>}
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="primary-button auth-submit" type="submit" disabled={busy}>{busy ? '잠시만요…' : signup ? '가입하고 시작하기' : '로그인'}</button>
        </form>
      </section>
    </div>
  );
}
