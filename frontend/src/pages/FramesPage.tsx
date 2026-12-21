import { Icon } from '../components/Icon'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import type { CSSProperties } from 'react'
import { Link, useNavigate } from 'react-router'
import { collectionsQuery, framesQuery } from '../api/catalog'
import { errorMessage } from '../api/client'
import { entitlementsQuery } from '../api/payments'
import dog from '../assets/dog.svg'
import { Booth } from '../components/Booth'
import { LoadingState } from '../components/Catalog'
import { StripCanvas } from '../components/Strip'
import { availabilityLabel, collectionName, currentFrame, frameAvailable, framesIn, priceLabel, sortCollections } from '../lib/catalog'
import { problemOf } from '../lib/problem'
import { renderPlainPng } from '../lib/studio/composition'
import { resultFileName, usePrint } from '../lib/studio/usePrint'
import { pay, paymentsOpen } from '../lib/toss'
import { useAuthStore } from '../store/auth'
import { useRetryStore } from '../store/retry'
import { useStudioStore } from '../store/studio'
import { MissingWork } from './StudioLayout'

// 프레임 고르기: 컬렉션 탭, 프레임 목록, 시즌 컬렉션 결제
export function FramesPage() {
  const collections = useQuery(collectionsQuery)
  const frames = useQuery(framesQuery)
  const { frameId, photos, bw, selectFrame } = useStudioStore()
  const { print, printing, error } = usePrint()
  const retry = useRetryStore((state) => state.retry)
  const reload = () => Promise.all([collections, frames].filter(({ isError }) => isError).map(({ refetch }) => refetch()))
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const loggedIn = useAuthStore((state) => !!state.tokens)
  const entitlements = useQuery({ ...entitlementsQuery, enabled: loggedIn && paymentsOpen })
  const payment = useMutation({
    mutationFn: pay,
    // 이미 결제한 컬렉션이면 다시 불러와 바로 쓸 수 있게 한다.
    onError: () => queryClient.invalidateQueries({ queryKey: entitlementsQuery.queryKey }),
  })
  const [plain, setPlain] = useState<'saved' | 'failed'>()

  // 프레임을 불러오지 못했을 때 흰 종이로라도 저장할 수 있게 한다.
  async function savePlain() {
    try {
      const url = URL.createObjectURL(await renderPlainPng(photos, bw))
      const link = document.createElement('a')
      link.href = url
      link.download = resultFileName()
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
      setPlain('saved')
    } catch {
      setPlain('failed')
    }
  }

  if (!photos.every(Boolean)) return <MissingWork message="프레임에 담을 사진이 네 장 필요해요" />
  if (collections.isError || frames.isError) {
    const { title, say, help } = problemOf(collections.error ?? frames.error)
    return <Booth title={title} say={say} image={dog}>
      <p role="alert">{help} 고른 사진은 그대로 있어요.</p>
      <button type="button" className="button primary" onClick={() => void retry(reload)}><Icon name="retry" />다시 불러오기</button>
      <button type="button" className="button" onClick={() => void savePlain()}>{plain === 'saved' ? '저장했어요' : '프레임 없이 저장하기'}</button>
      {plain === 'failed' && <p className="notice" role="alert">저장하지 못했어요. 다시 눌러주세요.</p>}
      <Link className="line-link" to="/studio/edit"><Icon name="back" />사진 다듬기로 돌아가기</Link>
    </Booth>
  }
  if (!collections.data || !frames.data) return <LoadingState />

  const frame = currentFrame(frames.data, frameId)
  const collection = collections.data.find(({ id }) => id === frame?.collectionId)
  if (!frame || !collection) return <p className="state-panel">등록된 프레임이 없어요.</p>

  const rack = framesIn(frames.data, collection.id)
  const paid = collection.price > 0
  const locked = paid && !entitlements.data?.some(({ collectionId }) => collectionId === collection.id)
  const checking = locked && entitlements.isLoading
  const available = frameAvailable(collection)

  // 결제 버튼. 로그인하지 않았으면 로그인 화면으로 보낸다.
  function buy(collectionId: string) {
    if (loggedIn) payment.mutate(collectionId)
    else void navigate('/login', { state: { from: '/studio/frames', notice: '결제한 프레임을 계정에 남기려면 로그인이 필요해요. 고른 사진은 그대로 있어요.' } })
  }

  return (
    <div className="picker">
      <h1>어떤 프레임에 담을까요?</h1>
      <div className="strip picker-strip"><StripCanvas frame={frame} photos={photos} bw={bw} label={frame.name + ' 프레임에 담은 네컷'} /></div>
      <section className="picker-pane" aria-label="프레임 목록">
        <div className="tabs" role="group" aria-label="컬렉션">
          {sortCollections(collections.data).map((item) => {
            const [first] = framesIn(frames.data, item.id)
            return first && <button key={item.id} type="button" aria-pressed={item.id === collection.id} disabled={printing}
              onClick={() => item.id !== collection.id && selectFrame(first.id)}>{collectionName(item)}</button>
          })}
        </div>
        {paid && <aside className="season-board" aria-label="시즌 프레임 안내">
          <strong>{collectionName(collection)} 한정 프레임</strong>
          <span>{availabilityLabel(collection)}</span>
          <span className="season-price">{rack.length}종 모두 {priceLabel(collection.price)}</span>
          <small>{!paymentsOpen ? '결제는 준비 중이에요. 미리보기는 마음껏 해보세요.' : locked ? (loggedIn ? '한 번 결제하면 모두 쓸 수 있어요. 테스트 결제라 돈은 나가지 않아요.' : '결제는 로그인 후 할 수 있어요. 한 번 결제하면 모두 쓸 수 있어요.') : '결제했어요. 모두 쓸 수 있어요.'}</small>
        </aside>}
        <ul className="rack" style={{ '--count': rack.length } as CSSProperties}>
          {rack.map((item) => <li key={item.id}>
            <button type="button" aria-label={item.name + ' 선택'} aria-pressed={item.id === frame.id} disabled={printing} onClick={() => selectFrame(item.id)}>
              <span className="strip"><StripCanvas frame={item} photos={photos} bw={bw} scale={3} /></span>
              <span className="rack-name">{item.name}</span>
            </button>
          </li>)}
        </ul>
        {error && <p className="notice" role="alert">{error}</p>}
        {locked && payment.isError && <p className="notice" role="alert">{errorMessage(payment.error, payment.error.message || '결제를 시작하지 못했어요. 다시 시도해주세요.')}</p>}
        {locked && entitlements.isError && <p className="notice" role="alert">결제한 프레임을 확인하지 못했어요. <button type="button" className="line-link" onClick={() => void entitlements.refetch()}>다시 확인하기</button></p>}
        <div className="picker-footer">
          <p aria-live="polite">
            <span className="picker-description">{frame.description}</span>
          </p>
          <Link className="line-link picker-back" to="/studio/edit">사진 다시 다듬기</Link>
          {locked && available && paymentsOpen
            ? <button type="button" className="button primary" disabled={checking || entitlements.isError || payment.isPending} onClick={() => buy(collection.id)}>
              {checking || payment.isPending ? <span className="spinner" role="status" aria-label={checking ? '확인하는 중' : '결제창을 여는 중'} /> : `${loggedIn ? '' : '로그인하고 '}${priceLabel(collection.price)} 결제하기`}
            </button>
            : <button type="button" className="button primary" disabled={locked || !available || printing} onClick={() => void print(frame)}>
              {!available ? '지금은 쓸 수 없어요' : locked ? '결제 준비 중이에요' : printing ? '만드는 중이에요' : '이 프레임으로 완성하기'}
            </button>}
        </div>
      </section>
    </div>
  )
}
