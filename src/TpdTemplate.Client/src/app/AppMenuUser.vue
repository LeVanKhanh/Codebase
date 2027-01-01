<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useSessionStore } from '@/features/auth/session'
import { useCurrentUser } from '@/features/users/queries'
import { t } from '@/shared/language/language'

defineProps<{
  /** The initials only. */
  narrow?: boolean
}>()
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

/** Somebody without a name already has their address in its place. */
const otherEmail = computed(() => (session.email === session.displayName ? undefined : session.email))

const items = computed<DropdownMenuItem[]>(() => [
  { label: t('page.mySettings'), icon: 'i-lucide-user-cog', to: { name: 'my-settings' }, onSelect: () => emit('choose') },
  { label: t('menu.signOut'), icon: 'i-lucide-log-out', onSelect: signOut },
])

function signOut(): void {
  session.signOut()
  emit('choose')
  void router.push({ name: 'home' })
}
</script>

<template>
  <!-- It opens outside the menu, so it needs the dark values of its own. As wide as the line it belongs to, or beside the narrow sidebar. -->
  <UDropdownMenu
    :items="items"
    :content="narrow ? { side: 'right', align: 'start', sideOffset: 20 } : { align: 'start', sideOffset: 6 }"
    :ui="{
      content: [
        'dark rounded-xl bg-[color-mix(in_oklab,var(--shop-menu-background)_90%,var(--ui-primary))] ring-white/15 shadow-xl',
        narrow ? 'w-56' : 'w-(--reka-dropdown-menu-trigger-width)',
      ],
      group: 'p-1.5',
      item: 'h-11 items-center gap-3 px-3 text-sm before:rounded-lg data-highlighted:before:bg-primary/15',
      itemLeadingIcon: 'size-4.5',
    }"
  >
    <UTooltip :text="session.displayName" :disabled="!narrow" :content="{ side: 'right' }">
      <button
        type="button"
        class="flex h-12 w-full min-w-0 items-center gap-3 rounded-xl px-1.5 text-left outline-primary hover:bg-primary/10 focus-visible:outline-2 data-[state=open]:bg-primary/10"
      >
        <span
          aria-hidden="true"
          class="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-sm font-semibold text-inverted"
        >
          {{ initials }}
        </span>
        <span :class="narrow ? 'sr-only' : 'min-w-0 flex-1 leading-tight'">
          <span class="block truncate font-semibold text-highlighted">{{ session.displayName }}</span>
          <span v-if="currentUser?.isAdmin" class="block text-xs text-toned">{{ t('menu.administrator') }}</span>
        </span>
        <UIcon v-if="!narrow" name="i-lucide-chevron-down" class="mr-1.5 size-4 shrink-0 text-toned" />
      </button>
    </UTooltip>

    <template #content-top>
      <!-- Only what the line above it does not say already. -->
      <div v-if="narrow || otherEmail" class="border-b border-white/10 px-4.5 py-3 text-sm wrap-anywhere text-toned">
        <p v-if="narrow" class="font-semibold text-highlighted">{{ session.displayName }}</p>
        <p v-if="otherEmail">{{ otherEmail }}</p>
        <p v-if="narrow && currentUser?.isAdmin">{{ t('menu.administrator') }}</p>
      </div>
    </template>
  </UDropdownMenu>
</template>
