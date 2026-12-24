import './shell.css';
import { useRef, useState, useCallback, useEffect, useLayoutEffect } from 'react';
import { Outlet, Navigate, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import { useAuthStore } from '@/entities/session/model/authStore';

export default function Layout() {
  const { pathname, key, state } = useLocation();
  const origins = useRef(new Map<string,number>());
  useLayoutEffect(() => {
    if (!window.location.hash) window.scrollTo({top:0, left:0, behavior:'instant'});
  }, [pathname]);

  useLayoutEffect(()=>{
    const saved = origins.current;
    if(state?.fromSearch && state.searchKey) {
      saved.set(state.searchKey,state.scrollY);
      if(saved.size>30) saved.delete([...saved.keys()][0]);
    }
    const top = saved.get(key);
    if(top===undefined) return;
    saved.delete(key);
    // Lazy routes may render a short loading placeholder first.
    const observer = new ResizeObserver(restore);
    function stop() {
      observer.disconnect();
      window.removeEventListener('wheel',stop);
      window.removeEventListener('touchstart',stop);
      window.clearTimeout(timer);
    }
    function restore() {
      window.scrollTo({top,behavior:'instant'});
      if(Math.abs(window.scrollY-(top ?? 0))<2) stop();
    }
    const timer = window.setTimeout(stop,2500);
    window.addEventListener('wheel',stop);
    window.addEventListener('touchstart',stop);
    observer.observe(document.body);
    restore();
    return stop;
  },[key,state]);

  const { isAuthenticated, user, fetchUser } = useAuthStore();
  const needsProfile = !user || user.full_name === undefined || !user.user_id;
  useEffect(() => {
    if (isAuthenticated && needsProfile && pathname !== '/profile') void fetchUser();
  }, [isAuthenticated, needsProfile, fetchUser, pathname]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const closeMenu = useCallback(() => setSidebarOpen(false), []);
  const [collapsed,setCollapsed] = useState(() => localStorage.getItem('sidebarCollapsed') === 'true');
  useEffect(() => { localStorage.setItem('sidebarCollapsed',String(collapsed)); },[collapsed]);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="min-h-screen bg-[var(--bg-primary)]">
      <div className="flex">
        <Sidebar isOpen={sidebarOpen} onClose={closeMenu} collapsed={collapsed} />

        <div className="flex-1 flex flex-col min-h-screen min-w-0 app-content-shift">
          <Header collapsed={collapsed} onMenuClick={() => {
            if (matchMedia('(min-width:1024px)').matches) setCollapsed(value => !value);
            else setSidebarOpen(true);
          }} />

          <main id="main-content" className="flex-1 p-3 md:p-3 lg:p-3 bg-[var(--bg-primary)] min-w-0">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}