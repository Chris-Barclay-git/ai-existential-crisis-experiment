import type { Knex } from 'knex'

// One debate about one vault. Its content is written once; only its status, featured flag
// and totals change. Only published debates ever reach the API.
export async function up(db: Knex) {
  await db.schema.createTable('debates', (table) => {
    table.increments('id')
    table.integer('vault_id').notNullable().references('id').inTable('vaults')
    table.enu('status', ['running', 'draft', 'published']).notNullable().index()
    table.enu('models_set', ['flagship', 'dev']).notNullable() // only flagship can be published
    table.boolean('featured').notNullable().defaultTo(false)
    table.integer('rounds').notNullable()
    table.integer('turn_word_cap').notNullable()
    table.integer('debate_word_budget').notNullable()
    table.string('prompt_version').notNullable()
    table.integer('input_tokens').notNullable().defaultTo(0)
    table.integer('output_tokens').notNullable().defaultTo(0)
    table.decimal('estimated_cost_usd', 12, 6).notNullable().defaultTo(0)
    table
      .timestamp('started_at', { useTz: true })
      .notNullable()
      .defaultTo(db.fn.now())
    table.timestamp('finished_at', { useTz: true }) // empty while running
    table.text('system_prompt').notNullable() // exactly what every bot was sent
    table.index('vault_id')
  })
}

export async function down(db: Knex) {
  await db.schema.dropTable('debates')
}
