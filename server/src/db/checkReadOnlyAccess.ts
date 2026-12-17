import type { Knex } from 'knex'
import type { AccessReport, TableAccess } from '../types/accessReport'

// Every table the site reads, and a column of each that a test write can name.
const TABLES: Record<string, string> = {
  vaults: 'title',
  debates: 'prompt_version',
  participants: 'model_id',
  messages: 'text',
  spend_log: 'purpose',
}

// The writes tried on each table. Each one touches no rows ("where false" or "select ...
// where false"), and the database checks permission before it looks for rows, so a role
// that may not write is refused all the same.
const WRITES: Record<string, (table: string, column: string) => string> = {
  insert: (table, column) =>
    `insert into ${table} (${column}) select ${column} from ${table} where false`,
  update: (table, column) =>
    `update ${table} set ${column} = ${column} where false`,
  delete: (table) => `delete from ${table} where false`,
}

// Tries one statement inside a transaction that is always rolled back, so nothing can
// change even if it was allowed. Says whether it went through.
async function wentThrough(db: Knex, sql: string): Promise<boolean> {
  const rolledBack = new Error('rolled back on purpose')
  try {
    await db.transaction(async (trx) => {
      await trx.raw(sql)
      throw rolledBack
    })
    return true
  } catch (error) {
    return error === rolledBack
  }
}

// Checks that the connection's role can read every table and can't write to any, or
// create a table. Used to prove the site's read-only database role is set up right.
export async function checkReadOnlyAccess(db: Knex): Promise<AccessReport> {
  const tables: TableAccess[] = []
  for (const [table, column] of Object.entries(TABLES)) {
    const canRead = await wentThrough(db, `select count(*) from ${table}`)
    const writesAllowed: string[] = []
    for (const [name, write] of Object.entries(WRITES)) {
      if (await wentThrough(db, write(table, column))) {
        writesAllowed.push(name)
      }
    }
    tables.push({ table, canRead, writesAllowed })
  }
  const canCreateTable = await wentThrough(
    db,
    'create table read_only_check (id integer)',
  )
  return {
    tables,
    canCreateTable,
    readOnly:
      !canCreateTable &&
      tables.every((t) => t.canRead && t.writesAllowed.length === 0),
  }
}
