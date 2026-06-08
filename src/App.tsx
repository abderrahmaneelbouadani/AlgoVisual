import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { Header } from './components/layout/Header';
import Home from './pages/Home';
import Cours from './pages/Cours';
import Visualiseur from './pages/Visualiseur';
import Exercices from './pages/Exercices';
import Dashboard from './pages/Dashboard';
import Settings from './pages/Settings';
import Login from './pages/Login';
import ResetPassword from './pages/ResetPassword';
import Admin from './pages/Admin';
import { useSettingsStore } from './store/settingsStore';
import { useAuthStore } from './store/authStore';
import { useProgressStore } from './store/progressStore';
import { useEffect } from 'react';

/* ── Spinner shown while the Supabase session is being restored ─────────── */
function LoadingScreen() {
  const isDark = useSettingsStore((s) => s.theme) === 'dark';
  return (
    <div className={`min-h-screen flex items-center justify-center ${isDark ? 'bg-[#0C0E14]' : 'bg-gray-50'}`}>
      <div className="w-10 h-10 rounded-full border-4 border-[#6366F1] border-t-transparent animate-spin" />
    </div>
  );
}

function RequireAuth() {
  const user        = useAuthStore((s) => s.user);
  const initialized = useAuthStore((s) => s.initialized);
  if (!initialized) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;
  return <Outlet />;
}

function RequireAdmin({ children }: { children: JSX.Element }) {
  const role = useAuthStore((s) => s.role);
  if (role !== 'admin') return <Navigate to="/" replace />;
  return children;
}

function Layout() {
  return (
    <>
      <Header />
      <main className="pt-16">
        <Outlet />
      </main>
    </>
  );
}

function AppContent() {
  const theme            = useSettingsStore((s) => s.theme);
  const user             = useAuthStore((s) => s.user);
  const role             = useAuthStore((s) => s.role);
  const init             = useAuthStore((s) => s.init);
  const loadUserProgress = useProgressStore((s) => s.loadUserProgress);

  /* Apply theme */
  useEffect(() => {
    document.documentElement.classList.remove('dark', 'light-mode');
    document.documentElement.classList.add(theme === 'dark' ? 'dark' : 'light-mode');
    document.body.classList.remove('dark', 'light-mode');
    document.body.classList.add(theme === 'dark' ? 'dark' : 'light-mode');
  }, [theme]);

  /* Start Supabase session listener (runs once) */
  useEffect(() => {
    init();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Load progress whenever a student is logged in */
  useEffect(() => {
    if (user && role === 'student') {
      loadUserProgress(user);
    }
  }, [user, role, loadUserProgress]);

  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <div className={`min-h-screen ${theme === 'dark' ? 'dark' : 'light-mode'}`}>
        <Routes>
          <Route path="/login"          element={<Login />} />
          <Route path="/reset-password" element={<ResetPassword />} />

          {/* Public landing — visible to everyone, even when logged out.
              The Layout's Header gracefully handles the no-user state.   */}
          <Route element={<Layout />}>
            <Route path="/" element={<Home />} />
          </Route>

          <Route element={<RequireAuth />}>
            <Route element={<Layout />}>
              <Route path="/cours"       element={<Cours />} />
              <Route path="/visualiseur" element={<Visualiseur />} />
              <Route path="/exercices"   element={<Exercices />} />
              <Route path="/dashboard"   element={<Dashboard />} />
              <Route path="/settings"    element={<Settings />} />
              <Route path="/admin"       element={<RequireAdmin><Admin /></RequireAdmin>} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default AppContent;
