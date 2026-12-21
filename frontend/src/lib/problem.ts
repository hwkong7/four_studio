import { isAxiosError } from 'axios'

// 오류 화면에 보여줄 제목, 말풍선 문구, 도움말
export interface Problem {
  title: string
  say: string
  help: string
}

// 서버가 응답하지 않거나 잠시 멈춘 경우. 무료 서버는 쉬다가 켜질 때 1분쯤 걸린다.
export function isWaking(error: unknown) {
  if (!isAxiosError(error) || error.code === 'ERR_CANCELED') return false
  return !error.response || [502, 503, 504].includes(error.response.status)
}

// 오류의 원인에 맞는 안내. 서버 문제를 인터넷 문제라고 말하지 않는다.
export function problemOf(error: unknown): Problem {
  if (!navigator.onLine) return { title: '인터넷이 끊겼어요', say: '신호가 안 잡혀요', help: '와이파이나 데이터를 확인해주세요. 다시 연결되면 자동으로 불러와요.' }
  if (isWaking(error)) return { title: '서버가 준비 중이에요', say: '불 켜고 있어요', help: '인터넷은 괜찮아요. 쉬고 있던 서버를 켜는 데 1분쯤 걸릴 수 있어요.' }
  const status = isAxiosError(error) ? error.response?.status ?? 0 : 0
  if (status === 429) return { title: '잠깐 쉬었다 해요', say: '손님이 많아요', help: '요청이 많아요. 잠시 뒤에 다시 눌러주세요.' }
  if (status >= 500) return { title: '서버에 문제가 생겼어요', say: '금방 고칠게요', help: '우리 쪽 문제예요. 잠시 뒤에 다시 눌러주세요.' }
  return { title: '불러오지 못했어요', say: '어라, 이상하네요', help: '잠시 뒤에 다시 눌러주세요.' }
}
