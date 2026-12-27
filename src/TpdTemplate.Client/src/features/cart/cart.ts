import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { Product } from '@/features/products/api'

export interface CartLine {
  product: Product
  quantity: number
}

/** Client state only: what the user intends to order. Prices and stock are decided by the API when the order is placed. */
export const useCartStore = defineStore('cart', () => {
  const lines = ref<CartLine[]>([])
  // A quantity is not a number while its field is empty. Such a line counts as no units.
  const itemCount = computed(() => lines.value.reduce((sum, line) => sum + (line.quantity || 0), 0))

  function add(product: Product): void {
    const line = lines.value.find((l) => l.product.productId === product.productId)
    if (line) line.quantity = (line.quantity || 0) + 1
    else lines.value.push({ product, quantity: 1 })
  }

  function remove(productId: number): void {
    lines.value = lines.value.filter((line) => line.product.productId !== productId)
  }

  function clear(): void {
    lines.value = []
  }

  return { lines, itemCount, add, remove, clear }
})
