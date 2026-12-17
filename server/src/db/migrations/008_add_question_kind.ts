import type { Knex } from 'knex'

// Lets the vaults table hold open questions as well as vaults and experiments, by widening
// the check on its kind column. Nothing already saved changes.
export async function up(db: Knex) {
  await setAllowedKinds(db, ['vault', 'experiment', 'question'])
}

// Going back removes the questions, which fails if any has a debate, so no debate is ever
// left without its subject, then narrows the check again.
export async function down(db: Knex) {
  await db('vaults').where({ kind: 'question' }).delete()
  await setAllowedKinds(db, ['vault', 'experiment'])
}

// SQLite can only change a check by rebuilding the table, and that needs its foreign key
// checks off, which SQLite ignores inside a transaction. So this migration runs outside
// one, and the Postgres steps make their own.
export const config = { transaction: false }

// Replaces the check that says which kinds the vaults table accepts. Postgres swaps the
// named constraint. SQLite (the tests' database) follows its documented way to change a
// table: build a copy with the new check, move the rows across, swap the tables and put
// the indexes back, with foreign key checks off while the old table is dropped.
async function setAllowedKinds(db: Knex, kinds: string[]) {
  const list = kinds.map((kind) => `'${kind}'`).join(', ')
  if (db.client.config.client !== 'better-sqlite3') {
    await db.transaction(async (trx) => {
      await trx.raw('alter table vaults drop constraint vaults_kind_check')
      await trx.raw(
        `alter table vaults add constraint vaults_kind_check check (kind in (${list}))`,
      )
    })
    return
  }

  const [table] = await db.raw(
    "select sql from sqlite_master where type = 'table' and name = 'vaults'",
  )
  const indexes: { sql: string }[] = await db.raw(
    "select sql from sqlite_master where type = 'index' and tbl_name = 'vaults' and sql is not null",
  )
  const copy = String(table.sql)
    .replace(/^CREATE TABLE [`"]?vaults[`"]?/i, 'CREATE TABLE vaults_new')
    .replace(/check \(`kind` in \([^)]*\)\)/i, `check (\`kind\` in (${list}))`)

  await db.raw('PRAGMA foreign_keys = OFF')
  try {
    await db.transaction(async (trx) => {
      await trx.raw(copy)
      await trx.raw('insert into vaults_new select * from vaults')
      await trx.raw('drop table vaults')
      await trx.raw('alter table vaults_new rename to vaults')
      for (const index of indexes) {
        await trx.raw(index.sql)
      }
      const problems = await trx.raw('PRAGMA foreign_key_check')
      if (problems.length > 0) {
        throw new Error('Rebuilding the vaults table broke a foreign key')
      }
    })
  } finally {
    await db.raw('PRAGMA foreign_keys = ON')
  }
}
