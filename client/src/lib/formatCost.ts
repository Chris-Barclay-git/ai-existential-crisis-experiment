// Writes a cost in US dollars for the page. Most single messages cost a fraction of a
// cent, so under a dollar it shows four decimal places ("US$0.0012"); from a dollar up,
// two ("US$1.54").
export function formatCost(usd: number): string {
  return `US$${usd.toFixed(usd >= 1 ? 2 : 4)}`
}
