import { readFileSync } from 'node:fs'
import { afterEach, describe, it, expect } from 'vitest'
import knex from 'knex'
import type { Knex } from 'knex'
import { checkReadOnlyAccess } from '../db/checkReadOnlyAccess'
import { migrate } from '../db/migrate'
import { TEST_DATABASES } from './testDatabases'

// The real script Chris runs in Neon, with a test password in place of the placeholder.
const ROLE_SCRIPT = readFileSync(
  new URL('../../sql/create-read-only-role.sql', import.meta.url),
  'utf8',
).replace('PASTE-PASSWORD-HERE', 'test-only-password')

const postgresUrl = process.env.TEST_DATABASE_URL

// Removes site_reader if an earlier run left it, since roles outlive each test's schema.
async function dropReader(db: Knex) {
  await db.raw(`
    do $$ begin
      if exists (select from pg_roles where rolname = 'site_reader') then
        drop owned by site_reader;
        drop role site_reader;
      end if;
    end $$`)
}

// A connection that acts as site_reader, the way the website will.
function connectAsReader(url: string): Knex {
  return knex({
    client: 'pg',
    connection: url,
    pool: {
      min: 1,
      max: 1,
      afterCreate: (
        connection: {
          query: (sql: string, done: (error?: Error) => void) => void
        },
        done: (error?: Error) => void,
      ) => {
        connection.query('set role site_reader', done)
      },
    },
  })
}

describe('checkReadOnlyAccess', () => {
  const open: Knex[] = []

  afterEach(async () => {
    for (const db of open.splice(0)) {
      await db.destroy()
    }
  })

  it('reports that a database anyone can write to is not read-only', async () => {
    // Arrange
    const sqlite = await TEST_DATABASES[0].connect()
    open.push(sqlite)
    await migrate(sqlite)

    // Act
    const report = await checkReadOnlyAccess(sqlite)

    // Assert
    expect(report.readOnly).toBe(false)
    expect(report.canCreateTable).toBe(true)
    expect(report.tables[0]).toEqual({
      table: 'vaults',
      canRead: true,
      writesAllowed: ['insert', 'update', 'delete'],
    })
    expect(await sqlite.schema.hasTable('read_only_check')).toBe(false)
  })

  it.runIf(postgresUrl)(
    'lets site_reader read every table, even ones added later, and write to none',
    async () => {
      // Arrange
      const owner = await TEST_DATABASES[1].connect()
      open.push(owner)
      await dropReader(owner)
      await migrate(owner)
      await owner.raw(ROLE_SCRIPT)
      await owner.schema.createTable('added_later', (table) =>
        table.integer('id'),
      )
      const reader = connectAsReader(postgresUrl!)
      open.push(reader)

      // Act
      const report = await checkReadOnlyAccess(reader)
      const readsNewTable = await reader('added_later').count({ n: '*' })

      // Assert
      expect(report.tables.map((t) => t.table)).toEqual([
        'vaults',
        'debates',
        'participants',
        'messages',
        'spend_log',
      ])
      for (const table of report.tables) {
        expect(table).toMatchObject({ canRead: true, writesAllowed: [] })
      }
      expect(report.canCreateTable).toBe(false)
      expect(report.readOnly).toBe(true)
      expect(readsNewTable).toEqual([{ n: 0 }])
      await reader.raw('reset role') // some test servers share one session between connections
      await dropReader(owner)
    },
  )
})
