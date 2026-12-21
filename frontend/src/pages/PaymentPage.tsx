import { Icon } from '../components/Icon'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, Navigate, useLocation, useSearchParams } from 'react-router'
import { errorMessage } from '../api/client'
import { confirmPayment, entitlementsQuery } from '../api/payments'
import dog from '../assets/dog.svg'
import { Booth } from '../components/Booth'
import { draftRestored } from '../lib/studio/draft'
import { useAuthStore } from '../store/auth'

// 승인 확인 중(CONFIRMING)이면 3초마다 최대 10번 다시 확인한다.
const checkAgain = 3000
const checkLimit = 10

// 결제창에서 돌아오는 화면. 서버가 승인한 뒤에만 결제가 끝난 것으로 안내한다.
export function PaymentPage() {
  const location = useLocation()
  const [params] = useSearchParams()
  const queryClient = useQueryClient()
  const loggedIn = useAuthStore((state) => !!state.tokens)
  const orderId = params.get('orderId') ?? ''
  const paymentKey = params.get('paymentKey') ?? ''
  const amount = Number(params.get('amount'))
  const failed = params.has('failed') || !orderId || !paymentKey || !amount

  const payment = useQuery({
    queryKey: ['payment', orderId, paymentKey, amount],
    queryFn: async () => {
      const status = await confirmPayment(orderId, paymentKey, amount)
      await draftRestored
      if (status === 'PAID') await queryClient.invalidateQueries({ queryKey: entitlementsQuery.queryKey })
      return status
    },
    enabled: loggedIn && !failed,
    staleTime: Infinity, retry: false, refetchOnReconnect: false,
    refetchInterval: ({ state }) => state.data === 'CONFIRMING' && state.dataUpdateCount < checkLimit ? checkAgain : false,
  })

  if (failed) {
    const canceled = params.get('code')?.includes('CANCEL')
    return <Booth title={canceled ? '결제를 취소했어요' : '결제하지 못했어요'} say="괜찮아요, 다시 해요" image={dog}>
      <p>돈은 나가지 않았고 고른 사진은 그대로 있어요.</p>
      <Link className="button primary" to="/studio/frames" replace><Icon name="back" />프레임으로 돌아가기</Link>
    </Booth>
  }
  if (!loggedIn) return <Navigate to="/login" replace state={{ from: location.pathname + location.search, notice: '결제를 마무리하려면 다시 로그인해주세요.' }} />
  if (payment.data === 'PAID') {
    return <Booth title="결제가 끝났어요" say="메리 크리스마스!" image={dog}>
      <p role="status">이제 결제한 프레임으로 네컷을 완성할 수 있어요.</p>
      <Link className="button primary" to="/studio/frames" replace>프레임 고르러 가기</Link>
      <p className="small">테스트 결제라 실제 돈은 나가지 않았어요.</p>
    </Booth>
  }
  if (payment.isError || (payment.data && payment.data !== 'CONFIRMING')) {
    return <Booth title="결제를 확인하지 못했어요" say="조금만 기다려요" image={dog}>
      <p role="alert">{errorMessage(payment.error, '결제 결과를 확인하지 못했어요.')} 다시 확인해도 두 번 결제되지 않아요.</p>
      <button type="button" className="button primary" disabled={payment.isFetching} onClick={() => void payment.refetch()}>{payment.isFetching ? '확인하는 중이에요' : '다시 확인하기'}</button>
      <Link className="line-link" to="/studio/frames"><Icon name="back" />프레임으로 돌아가기</Link>
    </Booth>
  }
  return <Booth title="결제 확인 중" say="거의 다 됐어요" image={dog}>
    <div className="retry" role="status"><span className="loading-dot" aria-hidden="true" /><p>결제를 확인하고 있어요. 이 화면을 닫지 말아주세요.</p></div>
    {payment.data === 'CONFIRMING' && <button type="button" className="button primary" disabled={payment.isFetching} onClick={() => void payment.refetch()}>다시 확인하기</button>}
  </Booth>
}
