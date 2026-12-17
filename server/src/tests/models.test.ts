import { describe, it, expect } from 'vitest'
import { BOT_KEYS, MODEL_SETS } from '../data/models'
import { MODEL_PRICES } from '../data/modelPrices'

describe('MODEL_SETS', () => {
  it('gives each of the four bots a model in both sets', () => {
    // Arrange
    const sets = Object.values(MODEL_SETS)

    // Act
    const botsPerSet = sets.map((set) => Object.keys(set.bots).sort())

    // Assert
    expect(botsPerSet).toEqual([[...BOT_KEYS].sort(), [...BOT_KEYS].sort()])
  })

  it('has a price for every model in both sets', () => {
    // Arrange
    const modelIds = Object.values(MODEL_SETS).flatMap((set) =>
      Object.values(set.bots).map((bot) => bot.modelId),
    )

    // Act
    const missing = modelIds.filter((id) => !(id in MODEL_PRICES))

    // Assert
    expect(missing).toEqual([])
  })

  it('never uses the same model in both sets, so a dev debate cannot pass for a flagship one', () => {
    // Arrange
    const flagship = Object.values(MODEL_SETS.flagship.bots).map(
      (bot) => bot.modelId,
    )

    // Act
    const shared = Object.values(MODEL_SETS.dev.bots).filter((bot) =>
      flagship.includes(bot.modelId),
    )

    // Assert
    expect(shared).toEqual([])
  })
})

describe('MODEL_PRICES', () => {
  it('has positive prices with a date and a source for every model', () => {
    // Arrange
    const prices = Object.values(MODEL_PRICES)

    // Act
    const bad = prices.filter(
      (price) =>
        !(price.inputPerMillion > 0) ||
        !(price.outputPerMillion > 0) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(price.checkedOn) ||
        !price.source.startsWith('https://'),
    )

    // Assert
    expect(bad).toEqual([])
  })
})
