import type { Knex } from 'knex'

// When a debate was published, set by --publish and cleared by --unpublish. The API sorts
// a vault's published debates by it, so the newest published one is shown.
export async function up(db: Knex) {
  await db.schema.alterTable('debates', (table) => {
    table.timestamp('published_at', { useTz: true }) // empty unless published
  })
}

export async function down(db: Knex) {
  await db.schema.alterTable('debates', (table) => {
    table.dropColumn('published_at')
  })
}
