// Reads a vault's address name, such as "vault-11": lowercase letters, numbers and hyphens
// only, up to 60 characters. Anything else gives null, so the route answers 400 without
// asking the database.
export function parseVaultSlug(text: string): string | null {
  return /^[a-z0-9][a-z0-9-]{0,59}$/.test(text) ? text : null
}
