import { queryOptions } from '@tanstack/react-query'
import { memberApi } from './client'
import { memberKey } from './photos'

interface PaymentOrder {
  orderId: string
  orderName: string
  amount: number
}

interface PaymentConfirmation {
  status: 'PENDING' | 'CONFIRMING' | 'PAID' | 'FAILED' | 'EXPIRED'
}

// 결제한 컬렉션. 사용 권한은 항상 서버의 응답으로만 판단한다.
export const entitlementsQuery = queryOptions({
  queryKey: [...memberKey, 'entitlements'],
  queryFn: async ({ signal }) => (await memberApi.get<{ collectionId: string }[]>('me/collection-entitlements', { signal })).data,
})

export async function createOrder(collectionId: string) {
  return (await memberApi.post<PaymentOrder>('payment-orders', { collectionId })).data
}

export async function confirmPayment(orderId: string, paymentKey: string, amount: number) {
  const { data } = await memberApi.post<PaymentConfirmation>(`payment-orders/${encodeURIComponent(orderId)}/confirm`, { paymentKey, amount })
  return data.status
}
