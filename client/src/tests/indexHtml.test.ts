import { describe, it, expect } from 'vitest'
import html from '../../index.html?raw'

const SITE = 'https://ai-existential-crisis-experiment.vercel.app'

// The page every address starts from, read as a document, as a link preview bot reads it:
// without running any of the site's code.
function page() {
  return new DOMParser().parseFromString(html, 'text/html')
}

// The content of a meta tag, by its property or name.
function meta(key: string) {
  return page()
    .querySelector(`meta[property="${key}"], meta[name="${key}"]`)
    ?.getAttribute('content')
}

describe('index.html', () => {
  it('describes the site for search results', () => {
    // Arrange
    const key = 'description'

    // Act
    const description = meta(key)

    // Assert
    expect(description).toMatch(
      /^A debate arena for today's leading AI chatbots: Claude, GPT, Gemini and Grok/,
    )
  })

  it('gives a shared link a large card with the title, description and image', () => {
    // Arrange
    const keys = [
      'og:title',
      'og:description',
      'og:url',
      'og:image',
      'twitter:card',
    ]

    // Act
    const [title, description, url, image, card] = keys.map(meta)

    // Assert
    expect(title).toBe('AI Existential Crisis Experiment')
    expect(description).toMatch(
      /^A debate arena for today's leading AI chatbots/,
    )
    expect(url).toBe(`${SITE}/`)
    expect(image).toBe(`${SITE}/og-image.png`)
    expect(card).toBe('summary_large_image')
    expect(meta('og:image:alt')).toBeTruthy()
  })

  it('points at an icon and a card image that exist', () => {
    // Arrange
    const icon = page().querySelector('link[rel="icon"]')?.getAttribute('href')

    // Act
    const publicFiles = Object.keys(import.meta.glob('../../public/*')).map(
      (path) => path.replace('../../public', ''),
    )
    const files = [icon, '/og-image.png'].map((path) =>
      publicFiles.includes(path ?? ''),
    )

    // Assert
    expect(icon).toBe('/favicon.svg')
    expect(files).toEqual([true, true])
  })

  it('has a robots.txt that lets every page be crawled', () => {
    // Arrange
    const files = import.meta.glob('../../public/robots.txt', {
      query: '?raw',
      import: 'default',
      eager: true,
    })

    // Act
    const robots = files['../../public/robots.txt']

    // Assert
    expect(robots).toContain('User-agent: *')
    expect(robots).toContain('Allow: /')
  })
})
