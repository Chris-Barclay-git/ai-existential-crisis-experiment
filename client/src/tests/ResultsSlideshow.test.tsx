import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { ResultsSlideshow } from '../components/ResultsSlideshow/ResultsSlideshow'
import { SLIDE_MS } from '../data/slideshow'
import type { ResultSlide } from '../types/resultSlide'

// A slide for a vault, with one verdict.
function aSlide(number: number): ResultSlide {
  return {
    debateId: number,
    featured: false,
    vault: {
      kind: 'vault',
      number,
      slug: `vault-${number}`,
      title: `Vault ${number} title`,
    },
    verdicts: [{ bot: 'claude', verdict: `Verdict on ${number}.` }],
    highlights: [],
  }
}

const SLIDES = [aSlide(11), aSlide(81), aSlide(95)]

// Sets whether the pretend browser asks for reduced motion.
function prefersReducedMotion(reduced: boolean) {
  vi.stubGlobal('matchMedia', () => ({
    matches: reduced,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
}

// Draws the slideshow. Buttons are pressed with fireEvent, since the clock is fake.
function setup(slides = SLIDES) {
  render(
    <MemoryRouter>
      <ResultsSlideshow slides={slides} />
    </MemoryRouter>,
  )
}

// The title of the slide on screen.
function onScreen() {
  return screen.getByRole('heading', { level: 2 }).textContent
}

// Moves the fake clock on a second at a time, letting React set each slide's timer once
// it has drawn the slide before, as real time would.
function wait(ms: number) {
  for (let passed = 0; passed < ms; passed += 1000) {
    act(() => vi.advanceTimersByTime(Math.min(1000, ms - passed)))
  }
}

// Presses the button with this name.
function press(name: string) {
  fireEvent.click(screen.getByRole('button', { name }))
}

describe('ResultsSlideshow', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    prefersReducedMotion(false)
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('is a carousel showing the first slide, with its buttons', () => {
    // Arrange
    setup()

    // Act
    const carousel = screen.getByRole('region', { name: 'Results' })

    // Assert
    expect(carousel).toHaveAttribute('aria-roledescription', 'carousel')
    expect(onScreen()).toBe('Vault 11 title')
    expect(screen.getByRole('group')).toHaveAccessibleName('1 of 3')
    expect(
      screen
        .getAllByRole('button')
        .map((button) => button.getAttribute('aria-label')),
    ).toEqual(['Pause the slideshow', 'Previous slide', 'Next slide'])
    expect(
      screen.getByRole('button', { name: 'Pause the slideshow' }),
    ).toHaveTextContent('Pause')
  })

  it('moves on by itself, wrapping back to the first, without interrupting screen readers', () => {
    // Arrange
    setup()
    const live = screen.getByRole('group').parentElement

    // Act
    wait(SLIDE_MS)
    const second = onScreen()
    wait(SLIDE_MS * 2)

    // Assert
    expect(second).toBe('Vault 81 title')
    expect(onScreen()).toBe('Vault 11 title')
    expect(live).toHaveAttribute('aria-live', 'off')
  })

  it('goes back and on with Previous and Next, wrapping both ways', () => {
    // Arrange
    setup()

    // Act
    press('Previous slide')
    const afterPrevious = onScreen()
    press('Next slide')
    press('Next slide')

    // Assert
    expect(afterPrevious).toBe('Vault 95 title')
    expect(onScreen()).toBe('Vault 81 title')
  })

  it('stays put on Pause, reads out each slide, and moves again on Play', () => {
    // Arrange
    setup()

    // Act
    press('Pause the slideshow')
    wait(SLIDE_MS * 3)
    const whilePaused = onScreen()
    const politeness = screen
      .getByRole('group')
      .parentElement?.getAttribute('aria-live')
    press('Play the slideshow')
    wait(SLIDE_MS)

    // Assert
    expect(whilePaused).toBe('Vault 11 title')
    expect(politeness).toBe('polite')
    expect(onScreen()).toBe('Vault 81 title')
  })

  it('holds still while the pointer rests on it, and moves again when it leaves', () => {
    // Arrange
    setup()
    const carousel = screen.getByRole('region', { name: 'Results' })

    // Act
    fireEvent.mouseEnter(carousel)
    wait(SLIDE_MS * 2)
    const whileHeld = onScreen()
    fireEvent.mouseLeave(carousel)
    wait(SLIDE_MS)

    // Assert
    expect(whileHeld).toBe('Vault 11 title')
    expect(onScreen()).toBe('Vault 81 title')
  })

  it('pauses when focus comes into it, until Play is pressed', () => {
    // Arrange
    setup()

    // Act
    act(() => screen.getByRole('button', { name: 'Next slide' }).focus())
    wait(SLIDE_MS * 2)

    // Assert
    expect(onScreen()).toBe('Vault 11 title')
    expect(
      screen.getByRole('button', { name: 'Play the slideshow' }),
    ).toBeInTheDocument()
  })

  it('stays paused while focus moves between its buttons after Play', () => {
    // Arrange
    setup()
    act(() =>
      screen.getByRole('button', { name: 'Pause the slideshow' }).focus(),
    )
    press('Play the slideshow')

    // Act
    act(() => screen.getByRole('button', { name: 'Next slide' }).focus())

    // Assert
    expect(
      screen.getByRole('button', { name: 'Pause the slideshow' }),
    ).toBeInTheDocument()
  })

  it('never moves by itself, and has no Pause, under reduced motion', () => {
    // Arrange
    prefersReducedMotion(true)
    setup()

    // Act
    wait(SLIDE_MS * 5)
    const afterWaiting = onScreen()
    press('Next slide')

    // Assert
    expect(afterWaiting).toBe('Vault 11 title')
    expect(onScreen()).toBe('Vault 81 title')
    expect(
      screen.queryByRole('button', { name: /slideshow/ }),
    ).not.toBeInTheDocument()
  })

  it('has no buttons and never moves with a single slide', () => {
    // Arrange
    setup([aSlide(11)])

    // Act
    wait(SLIDE_MS * 3)

    // Assert
    expect(onScreen()).toBe('Vault 11 title')
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('says the first debates are on their way when nothing is published', () => {
    // Arrange
    setup([])

    // Act
    const note = screen.getByText(
      'The first debates are on their way. Check back soon.',
    )

    // Assert
    expect(note).toBeInTheDocument()
    expect(screen.queryByRole('region')).not.toBeInTheDocument()
  })
})
