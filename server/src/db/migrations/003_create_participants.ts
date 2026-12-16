import type { Knex } from 'knex'

// The bots in one debate, with the exact model and settings each one used.
export async function up(db: Knex) {
  await db.schema.createTable('participants', (table) => {
    table.increments('id')
    table.integer('debate_id').notNullable().references('id').inTable('debates')
    table.string('bot_key').notNullable() // claude, gpt, gemini, grok or deepseek
    table.string('provider').notNullable() // anthropic, openai, google, xai or deepseek
    table.string('model_id').notNullable() // the exact versioned model id
    table.decimal('temperature', 4, 2) // empty when the model takes no temperature
    table.text('settings_sent').notNullable() // JSON: the settings actually sent
    table.integer('input_tokens').notNullable().defaultTo(0)
    table.integer('output_tokens').notNullable().defaultTo(0)
    table.decimal('estimated_cost_usd', 12, 6).notNullable().defaultTo(0)
    table.unique(['debate_id', 'bot_key']) // each bot once per debate
  })
}

export async function down(db: Knex) {
  await db.schema.dropTable('participants')
}
