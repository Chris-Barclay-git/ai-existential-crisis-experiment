import type { Knex } from 'knex'
import * as createVaults from './migrations/001_create_vaults'
import * as createDebates from './migrations/002_create_debates'
import * as createParticipants from './migrations/003_create_participants'
import * as createMessages from './migrations/004_create_messages'
import * as createSpendLog from './migrations/005_create_spend_log'
import * as addPublishedAt from './migrations/006_add_published_at'
import * as addVaultKind from './migrations/007_add_vault_kind'
import * as addQuestionKind from './migrations/008_add_question_kind'

// Every migration, in order. Each new migration file must be added here.
const MIGRATIONS: Record<string, Knex.Migration> = {
  '001_create_vaults': createVaults,
  '002_create_debates': createDebates,
  '003_create_participants': createParticipants,
  '004_create_messages': createMessages,
  '005_create_spend_log': createSpendLog,
  '006_add_published_at': addPublishedAt,
  '007_add_vault_kind': addVaultKind,
  '008_add_question_kind': addQuestionKind,
}

// Tells Knex which migrations exist by importing each file, instead of letting it search a
// folder. That way the tests, the runner, CI and Vercel's bundled server all find them the
// same way, with no Knex command-line tool and no files to read at run time.
export const migrationSource: Knex.MigrationSource<string> = {
  getMigrations: async () => Object.keys(MIGRATIONS),
  getMigrationName: (name) => name,
  getMigration: async (name) => MIGRATIONS[name],
}
