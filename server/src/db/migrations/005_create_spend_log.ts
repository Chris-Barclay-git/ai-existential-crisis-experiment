import type { Knex } from 'knex'

// One row for every call to an AI provider, including pings, retries, failed calls and
// debates never published, so the spending cap counts everything spent.
export async function up(db: Knex) {
  await db.schema.createTable('spend_log', (table) => {
    table.increments('id')
    table.string('provider').notNullable().index()
    table.string('model_id').notNullable()
    table.enu('purpose', ['debate', 'retry', 'ping']).notNullable()
    table.integer('debate_id').references('id').inTable('debates') // empty for pings
    table.integer('input_tokens').notNullable().defaultTo(0)
    table.integer('output_tokens').notNullable().defaultTo(0)
    table.integer('reasoning_tokens') // empty when the provider doesn't report it
    table.decimal('cost_usd', 12, 6).notNullable()
    table.boolean('succeeded').notNullable()
    table
      .timestamp('created_at', { useTz: true })
      .notNullable()
      .defaultTo(db.fn.now())
  })
}

export async function down(db: Knex) {
  await db.schema.dropTable('spend_log')
}
