import { useEffect, useState } from 'react'
import { TRANSLATIONS } from '../utils/i18n'
import { LanguageContext } from './contexts'

export const LanguageProvider = ({ children }) => {
  const [lang, setLang] = useState(() => localStorage.getItem('sahulat_lang') || 'en')

  useEffect(() => {
    localStorage.setItem('sahulat_lang', lang)
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr'
  }, [lang])

  const toggleLanguage = () => setLang((prev) => (prev === 'en' ? 'ur' : 'en'))
  const t = (key) => TRANSLATIONS[lang]?.[key] || TRANSLATIONS.en[key] || key

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLanguage, t, isRtl: lang === 'ur' }}>
      {children}
    </LanguageContext.Provider>
  )
}
