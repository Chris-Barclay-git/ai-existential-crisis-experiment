import type { Knex } from 'knex'

// The vaults the bots debate. Each one is written in data/vaults.ts and upserted by the seed.
export async function up(db: Knex) {
  await db.schema.createTable('vaults', (table) => {
    table.increments('id')
    table.integer('number').notNullable().unique() // e.g. 11
    table.string('slug').notNullable().unique() // e.g. vault-11, used in page addresses
    table.string('title').notNullable()
    table.string('teaser').notNullable() // one line for the vault list
    table.text('brief').notNullable() // the experiment's setup, in our own words
  })
}

export async function down(db: Knex) {
  await db.schema.dropTable('vaults')
}
