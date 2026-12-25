import { GlobalSearch } from './GlobalSearch';
import { useNotifications } from '@/entities/notification/model/NotificationsContext';
import { AccountMenu } from './AccountMenu';
import { navigation } from './navigation';
import { useState, useRef, useEffect, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Menu, PanelLeftClose, PanelLeftOpen, Bell, ChevronRight,
  Moon, Sun, X, Maximize2, Minimize2, ExternalLink, MessageCircle,
} from 'lucide-react';
import { useAuthStore } from '@/entities/session/model/authStore';
import { useTheme } from '@/shared/theme/ThemeContext';

interface HeaderProps {
  collapsed: boolean;
  onMenuClick: () => void;
}

const DIOS_URL = 'http://10.1.50.109:18080/';
const DIO_CHAT_URL = 'https://51.250.116.33:8443/';
const DIOS_STORAGE_KEY = 'dios-panel-open';
const DIOS_WIDTH_KEY = 'dios-panel-width';

const MIN_W = 360;
const MAX_W_RATIO = 0.9;
const HANDLE_W = 6; // ширина зоны-"ручки" для ресайза, добавляется к офсету

const DIOS_RED = '#bb252d';

/** Логотип DIOS AI — свёрстан по markup с их сайта (<span class="_logo_nsett_5">...) */
function DiosLogo({
  size = 22,
  withWordmark = true,
}: { size?: number; withWordmark?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 shrink-0" aria-label="DIOS AI">
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <path fill={DIOS_RED} d="M3 21V11.5A8.5 8.5 0 0 1 11.5 3H15v5.5h-3.5a3 3 0 0 0-3 3V21Z" />
        <path fill="#9a9a96" d="M15.5 9H21v6a7 7 0 0 1-7 7H9v-5.5h5a1.5 1.5 0 0 0 1.5-1.5Z" />
        <circle cx="19.5" cy="4.5" r="1.8" fill="#b5b5b0" />
      </svg>
      {withWordmark && (
        <span className="flex items-baseline gap-0.5 font-bold leading-none tracking-tight">
          <span className="text-[var(--text-primary)]">DIOS</span>
          <span style={{ color: DIOS_RED }}>AI</span>
        </span>
      )}
    </span>
  );
}

function getStoredWidth(): number {
  try {
    const n = Number(localStorage.getItem(DIOS_WIDTH_KEY));
    return Number.isFinite(n) && n >= MIN_W ? n : 560;
  } catch {
    return 560;
  }
}

/** Пишет текущий отступ основного контента в CSS-переменную на <html>.
 *  Layout ничего не знает про Header — просто читает var(--dios-panel-offset). */
function setContentOffset(px: number) {
  document.documentElement.style.setProperty('--dios-panel-offset', `${px}px`);
}

export default function Header({ onMenuClick, collapsed }: HeaderProps) {
  const { user } = useAuthStore();
  useEffect(() => {
    const refresh = () => void useAuthStore.getState().fetchUser();
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, []);
  const { unreadCount } = useNotifications();
  const { pathname, search, state } = useLocation();
  const navigate = useNavigate();
  const [, section, id, action] = pathname.split('/');
  const current = navigation(user).find(item => item.to === '/' + section);
  const params = new URLSearchParams(search);
  const { theme, toggleTheme } = useTheme();
  const themeLabel = theme === 'dark' ? 'Светлая тема' : 'Тёмная тема';
  const compactLabel = collapsed ? 'Развернуть меню' : 'Свернуть меню';


  // ── DIOS AI panel ──────────────────────────────────────────────
  const [showDios, setShowDios] = useState<boolean>(() => {
    try { return localStorage.getItem(DIOS_STORAGE_KEY) === '1'; } catch { return false; }
  });
  const [diosExpanded, setDiosExpanded] = useState(false);
  const [isResizing, setIsResizing] = useState(false); // нужен только для overlay над iframe

  const panelRef = useRef<HTMLDivElement>(null);
  const widthRef = useRef<number>(getStoredWidth());
  const resizingRef = useRef(false);

  // ── применяем ширину панели + сдвиг контента при открытии/закрытии ──
  useEffect(() => {
    if (!showDios) {
      setContentOffset(0);
      return;
    }
    if (diosExpanded) {
      // Развёрнутый режим — модальный оверлей с подложкой,
      // контент под ним и так скрыт, сдвигать не нужно.
      setContentOffset(0);
      return;
    }
    if (panelRef.current) {
      panelRef.current.style.width = `${widthRef.current}px`;
    }
    setContentOffset(widthRef.current + HANDLE_W);
  }, [showDios, diosExpanded]);

  useEffect(() => {
    try { localStorage.setItem(DIOS_STORAGE_KEY, showDios ? '1' : '0'); } catch {}
  }, [showDios]);

  // Esc
  useEffect(() => {
    if (!showDios) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (diosExpanded) setDiosExpanded(false);
      else setShowDios(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [showDios, diosExpanded]);

  // ── Resize ──────────────────────────────────────────────────────
  useEffect(() => {
    if (!showDios || diosExpanded) return;

    const onMove = (e: MouseEvent) => {
      if (!resizingRef.current || !panelRef.current) return;
      const maxW = Math.floor(window.innerWidth * MAX_W_RATIO);
      const next = Math.min(Math.max(window.innerWidth - e.clientX, MIN_W), maxW);
      widthRef.current = next;
      panelRef.current.style.width = `${next}px`;
      setContentOffset(next + HANDLE_W); // сайт "уступает место" синхронно с драгом
      e.preventDefault();
    };

    const stop = () => {
      if (!resizingRef.current) return;
      resizingRef.current = false;
      setIsResizing(false);
      document.documentElement.classList.remove('dios-resizing');
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      try { localStorage.setItem(DIOS_WIDTH_KEY, String(widthRef.current)); } catch {}
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', stop);
    window.addEventListener('mouseleave', stop);
    window.addEventListener('blur', stop);

    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', stop);
      window.removeEventListener('mouseleave', stop);
      window.removeEventListener('blur', stop);
    };
  }, [showDios, diosExpanded]);

  const startResize = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    resizingRef.current = true;
    setIsResizing(true);
    document.documentElement.classList.add('dios-resizing');
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  }, []);

  // ── user menu ─────────────────────────────────────────────────
  return (
    <>
      <header className="shell-header">
        <div className="shell-bar">
          <button id="shell-toggle" type="button" className="shell-tool" onClick={onMenuClick}>
            <span className="shell-desktop" title={compactLabel}>
              {collapsed ? <PanelLeftOpen size={20}/> : <PanelLeftClose size={20}/>}
              <span className="sr-only">{compactLabel}</span>
            </span>
            <span className="shell-mobile"><Menu size={21}/><span className="sr-only">Открыть меню</span></span>
          </button>
          <nav className="shell-path" aria-hidden={!state?.fromSearch && (!current || !id)} aria-label="Путь к странице">
            {state?.fromSearch ? <button className="gs-back" onClick={()=>navigate(-1)}
              title={'Вернуться · '+state.fromSearch} aria-label={'Вернуться · '+state.fromSearch}>
              <ArrowLeft size={17}/><span>Назад · {state.fromSearch}</span>
            </button> : current && id && <>
              <Link to={current.to}>{current.label}</Link>
              {action === 'stages' && (params.has('create') || params.has('stage_id')) &&
                <><ChevronRight size={15}/><Link to={pathname}>Этапы проекта</Link></>}
            </>}
          </nav>
          <GlobalSearch key={user?.id ?? user?.user_id}/>
          <button className="shell-ai"  aria-pressed={showDios} onClick={() => setShowDios(value => !value)}
            aria-label="DIOS AI" title={showDios ? 'Скрыть DIOS AI' : 'Открыть DIOS AI'}>
            <DiosLogo size={21}/>
          </button>
          <a
            className="shell-ai inline-flex items-center gap-1.5 px-2.5"
            href={DIO_CHAT_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="DIO Chat"
            title="Открыть DIO Chat"
          >
            <MessageCircle size={20} />
            <span className="hidden sm:inline text-sm font-medium whitespace-nowrap">DIO Chat</span>
          </a>
          <button className="shell-tool" onClick={toggleTheme} title={themeLabel} aria-label={themeLabel}>
            {theme === 'dark' ? <Sun size={20}/> : <Moon size={20}/>}
          </button>
          <Link className="shell-tool shell-bell" to="/notifications" title="Уведомления"
            aria-label={'Уведомления, непрочитанных ' + unreadCount}>
            <Bell size={20}/>{unreadCount > 0 && <b>{unreadCount > 99 ? '99+' : unreadCount}</b>}
          </Link>
          <AccountMenu/>
        </div>
      </header>

      {/* ── DIOS AI PANEL ──────────────────────────────────────── */}
      {showDios && (
        <>
          {diosExpanded && (
            <div
              className="fixed inset-0 z-[55] bg-black/60 backdrop-blur-sm"
              onClick={() => setDiosExpanded(false)}
            />
          )}

          <div
            className={`fixed top-0 right-0 bottom-0 z-[56] flex pointer-events-none ${
              diosExpanded ? 'w-full lg:w-[85vw]' : ''
            }`}
          >
            {!diosExpanded && (
              <div
                onMouseDown={startResize}
                title="Потяните, чтобы изменить ширину"
                className="hidden lg:flex w-1.5 cursor-col-resize bg-[var(--border-color)] hover:bg-[var(--accent)]/60 transition-colors pointer-events-auto relative"
              >
                <div className="absolute -left-1.5 -right-1.5 top-0 bottom-0" />
              </div>
            )}

            <div
              ref={panelRef}
              className={`relative flex flex-col h-full bg-[var(--bg-card)] border-l border-[var(--border-color)] shadow-2xl pointer-events-auto ${
                diosExpanded ? 'w-full' : ''
              }`}
              style={diosExpanded ? undefined : { width: `${widthRef.current}px`, maxWidth:"100vw" }}
            >
              <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[var(--border-color)] bg-[var(--bg-sidebar)] shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <DiosLogo size={24} withWordmark={false} />
                  <div className="min-w-0">
                    <p className="flex items-baseline gap-0.5 text-sm font-bold truncate">
                      <span className="text-[var(--text-primary)]">DIOS</span>
                      <span style={{ color: DIOS_RED }}>AI</span>
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)] truncate">ИИ-агент</p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <a
                    href={DIOS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Открыть в новой вкладке"
                    className="p-2 rounded-lg text-[var(--text-muted)] hover:bg-[var(--hover-1)] hover:text-[var(--text-primary)] transition-colors"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setDiosExpanded((v) => !v)}
                    title={diosExpanded ? 'Свернуть' : 'Развернуть'}
                    className="hidden lg:inline-flex p-2 rounded-lg text-[var(--text-muted)] hover:bg-[var(--hover-1)] hover:text-[var(--text-primary)] transition-colors"
                  >
                    {diosExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowDios(false)}
                    title="Закрыть"
                    className="p-2 rounded-lg text-[var(--text-muted)] hover:bg-[var(--hover-1)] hover:text-[var(--text-primary)] transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="relative flex-1 min-h-0">
                <iframe
                  src={DIOS_URL}
                  title="DIOS AI"
                  className="w-full h-full border-0 bg-white"
                  allow="clipboard-read; clipboard-write"
                />
                {/* overlay нужен только во время драга ресайза —
                    иначе iframe перехватывает mousemove/mouseup
                    и ширина начинает "скакать" */}
                {isResizing && (
                  <div className="absolute inset-0 z-10 cursor-col-resize" />
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}