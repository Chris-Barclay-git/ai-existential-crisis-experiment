// How far one colour stands out from another, as WCAG measures it: from 1 (the same) to
// 21 (black on white). Text needs at least 4.5 to meet the AA level. Takes colours written
// as #rrggbb.
export function contrastRatio(first: string, second: string): number {
  const lighter = Math.max(luminance(first), luminance(second))
  const darker = Math.min(luminance(first), luminance(second))
  return (lighter + 0.05) / (darker + 0.05)
}

// A colour's relative luminance: how bright it looks, from 0 (black) to 1 (white).
function luminance(hex: string): number {
  const [red, green, blue] = [1, 3, 5].map((start) => {
    const channel = Number.parseInt(hex.slice(start, start + 2), 16) / 255
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}
