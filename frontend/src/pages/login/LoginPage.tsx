import { useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, AlertCircle, Loader2, LockKeyhole, UserRound, ArrowRight, ChevronDown } from 'lucide-react';
import { useAuthStore } from '@/entities/session/model/authStore';
import './login.css';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, isLoading } = useAuthStore();
  const user = useRef<HTMLInputElement>(null);
  const secret = useRef<HTMLInputElement>(null);
  const [visible, show] = useState(false);
  const [caps, setCaps] = useState(false);
  const [error, setError] = useState('');
  const [invalid, setInvalid] = useState('');
  function checkCaps(event:KeyboardEvent<HTMLInputElement>) {
    setCaps(event.getModifierState('CapsLock'));
  }
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isLoading) return;
    const identifier = user.current?.value.trim();
    const password = secret.current?.value;
    if (!identifier || !password) {
      setInvalid(!identifier ? 'username' : 'password');
      setError(!identifier ? 'Введите логин или электронную почту.' : 'Введите пароль.');
      (!identifier ? user : secret).current?.focus();
      return;
    }
    setError('');
    try {
      await login(identifier,password);
      navigate('/dashboard',{replace:true});
    } catch {
      setError(useAuthStore.getState().error || 'Не удалось войти. Попробуйте ещё раз.');
    }
  }

  return <main className="dio-login">
    <section aria-labelledby="access-heading">
      <div className="access-brand"><img src="/images/services/dios-logo.png" alt=""/>DIO Desk</div>
      <h1 id="access-heading">Вход в DIO Desk</h1>
      <p>Используйте данные своей учётной записи.</p>
      <form noValidate onSubmit={submit} onInput={()=>{setInvalid(''); setError('')}} aria-busy={isLoading}>
        <label htmlFor="login-identifier">Логин или электронная почта</label>
        <div className="access-field">
          <UserRound size={19}/>
          <input ref={user} id="login-identifier" name="username" autoComplete="username" required
            spellCheck={false} autoCorrect="off" autoCapitalize="none" enterKeyHint="next"
            aria-invalid={invalid==='username'} aria-describedby={invalid==='username'?'access-error':undefined}
            onKeyDown={e=>{if(e.key==='Enter' && !e.nativeEvent.isComposing && user.current?.value.trim() && !secret.current?.value){
              e.preventDefault(); secret.current?.focus();
            }}}/>
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <label htmlFor="login-password">Пароль</label>
          <button type="button" className="text-sm text-[var(--accent)] hover:underline" onClick={() => {
            const email = user.current?.value.trim() ?? '';
            navigate('/forgot-password', { state: { email: email.includes('@') ? email : '' } });
          }}>Забыли пароль?</button>
        </div>
        <div className="access-field">
          <LockKeyhole size={19}/>
          <input ref={secret} id="login-password" name="password" type={visible?'text':'password'}
            autoComplete="current-password" required enterKeyHint="go" autoCapitalize="none" spellCheck={false}
            aria-invalid={invalid==='password'} aria-describedby={invalid==='password'?'access-error':undefined}
            onKeyDown={checkCaps} onKeyUp={checkCaps} onBlur={()=>setCaps(false)}/>
          <button type="button" aria-label={visible?'Скрыть пароль':'Показать пароль'}
            onMouseDown={e=>e.preventDefault()} onClick={()=>show(!visible)}>
            {visible?<EyeOff size={20}/>:<Eye size={20}/>}
          </button>
        </div>
        {caps && <small role="status">Включён Caps Lock</small>}
        {error && <div role="alert" id="access-error"><AlertCircle size={17}/>{error}</div>}
        <button type="submit" className="access-submit" disabled={isLoading}>
          {isLoading ? <><Loader2 className="animate-spin" size={18}/>Входим…</> : <>Войти<ArrowRight size={18}/></>}
        </button>
      </form>
      <details>
        <summary>Не получается войти?<ChevronDown size={18}/></summary>
        <p><strong>Входите впервые?</strong> Откройте ссылку из приглашения. Если приглашения нет, запросите его у администратора.</p>
      </details>
    </section>
  </main>;
}
