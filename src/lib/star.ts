/** Points of an n-point star in a 100×100 box (for <polygon points>): tips at `outer`, valleys at
 *  `inner`, first tip straight up. The punk stud/collar shape of the cursor, the Portal and the blob. */
export function star(n: number, outer: number, inner: number) {
  const pts: string[] = []
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? inner : outer
    const a = (i * Math.PI) / n - Math.PI / 2
    pts.push(`${(50 + r * Math.cos(a)).toFixed(2)},${(50 + r * Math.sin(a)).toFixed(2)}`)
  }
  return pts.join(' ')
}
