import i18n from '../i18n'
import { pushToSync, SYNC_KEYS } from './sync'

const BACKUP_KEYS = ['tiles', 'selected-theme', 'settings', 'note', 'tile-icons']

type BackupFile = {
  app: 'startsida'
  version: 1
  exportedAt: string
  data: Record<string, unknown>
}

// Ladda ner rutor, tema och inställningar som en JSON-fil
export function exportBackup() {
  const data: Record<string, unknown> = {}
  for (const key of BACKUP_KEYS) {
    const raw = localStorage.getItem(key)
    if (raw) data[key] = JSON.parse(raw)
  }

  const file: BackupFile = {
    app: 'startsida',
    version: 1,
    exportedAt: new Date().toISOString(),
    data,
  }

  const blob = new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `startsida-backup-${new Date().toISOString().slice(0, 10)}.json`
  link.click()
  URL.revokeObjectURL(url)
}

// Läs in en backupfil. Kastar ett fel om filen inte ser rätt ut.
// Sidan behöver laddas om efteråt för att visa det nya.
export async function importBackup(file: File) {
  let parsed: Partial<BackupFile>
  try {
    parsed = JSON.parse(await file.text()) as Partial<BackupFile>
  } catch {
    throw new Error(i18n.t('error.fileUnreadable'))
  }

  if (parsed.app !== 'startsida' || !parsed.data || !Array.isArray(parsed.data.tiles)) {
    throw new Error(i18n.t('error.notABackup'))
  }

  for (const key of BACKUP_KEYS) {
    if (key in parsed.data) {
      localStorage.setItem(key, JSON.stringify(parsed.data[key]))
      // gör inget om synk är av. Ikonerna synkas aldrig, se lib/icons.ts
      // vänta in synken, annars avbryts den när sidan laddas om
      if (SYNC_KEYS.includes(key)) await pushToSync(key, parsed.data[key])
    }
  }
}
