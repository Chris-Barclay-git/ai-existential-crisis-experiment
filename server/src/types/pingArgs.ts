import type { BotKey, ModelSetName } from './models'

// What `npm run debate:ping` was asked to do.
export interface PingArgs {
  bot: BotKey
  setName: ModelSetName
}
