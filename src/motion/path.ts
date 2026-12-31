export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const clamp = (x: number, top = 1) => Math.min(top, Math.max(0, x))
const smooth = (t: number) => t * t * (3 - 2 * t)
/** Eases from 0 to 1, going a little past the end before settling. */
export const bounce = (t: number) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2
/** A value at each of the three story panels, blended while scrolling from 0 to 2. */
export const along = (stops: [number, number, number], s: number) =>
  s < 1 ? mix(stops[0], stops[1], smooth(s)) : mix(stops[1], stops[2], smooth(s - 1))

/** The three coloured ribbons, at a time in seconds and a scroll position from 0 to 2. */
export function ribbonPaths(t: number, s: number): [string, string, string] {
  const w = (n: number, size: number) => Math.sin(t * 0.6 + n) * size, x = s * -430, turn = s * 210
  return [
    `M${838 + x + w(0, 34)}-20C${800 + x + w(1, 90)} ${250 + w(2, 40)} ${700 + turn + w(3, 80)} ${560 + w(4, 40)} ${430 + turn * 2 + w(5, 50)} 920H${760 + turn * 2 + w(6, 50)}C${1010 + turn + w(7, 80)} ${690 + w(8, 40)} ${1130 + x + w(9, 80)} ${330 + w(1, 40)} ${1226 + x + w(2, 34)}-20Z`,
    `M1460 ${50 - s * 160 + w(3, 26)}C${1290 + w(4, 40)} ${110 - s * 130} ${1160 + s * 60 + w(5, 36)} ${285 - s * 90} ${1166 + s * 70 + w(6, 34)} ${470 - s * 100}C${1172 + s * 80 + w(7, 34)} ${625 - s * 120} ${1310 + w(8, 30)} ${712 - s * 150 + w(1, 30)} 1460 ${690 - s * 190 + w(2, 26)}Z`,
    `M-20 ${672 - s * 100 + w(6, 30)}C${150 + w(7, 40)} ${640 - s * 80 + w(8, 34)} ${330 + s * 70 + w(9, 44)} ${740 - s * 30 + w(0, 34)} ${590 + s * 130 + w(3, 44)} 920H-20Z`
  ]
}
