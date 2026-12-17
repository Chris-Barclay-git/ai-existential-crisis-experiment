import type { Knex } from 'knex'

// Records the settings one bot's model was actually sent, as its adapter reported them,
// so the debate page can show exactly what each company received.
export async function saveSettingsSent(
  db: Knex,
  participantId: number,
  settings: Record<string, unknown>,
): Promise<void> {
  await db('participants')
    .where({ id: participantId })
    .update({ settings_sent: JSON.stringify(settings) })
}
