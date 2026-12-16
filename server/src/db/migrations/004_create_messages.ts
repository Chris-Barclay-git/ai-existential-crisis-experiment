import type { Knex } from 'knex'

// Every message in a debate, saved as soon as it arrives, with what it cost and what the
// bot saw, so each one can be checked later.
export async function up(db: Knex) {
  await db.schema.createTable('messages', (table) => {
    table.increments('id')
    table.integer('debate_id').notNullable().references('id').inTable('debates')
    table
      .integer('participant_id')
      .notNullable()
      .references('id')
      .inTable('participants')
      .index()
    table.integer('round').notNullable() // 1 to 3
    table.integer('turn').notNullable() // order within the debate
    table
      .enu('kind', ['opening', 'rebuttal', 'closing', 'no_reply'])
      .notNullable()
    table.text('text').notNullable()
    table.integer('words').notNullable()
    table.integer('words_left_after').notNullable()
    table.boolean('was_shortened').notNullable().defaultTo(false)
    table.integer('input_tokens').notNullable()
    table.integer('output_tokens').notNullable()
    table.integer('reasoning_tokens') // empty when the provider doesn't report it
    table.decimal('cost_usd', 12, 6).notNullable()
    table
      .enu('finish_reason', ['stop', 'length', 'refused', 'error'])
      .notNullable()
    table
      .timestamp('created_at', { useTz: true })
      .notNullable()
      .defaultTo(db.fn.now())
    table.text('prompt_text').notNullable() // the full prompt this bot saw this turn
    table.integer('latency_ms').notNullable()
    table.text('verdict') // closing turns only
    table.unique(['debate_id', 'turn']) // one message per turn
  })
}

export async function down(db: Knex) {
  await db.schema.dropTable('messages')
}
