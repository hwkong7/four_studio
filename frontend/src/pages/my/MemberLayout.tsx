import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuthStore } from '../../store/auth'

export function MemberLayout() {
  const { pathname } = useLocation()
  const loggedIn = useAuthStore((state) => !!state.tokens)
  if (!loggedIn) return <Navigate to="/login" replace state={{ from: pathname, notice: '나의 네컷과 포토북은 로그인하면 볼 수 있어요.' }} />
  return <div className="album"><Outlet /></div>
}
