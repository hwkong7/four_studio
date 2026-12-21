// 프론트엔드 시작점. TanStack Query, React Router를 감싸고 App을 그린다.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { memberKey } from './api/photos'
import App from './App'
import { CrashScreen } from './components/CrashScreen'
import { isWaking } from './lib/problem'
import './index.css'
import { useAuthStore } from './store/auth'
import { useStudioStore } from './store/studio'

const queryClient = new QueryClient({
  defaultOptions: {
    // 인터넷이 끊기면 바로 안내하고, 서버가 켜지는 중이면 몇 번 더 불러본다.
    queries: { staleTime: 60_000, retry: (count, error) => count < 4 && navigator.onLine && isWaking(error), retryDelay: 4000, networkMode: 'always', refetchOnReconnect: true },
    mutations: { networkMode: 'always' },
  },
})

// 로그아웃하면 불러온 사진과 포토북을 바로 지워 다음 사람에게 보이지 않게 한다.
useAuthStore.subscribe(({ tokens }) => {
  if (tokens) return
  queryClient.removeQueries({ queryKey: memberKey })
  useStudioStore.getState().forgetPhoto()
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <CrashScreen><App /></CrashScreen>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
)
