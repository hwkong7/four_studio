import { askConfirm } from '../store/confirm'
import { useEffect } from 'react'
import { Link, Outlet, useLocation } from 'react-router'
import { isLeaving } from '../lib/studio/draft'
import { Progress } from '../components/Progress'
import { useStudioStore } from '../store/studio'

// 촬영 → 고르기 → 다듬기 → 프레임 → 완성 단계를 감싸는 틀. 위쪽에 진행 단계를 보여준다.
export function StudioLayout() {
  const hasShots = useStudioStore((state) => state.shots.length > 0)
  const { pathname } = useLocation()

  // 사진은 메모리에만 있으므로 새로고침하거나 창을 닫기 전에 확인한다.
  useEffect(() => {
    if (!hasShots) return
    const warn = (event: BeforeUnloadEvent) => {
      if (!isLeaving()) event.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [hasShots])

  return <><Progress pathname={pathname} /><Outlet /></>
}

// 앞 단계를 건너뛰고 들어왔을 때 (예: 사진 없이 다듬기 화면)
export function MissingWork({ message }: { message: string }) {
  const hasShots = useStudioStore((state) => state.shots.length > 0)
  return <section className="state-panel">
    <h1>{message}</h1>
    {!hasShots && <p>사진은 이 화면에만 잠시 보관돼서, 새로고침하면 다시 찍어야 해요.</p>}
    <Link className="button primary" to={hasShots ? '/studio/pick' : '/studio'}>{hasShots ? '네 컷 고르러 가기' : '사진 찍으러 가기'}</Link>
  </section>
}

// 찍은 사진을 버리기 전에 묻는다.
export function confirmReset() {
  return askConfirm({ title: '새로 찍을까요?', message: '지금 사진을 지우고 처음부터 찍어요. 저장하지 않은 사진은 되돌릴 수 없어요.', ok: '새로 찍기', danger: true })
}
