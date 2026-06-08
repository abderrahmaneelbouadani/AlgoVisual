import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Code2, Menu, X, Sun, Moon,
  BookOpen, Play, ClipboardCheck, BarChart2,
  Shield, LogOut, User, LogIn
} from 'lucide-react';
import { useSettingsStore } from '../../store/settingsStore';
import { useAuthStore } from '../../store/authStore';

const studentNav = [
  { path: '/', icon: BookOpen, labelKey: 'home' },
  { path: '/cours', icon: BookOpen, labelKey: 'cours' },
  { path: '/visualiseur', icon: Play, labelKey: 'visualiser' },
  { path: '/exercices', icon: ClipboardCheck, labelKey: 'exercices' },
  { path: '/dashboard', icon: BarChart2, labelKey: 'dashboard' },
];

export function Header() {
  const { i18n } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const theme = useSettingsStore((s) => s.theme);
  const language = useSettingsStore((s) => s.language);
  const setTheme = useSettingsStore((s) => s.setTheme);
  const setLanguage = useSettingsStore((s) => s.setLanguage);
  const user = useAuthStore((s) => s.user);
  const role = useAuthStore((s) => s.role);
  const logout = useAuthStore((s) => s.logout);

  // Close mobile menu whenever the route changes (back/forward button, programmatic navigation)
  useEffect(() => { setMobileMenuOpen(false); }, [location.pathname]);

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  const toggleLanguage = () => {
    const newLang = language === 'fr' ? 'en' : 'fr';
    setLanguage(newLang);
    i18n.changeLanguage(newLang);
  };

  const handleLogout = () => {
    // logout() wipes local state synchronously and runs the Supabase round-trip
    // in the background — so we can navigate right away without await.
    logout();
    navigate('/login', { replace: true });
  };

  const getLabel = (key: string) => {
    const labels: Record<string, Record<string, string>> = {
      fr: { home: 'Accueil', cours: 'Cours', visualiser: 'Visualiseur', exercices: 'Exercices', dashboard: 'Tableau de bord', admin: 'Admin' },
      en: { home: 'Home', cours: 'Courses', visualiser: 'Visualizer', exercices: 'Exercises', dashboard: 'Dashboard', admin: 'Admin' }
    };
    return labels[language]?.[key] || key;
  };

  const isDark = theme === 'dark';
  const isAdmin = role === 'admin';
  const navItems = isAdmin
    ? [{ path: '/admin', icon: Shield, labelKey: 'admin' }]
    : studentNav;

  return (
    <header className={`fixed top-0 left-0 right-0 z-50 border-b ${isDark ? 'bg-[#131620] border-[rgba(255,255,255,0.06)]' : 'bg-white border-gray-200'}`}>
      <div className="flex items-center justify-between h-16 px-4 md:px-6">
        <Link to={isAdmin ? '/admin' : '/'} className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-[#6366F1] flex items-center justify-center">
            <Code2 className="w-5 h-5 text-white" />
          </div>
          <span className={`text-lg font-semibold tracking-tight hidden sm:block ${isDark ? 'text-white' : 'text-gray-900'}`}>
            AlgoVisual
          </span>
          <span className="px-1.5 py-0.5 text-[10px] font-medium bg-[#6366F1]/20 text-[#818CF8] rounded">TC</span>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link key={item.path} to={item.path}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm ${isActive
                  ? 'bg-[#6366F1]/15 text-[#818CF8]'
                  : isDark ? 'text-gray-400 hover:text-white hover:bg-[#1A1D2E]' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'}`}>
                <Icon className="w-4 h-4" />
                <span>{getLabel(item.labelKey)}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {user && (
            <div className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sm ${isDark ? 'text-gray-300 bg-[#1A1D2E]' : 'text-gray-700 bg-gray-100'}`}>
              {isAdmin ? <Shield className="w-3.5 h-3.5 text-[#818CF8]" /> : <User className="w-3.5 h-3.5" />}
              <span>{user}</span>
            </div>
          )}

          <button onClick={toggleLanguage}
            className={`px-3 py-1.5 text-sm rounded-lg ${isDark ? 'text-gray-400 bg-[#1A1D2E] hover:text-white' : 'text-gray-600 bg-gray-100 hover:text-gray-900'}`}>
            {language.toUpperCase()}
          </button>

          <button onClick={toggleTheme}
            className={`p-2 rounded-lg ${isDark ? 'text-gray-400 hover:text-white bg-[#1A1D2E]' : 'text-gray-600 hover:text-gray-900 bg-gray-100'}`}>
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {user && (
            <button onClick={handleLogout} title="Se déconnecter"
              className={`p-2 rounded-lg ${isDark ? 'text-gray-400 hover:text-white bg-[#1A1D2E]' : 'text-gray-600 hover:text-gray-900 bg-gray-100'}`}>
              <LogOut className="w-4 h-4" />
            </button>
          )}

          {!user && (
            <Link to="/login"
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-[#6366F1] hover:bg-[#5558E3] text-white"
            >
              <LogIn className="w-4 h-4" />
              {language === 'fr' ? 'Se connecter' : 'Sign in'}
            </Link>
          )}

          <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className={`p-2 rounded-lg md:hidden ${isDark ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-gray-900'}`}>
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Backdrop — closes the menu when tapping outside on mobile/tablet */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 md:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden
        />
      )}

      {mobileMenuOpen && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className={`md:hidden border-t relative z-50 ${isDark ? 'border-[rgba(255,255,255,0.06)] bg-[#131620]' : 'border-gray-200 bg-white'}`}
        >
          <nav className="flex flex-col p-3 gap-1">
            {user && (
              <div className={`flex items-center gap-2 px-4 py-3 text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                {isAdmin ? <Shield className="w-4 h-4 text-[#818CF8]" /> : <User className="w-4 h-4" />}
                <span>{user}</span>
              </div>
            )}
            {navItems.map(item => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link key={item.path} to={item.path} onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm ${isActive
                    ? 'bg-[#6366F1]/15 text-[#818CF8]'
                    : isDark ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-gray-900'}`}>
                  <Icon className="w-4 h-4" />
                  <span>{getLabel(item.labelKey)}</span>
                </Link>
              );
            })}
          </nav>
        </motion.div>
      )}
    </header>
  );
}
