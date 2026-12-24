import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import type { Language } from '../types'
import en from './locales/en.json'
import sv from './locales/sv.json'

// Språken som går att välja. Namnen översätts inte: man ska hitta sitt eget språk
// även om sidan råkar stå på fel.
export const LANGUAGES: { id: Language; name: string }[] = [
  { id: 'sv', name: 'Svenska' },
  { id: 'en', name: 'English' },
]

export const DEFAULT_LANGUAGE: Language = 'sv'

// Språket ligger bland de andra inställningarna (se useSettings), så att det följer
// med i synk och backup. Här läses det direkt, innan React har startat, så att
// sidan inte hinner blinka till på fel språk.
function savedLanguage(): Language {
  try {
    const settings = JSON.parse(localStorage.getItem('settings') ?? '{}') as {
      language?: Language
    }
    const known = LANGUAGES.find(language => language.id === settings.language)
    return known?.id ?? DEFAULT_LANGUAGE
  } catch {
    return DEFAULT_LANGUAGE
  }
}

// <html lang> talar om språket för skärmläsare och webbläsarens översättning
i18n.on('languageChanged', language => {
  document.documentElement.lang = language
})

void i18n.use(initReactI18next).init({
  resources: {
    sv: { translation: sv },
    // satisfies: saknas en text i en.json blir det ett fel i npm run build
    en: { translation: en satisfies typeof sv },
  },
  lng: savedLanguage(),
  fallbackLng: DEFAULT_LANGUAGE,
  interpolation: { escapeValue: false }, // React skyddar redan mot HTML i texten
})

export default i18n
