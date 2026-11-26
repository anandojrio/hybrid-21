/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { SESSION_TYPES } from '../domain/types'

const tokensCss = readFileSync(resolve(process.cwd(), 'src/styles/tokens.css'), 'utf8')

/** Resolves `--name` to a hex color, following `var(--other)` references. */
function token(name: string): string {
  const match = new RegExp(`--${name}:\\s*([^;]+);`).exec(tokensCss)
  if (!match) throw new Error(`Missing token --${name}`)
  const value = match[1]!.trim()
  const ref = /^var\(--([\w-]+)\)$/.exec(value)
  return ref ? token(ref[1]!) : value
}

function rgb(hex: string): number[] {
  return hex
    .replace('#', '')
    .match(/.{2}/g)!
    .map((c) => parseInt(c, 16) / 255)
}

/** Composites an 8-digit hex (e.g. muted ink at 75 %) over an opaque background. */
function flatten(hex: string, background: string): number[] {
  const [r, g, b, a = 1] = rgb(hex) as [number, number, number, number?]
  const bg = rgb(background)
  return [r, g, b].map((c, i) => c * a + bg[i]! * (1 - a))
}

function luminance(channels: number[]): number {
  const lin = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * lin[0]! + 0.7152 * lin[1]! + 0.0722 * lin[2]!
}

export function contrast(fg: string, bg: string): number {
  const [hi, lo] = [luminance(flatten(fg, bg)), luminance(rgb(bg))].sort((x, y) => y - x) as [
    number,
    number,
  ]
  return (hi + 0.05) / (lo + 0.05)
}

const AA = 4.5

describe('design tokens meet WCAG AA contrast', () => {
  it.each(SESSION_TYPES)('%s family ink on its family fill', (type) => {
    expect(contrast(token(`type-${type}-fg`), token(`type-${type}`))).toBeGreaterThanOrEqual(AA)
  })

  it.each(['page', 'surface', 'surface-2'])('ink and muted ink on %s', (bg) => {
    expect(contrast(token('ink'), token(bg))).toBeGreaterThanOrEqual(AA)
    expect(contrast(token('ink-muted'), token(bg))).toBeGreaterThanOrEqual(AA)
  })

  it('the text pairs the design allows (README "Contrast")', () => {
    expect(contrast(token('black'), token('amber'))).toBeGreaterThanOrEqual(AA)
    expect(contrast(token('navy'), token('amber'))).toBeGreaterThanOrEqual(AA)
    expect(contrast(token('white'), token('red'))).toBeGreaterThanOrEqual(AA)
    expect(contrast(token('white'), token('navy'))).toBeGreaterThanOrEqual(AA)
    expect(contrast(token('amber'), token('navy'))).toBeGreaterThanOrEqual(AA)
    expect(contrast(token('navy'), token('page'))).toBeGreaterThanOrEqual(AA)
    expect(contrast(token('primary-foreground'), token('primary'))).toBeGreaterThanOrEqual(AA)
    expect(contrast(token('status-modified-fg'), token('status-modified'))).toBeGreaterThanOrEqual(
      AA,
    )
  })

  it('never uses the failing pairs for text: red on navy, white on amber', () => {
    expect(contrast(token('red'), token('navy'))).toBeLessThan(3)
    expect(contrast(token('white'), token('amber'))).toBeLessThan(3)
    // No family puts white text on amber or red text on navy.
    for (const type of SESSION_TYPES) {
      const pair = [token(`type-${type}-fg`), token(`type-${type}`)]
      expect(pair).not.toEqual([token('white'), token('amber')])
      expect(pair).not.toEqual([token('red'), token('navy')])
    }
  })
})
