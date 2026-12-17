import type { Knex } from 'knex'

// Lets the vaults table hold experiments as well as vaults. Every row already there is a
// vault, and a number now only has to be unique within its kind, so Experiment 1 can sit
// beside the vaults. Slugs stay unique across both, since they are page addresses.
export async function up(db: Knex) {
  await db.schema.alterTable('vaults', (table) => {
    table.enu('kind', ['vault', 'experiment']).notNullable().defaultTo('vault')
  })
  await db.schema.alterTable('vaults', (table) => {
    table.dropUnique(['number'])
    table.unique(['kind', 'number'])
  })
}

// Going back removes the experiments, which fails if any has a debate, so no debate is
// ever left without its subject. The column is dropped with plain SQL because Knex would
// rebuild the whole table on SQLite, which the debates' foreign keys don't allow.
export async function down(db: Knex) {
  await db('vaults').where({ kind: 'experiment' }).delete()
  await db.schema.alterTable('vaults', (table) => {
    table.dropUnique(['kind', 'number'])
  })
  await db.raw('alter table vaults drop column kind')
  await db.schema.alterTable('vaults', (table) => {
    table.unique(['number'])
  })
}
