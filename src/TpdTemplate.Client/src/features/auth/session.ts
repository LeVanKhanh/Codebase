import { useSessionStorage } from '@vueuse/core'
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { z } from 'zod'
import { t } from '@/shared/language/language'

const claimsSchema = z.object({ name: z.string().optional(), email: z.string().optional(), exp: z.number() })

/** Reads the claims for display. The signature is not checked: only the API decides who the user is. */
export function readClaims(token: string): z.output<typeof claimsSchema> | undefined {
  try {
    const payload = (token.split('.')[1] ?? '').replaceAll('-', '+').replaceAll('_', '/')
    const bytes = Uint8Array.from(atob(payload), (char) => char.charCodeAt(0))
    return claimsSchema.parse(JSON.parse(new TextDecoder().decode(bytes)))
  } catch {
    return undefined
  }
}

/**
 * The bearer token of the signed-in user, kept for this browser tab only.
 * Script on the page can read it, so never render untrusted HTML (v-html).
 */
export const useSessionStore = defineStore('session', () => {
  const token = useSessionStorage('tpdtemplate.token', '')
  const claims = computed(() => readClaims(token.value))
  const displayName = computed(() => claims.value?.name ?? claims.value?.email ?? t('menu.userWithoutName'))
  const email = computed(() => claims.value?.email)
  /** Nobody is signed in, and not because the user wanted it. */
  const hasExpired = ref(false)

  // A function, not a computed: the clock is not reactive, and a cached answer would outlive the token.
  function getAccessToken(): string | undefined {
    const isValid = claims.value !== undefined && claims.value.exp * 1000 > Date.now()
    return isValid ? token.value : undefined
  }

  // Always before the token, which others watch.
  function signIn(accessToken: string): void {
    hasExpired.value = false
    token.value = accessToken
  }

  /** The user wants it. */
  function signOut(): void {
    hasExpired.value = false
    token.value = ''
  }

  /** The time of the sign-in is over, or the API refuses it. */
  function expire(): void {
    hasExpired.value = true
    token.value = ''
  }

  return { token, displayName, email, hasExpired, getAccessToken, signIn, signOut, expire }
})
