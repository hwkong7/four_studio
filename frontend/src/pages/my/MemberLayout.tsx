import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuthStore } from '../../store/auth'

// 회원 전용 화면을 감싼다. 로그인하지 않았으면 안내 문구와 함께 로그인 화면으로 보낸다.
export function MemberLayout() {
  const { pathname } = useLocation()
  const loggedIn = useAuthStore((state) => !!state.tokens)
  if (!loggedIn) return <Navigate to="/login" replace state={{ from: pathname, notice: '나의 네컷과 포토북은 로그인하면 볼 수 있어요.' }} />
  return <div className="album"><Outlet /></div>
}
