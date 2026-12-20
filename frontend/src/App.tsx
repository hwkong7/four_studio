import { useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { Link, Route, Routes, useLocation } from 'react-router'
import { logout } from './api/auth'
import { framesQuery } from './api/catalog'
import { currentFrame } from './lib/catalog'
import { frameTheme } from './lib/theme'
import { AuthPage } from './pages/AuthPage'
import { AlbumPage } from './pages/AlbumPage'
import { HomePage } from './pages/HomePage'
import { FramesPage } from './pages/FramesPage'
import { PickPage } from './pages/PickPage'
import { StudioLayout } from './pages/StudioLayout'
import { StudioPage } from './pages/StudioPage'
import { EditorPage } from './pages/EditorPage'
import { ResultPage } from './pages/ResultPage'
import { useAuthStore } from './store/auth'
import { useStudioStore } from './store/studio'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export default function App() {
  const { pathname } = useLocation()
  const loggedIn = useAuthStore((state) => !!state.tokens)
  const frames = useQuery(framesQuery)
  const frameId = useStudioStore((state) => state.frameId)
  const { wall, style } = frameTheme(currentFrame(frames.data ?? [], frameId))
  const atDoor = pathname === '/'

  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', atDoor ? '#221c26' : wall)
  }, [atDoor, wall])

  return (
    <div className={'wall' + (atDoor ? ' at-door' : '')} style={style}>
      <ScrollToTop />
      <a className="skip-link" href="#main">본문 바로가기</a>
      <header className="site-header">
        {atDoor ? <span /> : <Link to="/" className="brand">네컷공방</Link>}
        <nav className="site-nav" aria-label="내 메뉴">
          {loggedIn
            ? <button type="button" className="line-link" onClick={() => void logout()}>로그아웃</button>
            : <Link to="/login" state={{ from: pathname }} className="line-link">로그인</Link>}
          <Link to="/album" className="line-link">내 앨범</Link>
        </nav>
      </header>
      <main id="main">
        <Routes>
          <Route index element={<HomePage />} />
          <Route path="studio" element={<StudioLayout />}>
            <Route index element={<StudioPage />} />
            <Route path="pick" element={<PickPage />} />
            <Route path="edit" element={<EditorPage />} />
            <Route path="frames" element={<FramesPage />} />
            <Route path="result" element={<ResultPage />} />
          </Route>
          <Route path="album" element={<AlbumPage />} />
          <Route path="login" element={<AuthPage key="login" mode="login" />} />
          <Route path="signup" element={<AuthPage key="signup" mode="signup" />} />
          <Route path="*" element={<section className="state-panel"><h1>페이지를 찾을 수 없어요</h1><Link className="button primary" to="/">처음으로</Link></section>} />
        </Routes>
      </main>
    </div>
  )
}
