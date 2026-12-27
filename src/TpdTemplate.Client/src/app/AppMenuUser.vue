<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useSessionStore } from '@/features/auth/session'
import { useCurrentUser } from '@/features/users/queries'

defineProps<{ narrow?: boolean }>()
const emit = defineEmits<{ choose: [] }>()

const router = useRouter()
const session = useSessionStore()
const { data: currentUser } = useCurrentUser()

/** The first and the last word: "Lê Văn Khánh" is LK. */
const initials = computed(() => {
  const words = session.displayName.trim().split(/\s+/)
  return [words[0], words.length > 1 ? words.at(-1) : undefined]
    .map((word) => [...(word ?? '')][0] ?? '')
    .join('')
    .toUpperCase()
})

const items: DropdownMenuItem[] = [{ label: 'Sign out', icon: 'i-lucide-log-out', onSelect: signOut }]

function signOut(): void {
  session.signOut()
  emit('choose')
  void router.push({ name: 'home' })
}
</script>

<template>
  <!-- It opens outside the menu, so it needs the dark values of its own. -->
  <UDropdownMenu :items="items" :content="{ align: 'start' }" :ui="{ content: 'dark' }">
    <UTooltip :text="session.displayName" :disabled="!narrow" :content="{ side: 'right' }">
      <button
        type="button"
        class="flex h-12 min-w-0 items-center gap-3 rounded-xl px-1.5 text-left outline-primary hover:bg-primary/10 focus-visible:outline-2"
        :class="{ 'flex-1': !narrow }"
      >
        <span
          aria-hidden="true"
          class="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-sm font-semibold text-inverted"
        >
          {{ initials }}
        </span>
        <span :class="narrow ? 'sr-only' : 'min-w-0'">
          <span class="block truncate font-medium text-highlighted">{{ session.displayName }}</span>
          <span v-if="currentUser?.isAdmin" class="block text-xs text-toned">Administrator</span>
        </span>
      </button>
    </UTooltip>
  </UDropdownMenu>
</template>
