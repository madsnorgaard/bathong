import { describe, it, expect } from 'vitest'
import { hangSizes, hangWidths, reelSizes } from '../../utils/hang'

describe('hangWidths', () => {
  it('splits a row by the shape of its frames', () => {
    expect(hangWidths([1.5, 1.5])).toEqual([47, 47])
    const [landscape, portrait] = hangWidths([1.5, 2 / 3]) as [number, number]
    expect(landscape).toBeGreaterThan(portrait * 2)
  })
  it('stops a lone last frame at the height of the screen', () => {
    expect(hangWidths([1.5, 1.5, 1.5])[2]).toBe(75)
    expect(hangWidths([2 / 3])).toEqual([34])
  })
  it('gives one width per frame, and none for an empty run', () => {
    expect(hangWidths([1.5, 0.7, 1.5, 1, 1.5])).toHaveLength(5)
    expect(hangWidths([])).toEqual([])
  })
})

describe('sizes', () => {
  it('fills a phone, then follows the row', () => {
    expect(hangSizes(34)).toBe('390:100vw xs:100vw md:50vw lg:34vw xl:34vw')
  })
  it('never asks a reel for more than the screen', () => {
    expect(reelSizes(3)).toContain('390:88vw')
  })
})
