
import React from 'react';
import { Globe } from 'lucide-react';

const LanguageSelector = ({ currentLang, setLanguage, isDark }) => {
  const [isOpen, setIsOpen] = React.useState(false);
  const languages = [
    { code: 'en', name: 'English' },
    { code: 'hi', name: 'हिंदी' },
    { code: 'ta', name: 'தமிழ்' }
  ];
  return (
    <div className="relative">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className={`p-2 rounded-full transition-colors flex items-center gap-1 border ${isDark ? 'bg-white/10 border-white/20 text-white hover:bg-white/20' : 'bg-gray-100 border-gray-200 text-teal-700 hover:bg-gray-200'}`}
      >
        <Globe size={18} />
        <span className="text-xs font-bold uppercase">{currentLang}</span>
      </button>
      {isOpen && (
        <div className="absolute right-0 mt-2 w-32 bg-white rounded-xl shadow-xl border border-gray-100 z-50 overflow-hidden">
          {languages.map((lang) => (
            <button
              key={lang.code}
              onClick={() => { setLanguage(lang.code); setIsOpen(false); }}
              className={`w-full text-left px-4 py-3 text-sm font-medium hover:bg-teal-50 transition-colors ${currentLang === lang.code ? 'text-teal-600 bg-teal-50' : 'text-gray-600'}`}
            >
              {lang.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default LanguageSelector;
