import { representativeColor } from '../../theme/colors'
const DARK_INK = '#241B1A'
const REASON_INK = '#362728'
const WHITE = '#FFFFFF'

function rgb(hex: string): number[] {
  return [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16))
}

function mix(a: string, b: string, amount: number): string {
  const target = rgb(b)
  return (
    '#' +
    rgb(a)
      .map((value, index) =>
        Math.round(value * (1 - amount) + target[index] * amount)
          .toString(16)
          .padStart(2, '0')
      )
      .join('')
      .toUpperCase()
  )
}

function luminance(color: string): number {
  const channels = rgb(color).map((channel) => {
    const value = channel / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/** The stored representative color is the only source of card-specific colors. */
export function voteCardColors(value?: string | null): Record<string, string> {
  const base = representativeColor(value)
  const pale = mix(base, WHITE, 0.72)
  const foreground = contrast(base, WHITE) >= contrast(base, DARK_INK) ? WHITE : DARK_INK
  const paleInk = mix(base, REASON_INK, 0.45)
  const reasonInk = contrast(pale, paleInk) >= 4.5 ? paleInk : REASON_INK
  return {
    '--vc-represent': base,
    '--vc-pale': pale,
    '--vc-on-represent': foreground,
    '--vc-secondary': contrast(base, pale) >= 4.5 ? pale : foreground,
    '--vc-ink': reasonInk,
  }
}
