// Writes how long a reply took: milliseconds under a second ("850 ms"), and seconds to
// one decimal place from a second up ("2.8 s").
export function formatLatency(ms: number): string {
  return ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`
}
