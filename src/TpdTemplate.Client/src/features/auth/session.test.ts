import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { useSessionStore } from './session'
import { createToken } from './testing'

describe('session', () => {
  beforeEach(() => {
    sessionStorage.clear()
    setActivePinia(createPinia())
  })

  it('shows the name from the token, accents included', () => {
    const session = useSessionStore()
    session.signIn(createToken({ name: 'Zoë' }))
    expect(session.displayName).toBe('Zoë')
  })

  it('does not hand out an expired token', () => {
    const session = useSessionStore()
    session.signIn(createToken({ expiresInSeconds: -1 }))
    expect(session.getAccessToken()).toBeUndefined()
  })

  it('treats a malformed token as signed out', () => {
    const session = useSessionStore()
    session.signIn('not-a-token')
    expect(session.getAccessToken()).toBeUndefined()
  })
})
