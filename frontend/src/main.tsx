import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { memberKey } from './api/photos'
import App from './App'
import './index.css'
import { useAuthStore } from './store/auth'
import { useStudioStore } from './store/studio'

const queryClient = new QueryClient({
  defaultOptions: {
    // 인터넷이 끊기면 기다리지 않고 바로 안내하고, 다시 연결되면 자동으로 불러온다.
    queries: { staleTime: 60_000, retry: false, networkMode: 'always', refetchOnReconnect: true },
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
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
)
