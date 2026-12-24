import 'i18next'
import type sv from './locales/sv.json'

// Talar om för TypeScript vilka nycklar som finns. Då får t('...') förslag i
// editorn, och en felstavad nyckel blir ett fel i npm run build.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation'
    resources: { translation: typeof sv }
  }
}
