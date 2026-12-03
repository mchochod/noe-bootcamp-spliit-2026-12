import en from '../../messages/en-US.json'
import fr from '../../messages/fr-FR.json'

describe('fr-FR messages', () => {
  it('translates every string of the global balance card', () => {
    // Cast so that a missing block fails the assertion instead of the type check.
    const frBlock = (fr.Groups as Record<string, unknown>).GlobalBalance as
      Record<string, string> | undefined

    expect(Object.keys(frBlock ?? {}).sort()).toEqual(
      Object.keys(en.Groups.GlobalBalance).sort(),
    )
    for (const [key, enValue] of Object.entries(en.Groups.GlobalBalance)) {
      expect(frBlock?.[key]).not.toEqual(enValue)
    }
  })
})
