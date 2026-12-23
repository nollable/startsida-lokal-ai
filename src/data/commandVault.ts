// Adressen till Command Vault, som "cv " i sökfältet söker i. Den är privat och
// ska inte hamna i repot: skapa src/data/links.private.ts (gitignorad) med
//   export const COMMAND_VAULT_URL = 'http://min-server:8080/'
// Utan filen är "cv " en vanlig sökning.
const privateFiles = import.meta.glob<{ COMMAND_VAULT_URL?: string }>(
  './links.private.ts',
  { eager: true }
)

export const COMMAND_VAULT_URL: string | undefined =
  Object.values(privateFiles)[0]?.COMMAND_VAULT_URL
