<script setup lang="ts">
import { computed } from 'vue'
import { z } from 'zod'
import { ApiError } from '@/shared/api/apiError'
import { formatNumber } from '@/shared/format'
import { refusalText, t } from '@/shared/language/language'

const props = defineProps<{
  error: Error
  /** Pass `@retry` to offer a retry button. */
  onRetry?: () => void
}>()

const content = computed(() => {
  const { error } = props
  // Anything else is a bug: its message is for the console, not for the user.
  if (!(error instanceof ApiError)) return { title: t('error.unexpected'), description: t('error.unexpectedHelp') }
  if (error.status === 0) return { title: t('error.noConnection'), description: t('error.noConnectionHelp') }
  if (error.message) return { title: headingOf(error.status), description: refusalText(error.code, valuesOf(error)) ?? error.message }
  // A refusal without a reason stays one: only a failure of the server may be over later.
  if (error.status === 403) return { title: headingOf(403), description: t('error.notAllowedHelp') }
  if (error.status < 500) return { title: headingOf(error.status), description: t('error.refusedHelp') }
  return { title: t('error.unexpected'), description: t('error.noReasonHelp') }
})
const actions = computed(() =>
  props.onRetry
    ? [{ label: t('error.tryAgain'), color: 'error' as const, variant: 'outline' as const, class: 'h-11 px-4', onClick: props.onRetry }]
    : [],
)

function headingOf(status: number): string {
  if (status === 403) return t('error.notAllowed')
  if (status === 404) return t('error.notFound')
  if (status === 409) return t('error.changedMeanwhile')
  return status >= 500 ? t('error.notAvailable') : t('error.notPossible')
}

// ValidationDiagnosticCatalog of the API: the products that are short, or the stock that is left.
const diagnosticSchema = z.object({
  data: z.object({
    lines: z.array(z.object({ sku: z.string() })).optional(),
    sku: z.string().optional(),
    availableQuantity: z.number().optional(),
  }),
})

/** The names and numbers for the text of a refusal, as far as the API gave them. */
function valuesOf(error: ApiError): Record<string, string> {
  const { lines, sku, availableQuantity } = diagnosticSchema.safeParse(error.diagnostic).data?.data ?? {}
  return {
    ...(lines?.length ? { skus: lines.map((line) => line.sku).join(', ') } : {}),
    ...(sku !== undefined ? { sku } : {}),
    ...(availableQuantity !== undefined ? { stock: formatNumber(availableQuantity) } : {}),
  }
}
</script>

<template>
  <UAlert
    role="alert"
    color="error"
    variant="subtle"
    icon="i-lucide-circle-alert"
    :title="content.title"
    :description="content.description"
    :actions="actions"
  />
</template>
