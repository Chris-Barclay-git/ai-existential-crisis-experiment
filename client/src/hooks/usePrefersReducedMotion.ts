import { useEffect, useState } from 'react'

const QUERY = '(prefers-reduced-motion: reduce)'

// Whether the visitor's system asks for less motion, kept up to date if they change it.
// Browsers without matchMedia (and the test browser, unless a test sets it) count as no.
export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    () =>
      typeof window.matchMedia === 'function' &&
      window.matchMedia(QUERY).matches,
  )

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') {
      return
    }
    const media = window.matchMedia(QUERY)
    const update = () => setReduced(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  return reduced
}
