import { createOrder } from '../api/payments'
import { keepDraft, stay } from './studio/draft'

// 브라우저에 공개되는 테스트 클라이언트 키. 없으면 결제 버튼을 열지 않는다.
const clientKey = import.meta.env.VITE_TOSS_CLIENT_KEY ?? ''
export const paymentsOpen = clientKey.startsWith('test_')

interface TossPayments {
  payment: (options: { customerKey: string }) => {
    requestPayment: (request: {
      method: 'CARD'
      amount: { currency: 'KRW'; value: number }
      orderId: string
      orderName: string
      successUrl: string
      failUrl: string
    }) => Promise<void>
  }
}

declare global {
  interface Window {
    TossPayments?: ((clientKey: string) => TossPayments) & { ANONYMOUS: string }
  }
}

// 토스 결제 SDK(v2) 스크립트를 필요할 때 한 번만 불러온다.
function loadToss() {
  if (window.TossPayments) return Promise.resolve(window.TossPayments)
  return new Promise<NonNullable<Window['TossPayments']>>((resolve, reject) => {
    const script = document.createElement('script')
    const fail = () => {
      script.remove()
      reject(new Error('결제창을 불러오지 못했어요. 잠시 뒤 다시 시도해주세요.'))
    }
    script.src = 'https://js.tosspayments.com/v2/standard'
    script.onload = () => window.TossPayments ? resolve(window.TossPayments) : fail()
    script.onerror = fail
    document.head.append(script)
  })
}

// 사용자가 결제창을 닫은 경우는 오류로 보여주지 않는다.
const canceled = (error: unknown) => (error as { code?: string } | null)?.code === 'USER_CANCEL'

// 결제창으로 넘어간다. 결과는 /payment 화면에서 서버가 확인한다.
export async function pay(collectionId: string) {
  const toss = await loadToss()
  const { orderId, orderName, amount } = await createOrder(collectionId)
  await keepDraft()
  const url = window.location.origin + '/payment'
  try {
    await toss(clientKey).payment({ customerKey: toss.ANONYMOUS }).requestPayment({
      method: 'CARD', amount: { currency: 'KRW', value: amount }, orderId, orderName, successUrl: url, failUrl: url + '?failed=1',
    })
  } catch (error) {
    stay()
    if (!canceled(error)) throw error
  }
}
