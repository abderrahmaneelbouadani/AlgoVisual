import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useSettingsStore } from '../store/settingsStore';

export default function Settings() {
  const { i18n } = useTranslation();
  const theme = useSettingsStore((s) => s.theme);
  const language = useSettingsStore((s) => s.language);
  const setTheme = useSettingsStore((s) => s.setTheme);
  const setLanguage = useSettingsStore((s) => s.setLanguage);

  const switchLanguage = (lang: 'fr' | 'en') => {
    setLanguage(lang);
    i18n.changeLanguage(lang);
  };

  const isDark = theme === 'dark';
  
  return (
    <div className={`min-h-screen p-4 md:p-6 ${isDark ? 'bg-[#0C0E14]' : 'bg-gray-50'}`}>
      <div className="max-w-2xl mx-auto">
        <h1 className={`text-2xl font-semibold mb-6 ${isDark ? 'text-white' : 'text-gray-900'}`}>Paramètres</h1>
        
        <div className={`rounded-xl p-5 mb-4 ${isDark ? 'bg-[#131620]' : 'bg-white'}`}>
          <h2 className={`text-lg font-medium mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>Apparence</h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className={isDark ? 'text-gray-300' : 'text-gray-700'}>Mode sombre</span>
              <button 
                onClick={() => setTheme(isDark ? 'light' : 'dark')}
                className={`px-4 py-2 rounded-lg ${isDark ? 'bg-[#1A1D2E] text-white hover:bg-[#21253A]' : 'bg-gray-200 text-gray-900 hover:bg-gray-300'}`}
              >
                {isDark ? 'Désactiver' : 'Activer'}
              </button>
            </div>
          </div>
        </div>
        
        <div className={`rounded-xl p-5 mb-4 ${isDark ? 'bg-[#131620]' : 'bg-white'}`}>
          <h2 className={`text-lg font-medium mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>Langue</h2>
          <div className="space-y-2">
            <button
              onClick={() => switchLanguage('fr')}
              className={`w-full text-left px-4 py-3 rounded-lg ${language === 'fr' ? 'bg-[#6366F1] text-white' : isDark ? 'bg-[#1A1D2E] text-gray-300 hover:bg-[#21253A]' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
            >
              Français
            </button>
            <button
              onClick={() => switchLanguage('en')}
              className={`w-full text-left px-4 py-3 rounded-lg ${language === 'en' ? 'bg-[#6366F1] text-white' : isDark ? 'bg-[#1A1D2E] text-gray-300 hover:bg-[#21253A]' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
            >
              English
            </button>
          </div>
        </div>
        
        <div className={`rounded-xl p-5 ${isDark ? 'bg-[#131620]' : 'bg-white'}`}>
          <h2 className={`text-lg font-medium mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>Vitesse d'exécution</h2>
          <p className={isDark ? 'text-gray-500' : 'text-gray-500'}>Pas à pas: 1000ms</p>
        </div>
        
        <Link to="/" className={`inline-block mt-6 text-[#818CF8] hover:underline`}>← Retour à l'accueil</Link>
      </div>
    </div>
  );
}