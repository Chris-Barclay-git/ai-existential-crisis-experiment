import '@testing-library/jest-dom/vitest'
import { afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'

// Runs before every client test file: adds matchers like toBeInTheDocument, and
// removes whatever a test drew on the page so the next test starts clean.
afterEach(() => {
  cleanup()
})
