import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { getMyCustomer, registerCustomer } from './api'

const myCustomerKey = ['customers', 'me'] as const

export const useMyCustomer = () =>
  useQuery({ queryKey: myCustomerKey, queryFn: ({ signal }) => getMyCustomer(signal) })

export function useRegisterCustomer() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: registerCustomer,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: myCustomerKey }),
  })
}
