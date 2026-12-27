import { askConfirm } from './store/confirm'
import { Icon } from './components/Icon'
import { useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { Link, Route, Routes, useLocation } from 'react-router'
import { logout } from './api/auth'
import { framesQuery } from './api/catalog'
import { RetryModal } from './components/Catalog'
import { ConfirmModal } from './components/ConfirmModal'
import { currentFrame } from './lib/catalog'
import { frameTheme } from './lib/theme'
import { LoginPage } from './pages/auth/LoginPage'
import { MailPage } from './pages/auth/MailPage'
import { ForgotPasswordPage, ResetPasswordPage } from './pages/auth/PasswordPages'
import { SignupPage } from './pages/auth/SignupPage'
import { AlbumPage } from './pages/AlbumPage'
import { HomePage } from './pages/HomePage'
import { FramesPage } from './pages/FramesPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { PaymentPage } from './pages/PaymentPage'
import { PickPage } from './pages/PickPage'
import { StudioLayout } from './pages/StudioLayout'
import { StudioPage } from './pages/StudioPage'
import { EditorPage } from './pages/EditorPage'
import { DecoratePage } from './pages/DecoratePage'
import { ResultPage } from './pages/ResultPage'
import { BookPage } from './pages/my/BookPage'
import { BooksPage } from './pages/my/BooksPage'
import { MemberLayout } from './pages/my/MemberLayout'
import { PhotoPage } from './pages/my/PhotoPage'
import { PhotosPage } from './pages/my/PhotosPage'
import { useAuthStore, useDisplayName } from './store/auth'
import { useStudioStore } from './store/studio'

// 화면을 옮길 때마다 맨 위로 스크롤한다.
function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

// 로그인 관련 화면. 이 화면들끼리 오갈 때는 원래 돌아갈 화면(from)을 그대로 넘긴다.
const authPaths = ['/login', '/signup', '/mail', '/forgot-password', '/reset-password']

// 전체 틀: 상단 메뉴와 화면 경로(Routes)
// 고른 프레임 색에 따라 배경(벽) 색이 바뀐다.
export default function App() {
  const { pathname, state } = useLocation()
  const loggedIn = useAuthStore((state) => !!state.tokens)
  const name = useDisplayName()
  const frames = useQuery(framesQuery)
  const frameId = useStudioStore((state) => state.frameId)
  const { wall, style } = frameTheme(frameId ? currentFrame(frames.data ?? [], frameId) : undefined)
  const atDoor = pathname === '/'

  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', wall)
  }, [wall])

  return (
    <div className="wall" style={style}>
      <ScrollToTop />
      <a className="skip-link" href="#main">본문 바로가기</a>
      <header className="site-header">
        {atDoor ? <span /> : <Link to="/" className="brand">네컷공방</Link>}
        <nav className="site-nav" aria-label="내 메뉴">
          {loggedIn && name && <span className="nav-name">{name}님</span>}
          {loggedIn
            ? <button type="button" className="line-link" onClick={() => void askConfirm({ title: '로그아웃할까요?', message: '이 기기에서 로그아웃해요. 보관한 네컷과 포토북은 계정에 그대로 남아요.', ok: '로그아웃' }).then((ok) => { if (ok) void logout() })}><Icon name="logout" />로그아웃</button>
            : <Link to="/login" state={authPaths.includes(pathname) ? state : { from: pathname }} className="line-link"><Icon name="login" />로그인</Link>}
          {loggedIn
            ? <Link to="/mypage" className="line-link"><Icon name="album" />나의 네컷</Link>
            : <Link to="/album" className="line-link"><Icon name="album" />내 앨범</Link>}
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
            <Route path="decorate" element={<DecoratePage />} />
            <Route path="result" element={<ResultPage />} />
          </Route>
          <Route path="album" element={<AlbumPage />} />
          <Route element={<MemberLayout />}>
            <Route path="mypage" element={<PhotosPage />} />
            <Route path="mypage/photos/:id" element={<PhotoPage />} />
            <Route path="photobooks" element={<BooksPage />} />
            <Route path="photobooks/:id" element={<BookPage />} />
          </Route>
          <Route path="payment" element={<PaymentPage />} />
          <Route path="login" element={<LoginPage />} />
          <Route path="signup" element={<SignupPage />} />
          <Route path="mail" element={<MailPage />} />
          <Route path="forgot-password" element={<ForgotPasswordPage />} />
          <Route path="reset-password" element={<ResetPasswordPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <RetryModal />
      <ConfirmModal />
    </div>
  )
}
