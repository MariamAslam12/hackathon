import { useContext } from 'react'
import { LanguageContext } from '../context/contexts'

export const useLanguage = () => useContext(LanguageContext)
