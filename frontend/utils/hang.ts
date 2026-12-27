/**
 * How wide each photograph lands in a hung run, in vw at desktop, so the
 * browser is asked for a file that fits. Mirrors `.hang` in app.css: a row
 * aims for 25vw high, fills 94vw, and a frame never stands taller than the
 * screen (80vh, about 50vw).
 */
const ROW = 94
const GAP = 1.6
const HEIGHT = 25
const TALLEST = 50

export function hangWidths(ratios: number[]): number[] {
  const widths: number[] = []
  let row: number[] = []
  const close = () => {
    const sum = row.reduce((a, b) => a + b, 0)
    const free = ROW - GAP * (row.length - 1)
    for (const r of row) widths.push(Math.ceil(Math.min(ROW, r * TALLEST, (free * r) / sum)))
    row = []
  }
  for (const ratio of ratios) {
    const used = row.reduce((a, r) => a + r * HEIGHT + GAP, 0)
    if (row.length && used + ratio * HEIGHT > ROW) close()
    row.push(ratio)
  }
  if (row.length) close()
  return widths
}

/** The sizes spec for one width: whole-screen on a phone, `vw` from there up. */
export function hangSizes(vw: number): string {
  return `390:100vw xs:100vw md:${Math.max(vw, 50)}vw lg:${vw}vw xl:${vw}vw`
}

/** The same for a reel, where every photograph shares the height set by `.reel`. */
export function reelSizes(ratio: number): string {
  const phone = Math.min(88, Math.ceil(ratio * 58))
  const desktop = Math.min(88, Math.ceil(ratio * 38))
  return `390:${phone}vw xs:${phone}vw md:${desktop}vw lg:${desktop}vw xl:${desktop}vw`
}
