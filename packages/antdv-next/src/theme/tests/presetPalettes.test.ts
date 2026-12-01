import { generate, presetDarkPalettes, presetPrimaryColors } from '@ant-design/colors'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@ant-design/colors', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@ant-design/colors')>()
  return { ...actual, generate: vi.fn(actual.generate) }
})

const generateMock = vi.mocked(generate)

function darkGenerateCalls() {
  return generateMock.mock.calls.filter(([, opts]) => opts?.theme === 'dark')
}

describe('preset dark palettes', () => {
  beforeEach(() => {
    generateMock.mockClear()
  })

  it('match `generate` for each preset primary color', () => {
    Object.keys(presetDarkPalettes).forEach((colorKey) => {
      const color = presetPrimaryColors[colorKey]!
      expect(generate(color, { theme: 'dark' })).toEqual([...presetDarkPalettes[colorKey]!])
      expect(generate(color.toLowerCase(), { theme: 'dark' })).toEqual([...presetDarkPalettes[colorKey]!])
    })
  })

  it('reuse preset dark palettes instead of regenerating them', async () => {
    vi.resetModules()
    const defaultAlgorithm = (await import('../themes/default')).default
    const seedToken = (await import('../themes/seed')).default
    defaultAlgorithm(seedToken)

    const darkAlgorithm = (await import('../themes/dark')).default
    generateMock.mockClear()
    const darkToken = darkAlgorithm(seedToken, defaultAlgorithm(seedToken))

    expect(darkToken.blue6).toBe(presetDarkPalettes.blue![5])
    expect(darkToken.magenta6).toBe(presetDarkPalettes.magenta![5])
    expect(darkToken.pink6).toBe(presetDarkPalettes.magenta![5])
    const presetColors = new Set(Object.values(presetPrimaryColors).map(color => color.toLowerCase()))
    expect(darkGenerateCalls().filter(([color]) => presetColors.has(String(color).toLowerCase()))).toEqual([])
  })

  it('still generate palettes for custom colors', async () => {
    const { generateDarkPalette } = await import('../themes/dark/colors')
    generateMock.mockClear()
    expect(generateDarkPalette('#123456')).toEqual(generate('#123456', { theme: 'dark' }))
    expect(darkGenerateCalls().length).toBeGreaterThan(0)
  })
})
