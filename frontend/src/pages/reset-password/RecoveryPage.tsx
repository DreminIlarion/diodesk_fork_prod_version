import { useEffect, useState, type FormEvent } from 'react';
import { isAxiosError } from 'axios';
import { Link, useLocation } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { authApi } from '@/entities/api/auth';
import { useAuthStore } from '@/entities/session/model/authStore';
import { calculatePasswordStrength, PasswordStrengthIndicator } from '@/entities/session/PasswordStrengthIndicator';

import '../login/login.css';

const primary = 'access-submit w-full py-3 disabled:opacity-50';
const retryLater = 'Слишком много запросов. Пожалуйста, повторите попытку позже.';

function statusOf(error: unknown) {
  return isAxiosError(error) ? error.response?.status : undefined;
}

function RequestForm() {
  const { state } = useLocation();
  const [email, setEmail] = useState<string>(typeof state?.email === 'string' ? state.email : '');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [remaining, setRemaining] = useState(0);
  useEffect(() => {
    if (!remaining) return;
    const timeout = window.setTimeout(() => setRemaining(remaining - 1), 1000);
    return () => window.clearTimeout(timeout);
  }, [remaining]);
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || !email.trim()) return;
    setBusy(true);
    setError('');
    try {
      await authApi.requestPasswordReset(email.trim());
      setSent(true);
      setRemaining(60);
    } catch (err) {
      const status = statusOf(err);
      if (status === 429) setError(retryLater);
      else if (status === 422) setError('Проверьте адрес электронной почты.');
      else setError('Не удалось отправить запрос. Попробуйте ещё раз.');
    } finally {
      setBusy(false);
    }
  }

  if (sent) return <form onSubmit={submit} className="space-y-4">
    <h1 className="text-2xl font-bold">Проверьте почту</h1>
    <p role="status" className="break-words">Если у вас есть активная учётная запись, мы отправим ссылку на {email.trim()}. Ссылка действует 30 минут.</p>
    {error && <p role="alert">{error}</p>}
    <button className={primary} disabled={busy || remaining > 0}>
      {remaining ? 'Повторить через ' + remaining + ' с' : busy ? 'Отправляем…' : 'Отправить ещё раз'}
    </button>
    <button type="button" disabled={busy} className="text-[var(--accent)] hover:underline"
      onClick={() => { setSent(false); setError(''); }}>Указать другой адрес</button>
  </form>;

  return <form className="space-y-5" onSubmit={submit}>
    <h1 className="text-2xl font-bold">Восстановление пароля</h1>
    <p>Укажите почту, с которой вы зарегистрировались в DIO Desk.</p>
    <label className="block text-sm font-medium">
      Электронная почта
      <input type="email" name="email" autoComplete="email" className="input-field mt-2" required
        value={email} disabled={busy} onChange={event => setEmail(event.target.value)} />
    </label>
    {error && <p className="text-sm text-[var(--error)]" role="alert">{error}</p>}
    <button type="submit" className={primary} disabled={busy || !email.trim()}>
      {busy ? 'Отправляем…' : 'Получить ссылку'}
    </button>
  </form>;
}

function ResetForm({ token }: { token: string }) {
  const [phase, setPhase] = useState<'checking' | 'invalid' | 'failed' | 'ready' | 'saved'>('checking');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const logout = useAuthStore(state => state.logout);

  useEffect(() => {
    if (!token) {
      setPhase('invalid');
      return;
    }
    // Не оставляем одноразовую ссылку в истории браузера.
    window.history.replaceState(window.history.state, '', window.location.pathname);
    const controller = new AbortController();
    setPhase('checking');
    authApi.validatePasswordReset(token, controller.signal).then(() => {
      if (!controller.signal.aborted) setPhase('ready');
    }).catch(err => {
      if (controller.signal.aborted) return;
      const status = statusOf(err);
      setError(status === 429 ? retryLater : 'Не удалось проверить ссылку. Попробуйте ещё раз.');
      setPhase(status === 400 || status === 422 ? 'invalid' : 'failed');
    });
    return () => controller.abort();
  }, [token, attempt]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (password !== confirmation) return setError('Пароли не совпадают.');
    if (calculatePasswordStrength(password).strength < 40) return setError('Выберите более сложный пароль.');
    setBusy(true);
    setError('');
    try {
      await authApi.resetPassword(token, password);
      setPassword('');
      setConfirmation('');
      logout();
      setPhase('saved');
    } catch (err) {
      const status = statusOf(err);
      if (status === 400) setPhase('invalid');
      else if (status === 422) setError('Пароль должен содержать от 6 до 30 символов.');
      else setError(status === 429 ? retryLater : 'Не удалось сохранить пароль. Попробуйте ещё раз.');
    } finally {
      setBusy(false);
    }
  }

  if (phase === 'checking') return <p role="status">Проверяем ссылку…</p>;
  if (phase === 'failed') return <>
    <p role="alert">{error}</p>
    <button className={primary} onClick={() => setAttempt(value => value + 1)}>Повторить проверку</button>
  </>;
  if (phase === 'invalid') return <>
    <h1 className="text-2xl font-bold">Ссылка недействительна</h1>
    <p>Откройте последнее письмо или запросите новую ссылку для восстановления пароля.</p>
    <Link className={primary} to="/forgot-password" replace>Запросить ссылку</Link>
  </>;
  if (phase === 'saved') return <div role="status" className="space-y-4">
    <h1 className="text-2xl font-bold">Пароль изменён</h1>
    <p>Используйте новый пароль для входа в DIO Desk и DIO Messenger.</p>
  </div>;

  return <form className="space-y-5" onSubmit={submit}>
    <h1 className="text-2xl font-bold">Новый пароль</h1>
    <div>
      <label htmlFor="new-password" className="text-sm font-medium">Пароль от 6 до 30 символов</label>
      <div className="relative mt-2">
        <input id="new-password" autoComplete="new-password" className="input-field pr-12" required
          type={visible ? 'text' : 'password'} minLength={6} maxLength={30}
          value={password} disabled={busy} onChange={event => setPassword(event.target.value)} />
        <button className="absolute right-3 top-1/2 -translate-y-1/2" type="button"
          aria-label={visible ? 'Скрыть пароли' : 'Показать пароли'} onClick={() => setVisible(value => !value)}>
          {visible ? <EyeOff size={19} /> : <Eye size={19} />}
        </button>
      </div>
      <PasswordStrengthIndicator password={password} />
    </div>
    <label className="block text-sm font-medium">
      Повторите пароль
      <input type={visible ? 'text' : 'password'} autoComplete="new-password" className="input-field mt-2"
        required minLength={6} maxLength={30} value={confirmation} disabled={busy}
        onChange={event => { setConfirmation(event.target.value); setError(''); }} />
    </label>
    {error && <p className="text-sm text-[var(--error)]" role="alert">{error}</p>}
    <button type="submit" className={primary} disabled={busy}>{busy ? 'Сохраняем…' : 'Сохранить пароль'}</button>
  </form>;
}

export default function RecoveryPage({ reset = false }: { reset?: boolean }) {
  const { hash } = useLocation();
  const token = new URLSearchParams(hash.slice(1)).get('token') ?? '';
  return <main className="dio-login">
    <section className="space-y-6">
      <div className="access-brand">
        <img src="/images/services/dios-logo.png" alt="" className="w-10 h-10" />DIO Desk
      </div>
      {reset ? <ResetForm key={token} token={token} /> : <RequestForm />}
      <Link to="/login" replace className="block text-center text-sm text-[var(--accent)] hover:underline">Вернуться ко входу</Link>
    </section>
  </main>;
}
