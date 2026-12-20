import { useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { Link, Route, Routes, useLocation } from 'react-router'
import { framesQuery } from './api/catalog'
import { defaultFrameName, frameTheme } from './lib/theme'
import { AlbumPage } from './pages/AlbumPage'
import { HomePage } from './pages/HomePage'
import { CollectionsPage } from './pages/CollectionsPage'
import { StudioLayout } from './pages/StudioLayout'
import { StudioPage } from './pages/StudioPage'
import { EditorPage } from './pages/EditorPage'
import { ResultPage } from './pages/ResultPage'
import { useStudioStore } from './store/studio'

function ScrollToTop() {
  const { pathname } = useLocation()
  // 프레임 탭을 바꿀 때는 보던 위치를 유지한다.
  const screen = pathname.startsWith('/collections') ? '/collections' : pathname
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [screen])
  return null
}

export default function App() {
  const { pathname } = useLocation()
  const frames = useQuery(framesQuery)
  const frameId = useStudioStore((state) => state.frameId)
  const frame = frames.data?.find(({ id }) => id === frameId) ?? frames.data?.find(({ name }) => name === defaultFrameName)
  const { wall, style } = frameTheme(frame)

  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', wall)
  }, [wall])

  return (
    <div className="wall" style={style}>
      <ScrollToTop />
      <a className="skip-link" href="#main">본문 바로가기</a>
      <header className="site-header">
        {pathname === '/' ? <span /> : <Link to="/" className="brand">네컷공방</Link>}
        <Link to="/album" className="line-link">내 앨범</Link>
      </header>
      <main id="main">
        <Routes>
          <Route index element={<HomePage />} />
          <Route path="collections/:collectionId?" element={<CollectionsPage />} />
          <Route path="studio/:frameId" element={<StudioLayout />}>
            <Route index element={<StudioPage />} />
            <Route path="edit" element={<EditorPage />} />
            <Route path="result" element={<ResultPage />} />
          </Route>
          <Route path="album" element={<AlbumPage />} />
          <Route path="*" element={<section className="state-panel"><h1>페이지를 찾을 수 없어요</h1><Link className="button primary" to="/">처음으로</Link></section>} />
        </Routes>
      </main>
    </div>
  )
}
