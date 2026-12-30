import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { chooseLanguage } from '@/shared/language/language'
import GoogleSignInButton from './GoogleSignInButton.vue'

describe('GoogleSignInButton', () => {
  afterEach(() => document.head.replaceChildren())

  it('asks Google for a token of this client and passes it on', async () => {
    const id = { initialize: vi.fn(), renderButton: vi.fn() }
    vi.stubGlobal('google', { accounts: { id } })
    const wrapper = mount(GoogleSignInButton, { props: { clientId: 'client-1' } })

    document.head.querySelector('script')!.dispatchEvent(new Event('load'))
    await vi.waitFor(() => expect(id.renderButton).toHaveBeenCalled())

    const options = id.initialize.mock.calls[0]![0]
    expect(options.client_id).toBe('client-1')
    options.callback({ credential: 'id-token' })
    expect(wrapper.emitted('signedIn')).toEqual([['id-token']])
  })

  it('LANG:BR4: asks for one button, in the chosen language', async () => {
    const renderButton = vi.fn((parent: HTMLElement, { locale }: { locale: string }) => parent.append(`button in ${locale}`))
    vi.stubGlobal('google', { accounts: { id: { initialize: vi.fn(), renderButton } } })
    const wrapper = mount(GoogleSignInButton, { props: { clientId: 'client-1' } })
    document.head.querySelector('script')!.dispatchEvent(new Event('load'))
    await vi.waitFor(() => expect(wrapper.text()).toBe('button in en'))

    chooseLanguage('vi')
    await vi.waitFor(() => expect(wrapper.text()).toBe('button in vi'))
    chooseLanguage('en')
  })

  it('says so when the script is blocked', async () => {
    const wrapper = mount(GoogleSignInButton, { props: { clientId: 'client-1' } })

    document.head.querySelector('script')!.dispatchEvent(new Event('error'))

    await vi.waitFor(() => expect(wrapper.text()).toContain('could not be loaded'))
  })
})
