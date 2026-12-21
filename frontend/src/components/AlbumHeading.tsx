import type { ReactNode } from 'react'
import { NavLink } from 'react-router'
import { useAuthStore } from '../store/auth'

// 앨범 화면 위쪽 제목과 설명
export function AlbumHeading({ title, description, children }: { title: string; description: ReactNode; children?: ReactNode }) {
  const loggedIn = useAuthStore((state) => !!state.tokens)
  return <>
    {loggedIn && <nav className="album-tabs" aria-label="보관함">
      <NavLink to="/mypage">나의 네컷</NavLink>
      <NavLink to="/photobooks">포토북</NavLink>
      <NavLink to="/album">이 기기 앨범</NavLink>
    </nav>}
    <div className="album-heading">
      <div><h1>{title}</h1><p>{description}</p></div>
      {children}
    </div>
  </>
}
