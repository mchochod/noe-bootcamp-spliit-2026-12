import { avatarDataUri, avatarSvg } from './avatar'

describe('avatarSvg', () => {
  it('draws the same face for the same name, whatever the case or spacing', () => {
    expect(avatarSvg('Alice')).toBe(avatarSvg('  alice '))
  })

  it('draws different faces for different people', () => {
    const names = ['Alice', 'Bob', 'Marc', 'Léa', 'Karim', 'Chloé', 'Sam']
    const faces = new Set(names.map((name) => avatarSvg(name)))
    expect(faces.size).toBe(names.length)
  })

  it('is a self-contained SVG usable as an image source', () => {
    expect(avatarSvg('Bob')).toMatch(/^<svg [^>]*viewBox="0 0 64 64"/)
    expect(avatarDataUri('Bob')).toMatch(/^data:image\/svg\+xml,/)
  })
})
