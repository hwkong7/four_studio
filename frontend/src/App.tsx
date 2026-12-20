import { useEffect } from 'react'
import { Link, NavLink, Route, Routes, useLocation } from 'react-router'
import { BrandMark } from './components/Catalog'
import { HomePage } from './pages/HomePage'
import { CollectionsPage } from './pages/CollectionsPage'
import { CollectionPage } from './pages/CollectionPage'
import { StudioLayout } from './pages/StudioLayout'
import { StudioPage } from './pages/StudioPage'
import { EditorPage } from './pages/EditorPage'
import { ResultPage } from './pages/ResultPage'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <a className="skip-link" href="#main">본문 바로가기</a>
      <header className="site-header">
        <div className="shell header-inner">
          <Link to="/" className="brand"><BrandMark />네컷공방</Link>
          <nav aria-label="주 메뉴" className="main-nav">
            <NavLink to="/" end>홈</NavLink>
            <NavLink to="/collections">컬렉션</NavLink>
          </nav>
        </div>
      </header>
      <main id="main">
        <Routes>
          <Route index element={<HomePage />} />
          <Route path="collections" element={<CollectionsPage />} />
          <Route path="collections/:collectionId" element={<CollectionPage />} />
          <Route path="studio/:frameId" element={<StudioLayout />}>
            <Route index element={<StudioPage />} />
            <Route path="edit" element={<EditorPage />} />
            <Route path="result" element={<ResultPage />} />
          </Route>
          <Route path="*" element={<section className="shell page"><h1>페이지를 찾을 수 없어요</h1><Link className="button primary" to="/">홈으로</Link></section>} />
        </Routes>
      </main>
      <footer className="site-footer">
        <div className="shell footer-inner">
          <span className="brand"><BrandMark />네컷공방</span>
          <small>FOUR STUDIO</small>
        </div>
      </footer>
    </>
  )
}
